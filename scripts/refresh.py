"""Public data only. Dates use IST. Preserve original observation dates on partial updates."""
import datetime as dt,json,re,sys,urllib.request,subprocess,shutil,os
from pathlib import Path
from urllib.parse import urljoin
import html as markup
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
DATA=Path(__file__).resolve().parents[1]/'docs/data.js'
NSE='https://www.nseindia.in/api/all-upcoming-issues?category=ipo'
MARKET='https://www.nseindia.in/market-data/all-upcoming-issues-ipo'
Z='https://zerodha.com/ipo/'
now=dt.datetime.now(dt.timezone.utc)
today=now.astimezone(dt.timezone(dt.timedelta(hours=5,minutes=30))).date()
def load():
 s=DATA.read_text(encoding='utf-8').strip()
 assert s.startswith('window.IPO_DATA=') and s.endswith(';')
 return json.loads(s[16:-1])
def norm(x):return re.sub('[^a-z0-9]','',re.sub(r'\b(ltd|limited)\b','',x.lower()))
def date(s):
 for fmt in ['%d-%b-%Y','%d %b %Y','%Y-%m-%d','%d-%m-%Y','%d %B %Y']:
  try:return dt.datetime.strptime(s.strip(),fmt).date()
  except ValueError:pass
 raise ValueError('date')
def prices(s):
 a=re.findall(r'\d+(?:\.\d+)?',s.replace(',',''))
 if len(a) in (1,2) and 0<float(a[0])<=float(a[-1])<1000000:return float(a[0]),float(a[-1])
 raise ValueError('price')
def get(url):
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'IPOInsightIndia/1.0 public calendar'}),timeout=22) as r:
  return r.read(4000000).decode('utf-8','replace')
def nse(records):
 for r in records:
  try:
   if r.get('series') not in ('Equity','SME','EQ','SM'):continue
   yield r['companyName'],r['symbol'],date(r['issueStartDate']),date(r['issueEndDate']),prices(r['issuePrice']),MARKET
  except (KeyError,TypeError,ValueError,AttributeError):continue
class Table(HTMLParser):
 def __init__(self):
  super().__init__();self.rows=[];self.row=[];self.buf=None
 def handle_starttag(self,t,a):
  if t=='tr':self.row=[]
  if t=='td':self.buf=[]
 def handle_data(self,s):
  if self.buf is not None:self.buf.append(s)
 def handle_endtag(self,t):
  if t=='td' and self.buf is not None:self.row.append(' '.join(' '.join(self.buf).split()));self.buf=None
  if t=='tr' and self.row:self.rows.append(self.row);self.row=[]
def broker(rows):
 for row in rows:
  try:
   a=' '.join(row)
   match=re.search(r'\b([A-Z0-9&-]{2,22})\s+(?:Mainboard|SME)\s+(.+?)\s+(\d{1,2})(?:st|nd|th|rd)?(?: ([A-Za-z]{3}))?\s*[–—-]\s*(\d{1,2})(?:st|nd|th|rd)? ([A-Za-z]{3}) (20\d\d)',a)
   if not match:continue
   symbol,name,x,m,y,n,year=match.groups()
   name=re.sub(r'\s+20\d\d-\d\d-\d\d.*$', '',name).strip()
   if re.search(r'\b(InvIT|REIT|Trust|FPO|NCD)\b',name,re.I):continue
   start=date(x+' '+(m or n)+' '+year);end=date(y+' '+n+' '+year)
   yield name,symbol,start,end,prices(row[-1]),Z
  except (TypeError,ValueError):continue
def merge(rows,rec,day):
 name,symbol,a,b,(low,high),source=rec
 if not re.fullmatch(r'[A-Za-z0-9&.-]{1,25}',symbol) or not re.fullmatch(r"[A-Za-z0-9 &().,'/-]{2,155}",name):return False
 if not (0<low<=high<1000000 and 0<=(b-a).days<=25 and day-dt.timedelta(days=14)<=b and a<=day+dt.timedelta(days=45)):return False
 old=next((r for r in rows if (r['symbol'] and r['symbol']==symbol or norm(r['name'])==norm(name)) and (not r['open'] or abs((date(r['open'])-a).days)<45)),None)
 if old:
  if source==Z and old['source']!=Z:return True
  if old['close'] and (old['open']!=a.isoformat() or old['close']!=b.isoformat()):return False
  if not old['low'] or not old['high']:old.update(low=low,high=high)
  return True
 ident='issue-'+norm(symbol)+'-'+a.isoformat()
 if any(r['id']==ident for r in rows):return False
 rows.append(dict(id=ident,name=name,symbol=symbol,open=a.isoformat(),close=b.isoformat(),low=low,high=high,lot=None,total=None,retail=None,qib=None,nii=None,source=source,asof=day.isoformat(),origin='Published calendar',listing=None))
 return True
def subscriptions(rows,table,day,history):
 count=0
 for r in table:
  try:
   if len(r)!=10 or not re.fullmatch(r'\d+(?:\.\d+)?',r[-1].replace(',','')):continue
   x=next((z for z in rows if norm(z['name'])==norm(r[0]) and z['open']==date(r[3]).isoformat() and z['close']==date(r[4]).isoformat()),None)
   if not x or not date(x['open'])<=day<=date(x['close']):continue
   if any(x.get(k) is not None for k in ('qib','retail','nii')):continue
   total=float(r[-1].replace(',',''))
   if not 0<=total<100000:continue
   point=dict(id=x['id'],name=x['name'],source=MARKET,sourceAsOf=day.isoformat(),observedAt=now.isoformat(),total=total,retail=None,qib=None,nii=None)
   if x['total']!=total or x['asof']!=day.isoformat():history.append(point)
   x.update(total=total,source=MARKET,asof=day.isoformat(),retail=None,qib=None,nii=None)
   count+=1
  except (ValueError,IndexError,TypeError):continue
 return count
def read_source(url):
 try:
  if url==NSE:return list(nse(json.loads(get(url))))
  table=Table()
  if url==MARKET:
   chrome=shutil.which('google-chrome') or shutil.which('chromium')
   if not chrome:return []
   html=subprocess.run([chrome,'--headless','--disable-gpu','--virtual-time-budget=16000','--dump-dom',url],timeout=65,capture_output=True,check=True).stdout.decode('utf8','replace')
   if 'Consolidated Bid Details' not in html:return []
  else:
   html=get(url);save_links(html)
  table.feed(html)
  return list(broker(table.rows)) if url==Z else table.rows
 except Exception as e:print('Source unavailable',url,type(e).__name__);return []

links={}
def save_links(body):
 for href in re.findall(r"""href\s*=\s*["']([^"']+)["']""",body,re.I):
  url=urljoin(Z,href).rstrip('/')+'/'
  m=re.fullmatch(r'https://zerodha\.com/ipo/\d+/([a-zA-Z0-9-]+)/',url)
  if m:links[norm(m[1])]=url
def clean_name(name):
 return re.sub(r'\s+20\d\d-\d\d-\d\d.*$', '',name).strip()
def tidy(rows):
 keep=[x for x in rows if not x['id'].startswith('issue-')]
 for x in rows:
  if not x['id'].startswith('issue-'):continue
  x['name']=clean_name(x['name'])
  if any(norm(z['name'])==norm(x['name']) and z['open']==x['open'] for z in keep):continue
  keep.append(x)
 rows[:]=keep
def detail(x,body,url,hist):
 flat=' '.join(markup.unescape(re.sub('<[^>]+>',' ',body)).split())
 lot=re.search(r'Lot size\s+([\d,]+)\s*[–—-]\s*₹',flat,re.I)
 if not x['lot'] and lot and 0<int(lot[1].replace(',',''))<=100000:x['lot']=int(lot[1].replace(',',''))
 match=re.search(r'Subscription numbers as of\s+(\d{1,2}:\d\d [AP]M) on (\w+ \d{1,2}, 20\d\d)',flat,re.I)
 if not match:return False
 when=dt.datetime.strptime(match[2]+' '+match[1],'%B %d, %Y %I:%M %p').replace(tzinfo=dt.timezone(dt.timedelta(hours=5,minutes=30)))
 if not date(x['open'])<=when.date()<=min(today,date(x['close'])):return False
 if x.get('asof') and when.date()<date(x['asof']):return False
 if x.get('bidTime') and when<=dt.datetime.fromisoformat(x['bidTime']):return False
 table=Table();table.feed(body)
 labels={'institutional':'qib','qib':'qib','nii':'nii','retail':'retail','total':'total'}
 values={}
 for row in table.rows:
  k=labels.get(row[0].strip().lower())
  m=re.fullmatch(r'([0-9,.]+)\s*[xX×]',row[-1])
  if k and m and len(row)>=3:values[k]=float(m[1].replace(',',''))
 if 'total' not in values or len(values)<2 or not all(0<=v<100000 for v in values.values()):return False
 before={k:x[k] for k in ['total','qib','nii','retail']}
 if any(v is not None and k not in values for k,v in before.items()):return False
 x.update(values,asof=when.date().isoformat(),source=url,bidTime=when.isoformat())
 hist.append(dict(id=x['id'],name=x['name'],observedAt=now.isoformat(),sourceAsOf=x['asof'],source=url,**{k:values.get(k) for k in before}))
 return True
def enrich(rows,hist):
 count=0
 for x in rows:
  key=norm(x['name'])
  if key not in links or not x.get('open') or not x.get('close'):continue
  if date(x['open'])>today+dt.timedelta(days=10) or date(x['close'])<today-dt.timedelta(days=1):continue
  if x.get('bidTime') and date(x['close'])<today and x['asof']==x['close']:continue
  if date(x['open'])>today and x.get('lot'):continue
  try:count+=int(detail(x,get(links[key]),links[key],hist))
  except Exception as err:print('Detail unavailable',x['id'],type(err).__name__)
 return count
def main():
 d=load();s=d['snapshot'];rows=s['rows']
 if '--check' in sys.argv:
  age=now-dt.datetime.fromisoformat(s['checkedAt'].replace('Z','+00:00'))
  if not dt.timedelta()<=age<dt.timedelta(minutes=89):sys.exit('Delayed calendar refresh')
  return
 with ThreadPoolExecutor(3) as pool:a,b,c=pool.map(read_source,[NSE,Z,MARKET])
 tidy(rows)
 calendars={norm(rec[0]):rec for rec in b+a}
 n=sum(merge(rows,r,today) for r in calendars.values())
 updated=enrich(rows,d['history'])
 subs=subscriptions(rows,c,today,d['history'])
 if not n and not subs and not updated:sys.exit('No usable current public data. Keeping the last successful version.')
 rows.sort(key=lambda r:r.get('open') or '',reverse=True)
 s.update(checkedAt=now.isoformat(),note=f'Calendar matches: {n}. New broker subscription observations: {updated}. NSE totals checked: {subs}. Missing values unavailable. Financials and listings are archived unless separately updated.')
 d['history']=[r for r in d['history'] if r['observedAt'][:10]>=(today-dt.timedelta(days=90)).isoformat()]
 temp=DATA.with_suffix('.tmp')
 temp.write_text('window.IPO_DATA='+json.dumps(d,ensure_ascii=False,separators=(',',':'),allow_nan=False).replace('<','\\u003c')+';\n',encoding='utf8')
 os.replace(temp,DATA);print(s['note'])
if __name__=='__main__':main()
