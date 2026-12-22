"""Refresh sourced full-year disclosures and observed listing results independently."""
import re,json,datetime as dt,time,math,html
from pathlib import Path
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
from refresh import get,load,DATA,today,now,date,norm

class Page(HTMLParser):
 def __init__(self,body):
  super().__init__();self.cells=[];self.parts=[];self.silent=False;self.cell=None;self.tables=[]
  self.feed(body);self.flat=' '.join(' '.join(self.parts).split())
 def handle_starttag(self,t,a):
  if t in ('script','style','noscript'):self.silent=True
  if t=='table':self.tables.append([])
  if t=='tr':self.cells=[]
  if t in ('td','th'):self.cell=[]
 def handle_data(self,v):
  if self.silent:return
  self.parts.append(v)
  if self.cell is not None:self.cell.append(v)
 def handle_endtag(self,t):
  if t in ('script','style','noscript'):self.silent=False
  if t in ('td','th') and self.cell is not None:self.cells.append(' '.join(' '.join(self.cell).split()));self.cell=None
  if t=='tr' and self.cells and self.tables:self.tables[-1].append(self.cells);self.cells=[]
def num(x):
 x=x.strip().replace(',','').replace('₹','').replace('−','-').replace(' ','').replace('/-','')
 if x.startswith('(') and x.endswith(')'):x='-'+x[1:-1]
 if re.fullmatch(r'-?\d+(?:\.\d+)?',x) and abs(float(x))<1e9:return float(x)
def annual(p):
 for table in p.tables:
  rows={r[0].strip().lower():r[1:] for r in table if r}
  if 'profit after tax' not in rows or 'revenue' not in rows:continue
  head=next((r for r in table if any(re.fullmatch('31-Mar-(?:20)?26',v,re.I) for v in r)),[])
  labels=head[-len(rows['revenue']):]
  if len(labels)!=len(rows['revenue']):continue
  res={}
  for i,v in enumerate(labels):
   m=re.fullmatch('31-Mar-(?:20)?(25|26)',v,re.I)
   if not m:continue
   for key,label in [('rev','revenue'),('pat','profit after tax'),('debt','total borrowing'),('equity','net worth')]:
    cells=rows.get(label,[])
    if len(cells)==len(labels):res[key+m[1]]=num(cells[i])
  if any(res.get(k) is None for k in ('rev26','rev25','pat26','pat25')):continue
  if min(res['rev26'],res['rev25'])<0:continue
  if res.get('debt26') is not None and res['debt26']>=0 and (res.get('equity26') or 0)>0:res['de']=round(res['debt26']/res['equity26'],5)
  return res
def listing(x,p,url,secondary=None):
 old=x.get('listing') or {}
 if old.get('dateStatus')=='actual' and old.get('issuePrice') and old.get('openPrice'):return
 t=p.flat
 m=re.search(r'List price\s*₹?\s*([\d,.]+)\s*(?:\(\s*(NSE|BSE)\s*\))?\s*Listing date\s*(\d{1,2} [A-Za-z]{3} 20\d\d)',t,re.I)
 if not m:return
 when=date(m[3]);price=num(m[1])
 if not price or price<=0 or not 0<(when-date(x['close'])).days<=40 or when>today:return
 venue=m[2]
 if not venue:
  vm=re.search(r'(?:Listing at|IPO listed on)\s+(NSE|BSE)(?: SME)?\s+(?:on\b|List price)',t,re.I)
  if vm:venue=vm[1]
 if not venue:return
 match=re.search(r'(?:issue price|IPO price)\s*(?:of|is|:)?\s*₹\s*([\d,]+(?:\.\d+)?)(?![\d.]*\s*[-–])',t,re.I)
 issue=num(match[1]) if match else None;issueurl=url
 if secondary:
  f,link=secondary
  quote=re.search(r'Issue price\s*₹\s*([\d,.]+)\s*Listing price\s*₹\s*([\d,.]+)',f,re.I)
  if quote and num(quote[2])==price:
   if issue and issue!=num(quote[1]):return
   issue=num(quote[1]);issueurl=link
 if not issue or issue<=0 or not (x['low'] or 0)<=issue<=(x['high'] or 1e9):return
 return dict(old,listingDate=when.isoformat(),dateStatus='actual',issuePrice=issue,openPrice=price,closePrice=None,exchange=venue.upper(),issueSource=issueurl,priceSource=url,asof=today.isoformat())
def slug(x):
 name=re.sub(r'\b(limited|ltd)\.?$','',x['name'].lower()).strip()
 return re.sub('[^a-z0-9]+','-',name).strip('-')
def scheduled_listing(x,body):
 t=Page(body).flat
 if norm(slug(x))+'ipo' not in norm(t[:1600]):return
 close=re.search(r'Issue close date\s+(\d{1,2} [A-Za-z]{3} 20\d\d)',t,re.I)
 match=re.search(r'Listing date\s+(\d{1,2} [A-Za-z]{3} 20\d\d)',t,re.I)
 if close and match and date(close[1])==date(x['close']):
  when=date(match[1])
  if 0<(when-date(close[1])).days<=40:
   return dict(x.get('listing') or {},listingDate=when.isoformat(),dateStatus='tentative',scheduleSource=x['source'])

def collect(task):
 x,fin,listed=task
 aliases={'oravel-stays':'oyo','social-worth-technologies':'fibe','gujarat-victory-forgings':'gujarat-victory-forging','sobo-films-holding':'sobo-films-holdings','mehta-hitech-industries':'mehta-hitech'}
 slugname=aliases.get(slug(x),slug(x))
 url='https://www.ipoji.com/ipo/'+slugname+'-ipo'
 try:
  time.sleep(.45)
  p=Page(get(url))
  if not any(norm(n)+'ipo' in norm(p.flat[:3500]) for n in [slugname,slug(x)]):return None
  a=annual(p) if fin and re.search(r'Financials\s*\(\s*In Cr',p.flat,re.I) else None
  l=listing(x,p,url) if listed else None
  if listed and not l and 'list price' in p.flat.lower():
   other='https://groww.in/ipo/'+slugname+'-ipo'
   try:l=listing(x,p,url,(Page(get(other)).flat,other))
   except Exception:pass
  lot=re.search(r'Lot size\s*([\d,]+)\s+shares\b',p.flat,re.I)
  if not x.get('lot') and lot and 0<int(lot[1].replace(',',''))<1000000:
   x['lot']=int(lot[1].replace(',',''));x['lotSource']=url
  return x,a,l,url
 except Exception as exc:print('Skipped',slugname,type(exc).__name__)
def market_closes(rows):
 import csv,io,zipfile,urllib.request
 groups={}
 for x in rows:
  l=x.get('listing') or {}
  if not x['symbol'] or l.get('dateStatus')!='actual' or l.get('closePrice') or l.get('exchange') not in ('NSE','BSE'):continue
  day=date(l['listingDate'])
  if not 0<=(today-day).days<=30:continue
  if day==today and (now.hour,now.minute)<(11,30):continue
  groups.setdefault((day,l['exchange']),[]).append(x)
 count=0
 for (day,exchange),items in sorted(groups.items(),reverse=True)[:14]:
  prefix='https://nsearchives.nseindia.com/content/cm/' if exchange=='NSE' else 'https://www.bseindia.com/download/BhavCopy/Equity/'
  url=prefix+f'BhavCopy_{exchange}_CM_0_0_0_F_{day:%Y%m%d}_0000.csv'
  if exchange=='NSE':url+='.zip'
  try:
   with urllib.request.urlopen(url,timeout=9) as r:raw=r.read(8000000)
   if raw.startswith(b'PK'):
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
     f=next(a for a in z.infolist() if a.filename.lower().endswith('.csv') and a.file_size<20000000)
     raw=z.read(f)
   quotes={}
   for row in csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))):
    if row.get('TradDt')!=str(day) or row.get('SctySrs','').strip() not in ('EQ','SM','ST','BE','A','B','M','MT','T','X','XT'):continue
    quotes.setdefault(row['TckrSymb'].strip(),[]).append(row)
   for x in items:
    q=quotes.get(x['symbol'],[]);l=x['listing']
    if len(q)!=1:continue
    op=num(q[0]['OpnPric']);cl=num(q[0]['ClsPric'])
    if op and cl and cl>0 and abs(op-l['openPrice'])<.005:
     l.update(closePrice=cl,openingSource=l['priceSource'],priceSource=url,asof=today.isoformat());count+=1
  except Exception as exc:print('No matched close',day,exchange,type(exc).__name__)
 print('New exchange closes',count)

def run():
 d=load();research=d['research'];items=research['rows'];jobs=[];financial=listed=0
 for x in d['snapshot']['rows']:
  if not x.get('close'):continue
  age=(today-date(x['close'])).days
  if not -45<=age<=60:continue
  if 0<=age<=4 and not (x.get('listing') or {}).get('listingDate') and re.fullmatch(r'https://zerodha\.com/ipo/\d+/[a-zA-Z0-9-]+/',x['source']):
   try:
    planned=scheduled_listing(x,get(x['source']))
    if planned:x['listing']=planned
   except Exception:pass
  old=next((r for r in items if r['key'] in x['name'].lower()),None)
  l=x.get('listing') or {}
  need_listing=0<age<=40 and (not l.get('listingDate') or date(l['listingDate'])<=today) and not (l.get('dateStatus')=='actual' and l.get('issuePrice') and l.get('openPrice'))
  need_fin=not old or (old.get('auto') and old.get('date')!=str(today) and age<=10) or any(old.get(k) is None for k in ['rev26','rev25','pat26','pat25'])
  if need_fin or need_listing or not x.get("lot"):jobs.append((x,need_fin,need_listing))
 with ThreadPoolExecutor(3) as pool:
  for result in pool.map(collect,jobs[:65]):
   if not result:continue
   x,a,l,url=result
   if a:
    r=next((r for r in items if r['key'] in x['name'].lower()),None)
    if not r:
     r=dict(key=x['name'].lower(),auto=True,cfo=None,eps=None,peer=None,de=None,sources=[],basis='Annual financials in ₹ crore. Debt/equity uses total borrowings divided by net worth.');items.append(r)
    for k,v in a.items():
     if v is not None and (r.get('auto') or r.get(k) is None):r[k]=v
    r['date']=str(today)
    if url not in r['sources']:r['sources'].append(url)
    financial+=1
   if l:x['listing']=l;listed+=1
 market_closes(d["snapshot"]["rows"])
 if financial:research['checkedAt']=now.isoformat()
 pending=sum(1 for x in jobs if x[2])-listed
 print('Coverage',len(items),'financial records',sum((x.get('listing') or {}).get('dateStatus')=='actual' for x in d['snapshot']['rows']),'confirmed listings')
 
 message=f'Annual records refreshed: {financial}. New listings: {listed}. Awaiting listing evidence: {pending}.'
 print(message)
 if any(j[1] for j in jobs) and not financial and not listed:print('::warning::No additional confirmed reports or listings. Existing data retained.')
 s=d['snapshot'];s['note']=s['note'].split(' Financials and listings')[0].split(' Annual records refreshed:')[0]+' '+message
 out=DATA.with_suffix('.new');out.write_text('window.IPO_DATA='+json.dumps(d,ensure_ascii=False,separators=(',',':'),allow_nan=False).replace('<','\\u003c')+';\n',encoding='utf8');out.replace(DATA)
if __name__=='__main__':run()
