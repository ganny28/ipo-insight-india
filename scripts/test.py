from refresh import *
import subprocess
d=load()
rows=d['snapshot']['rows']
assert len(rows)>=39 and len(d['research']['rows'])>=15
assert len(set(r['id'] for r in rows))==len(rows)
assert all(x['source'].startswith('https://') for x in rows)
assert all(r.get('close') is None or r['open']<=r['close'] for r in rows)
fixture=[dict(companyName="Test Labs Limited",symbol="TST",issueStartDate="20-Dec-2026",issueEndDate="24-Dec-2026",series="Equity",issuePrice="Rs.100 to Rs.110")]
day=date('22-Dec-2026')
a=[];h=[]
assert merge(a,next(nse(fixture)),day)
assert merge(a,next(broker([['TST Mainboard Test Labs','20th – 24th Dec 2026','30 Dec 2026','₹100 – ₹110']])),day)
assert len(a)==1 and a[0]['high']==110 and a[0]['total'] is None
assert not subscriptions(a,[['broken']],day,h)
assert subscriptions(a,[['Test Labs','IPO','EQ','20-Dec-2026','24-Dec-2026','100','110','1.1','250','2.50']],day,h)==1
assert len(h)==1 and a[0]['total']==2.5 and a[0]['qib'] is None
assert not merge(a,('Bad','BAD',day,day,(10,5),Z),day)
for f in DATA.parent.glob('*.js'):subprocess.run(['node','--check',f],check=True)
subprocess.run(['node','-e',"""
global.window=global;global.location={protocol:'file:'};
const fs=require('fs'),vm=require('vm'),assert=require('assert');
for(let f of ['data.js','reader.js'])vm.runInThisContext(fs.readFileSync(f,'utf8'));
(async()=>{for(let k of ['snapshot','research'])assert((await (await readIPO('/api/'+k)).json()).rows.length);
const h=IPO_DATA.history;if(h.length){let id=h[0].id;assert((await (await readIPO('/api/history?issue='+id)).json()).points.length);}
location.protocol='https:';global.fetch=async()=>new Response(fs.readFileSync('data.js'));assert((await (await readIPO('/api/snapshot')).json()).rows.length===IPO_DATA.snapshot.rows.length);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})
"""],cwd=DATA.parent,check=True)
print('Verified',len(rows),'IPOs and',len(d['history']),'observations')

from research import Page,annual,listing
financial=Page('<table><tr><th></th><th>30-Sep-26</th><th>31-Mar-26</th><th>31-Mar-25</th></tr><tr><td>Revenue</td><td>999</td><td>100</td><td>50</td></tr><tr><td>Profit After Tax</td><td>77</td><td>9</td><td>(2)</td></tr></table>')
assert annual(financial)==dict(rev26=100,rev25=50,pat26=9,pat25=-2)
testx=dict(close='2026-12-17',low=184,high=194)
raw='Test IPO listed on NSE SME on December 22, 2026 at ₹180, a discount to the issue price of ₹194. List price 180.0 Listing date 22 Dec 2026'
assert listing(testx,Page(raw),Z)['openPrice']==180
assert not listing(testx,Page(raw.replace('issue price','price band')),Z)
assert not listing(testx,Page(raw.replace('22 Dec 2026','22 Dec 2036')),Z)
assert not listing(testx,Page(raw),Z,('Issue price ₹192 Listing price ₹180',Z))
for x in rows:
 l=x.get('listing') or {}
 if l.get('dateStatus')=='actual':
  assert l.get('exchange') in ['NSE','BSE'] and l['priceSource'].startswith('https://') and l['issueSource'].startswith('https://')
  assert l['issuePrice']>0 and l['openPrice']>0 and date(l['listingDate'])<=today
for r in d['research']['rows']:
 if r.get('auto'):assert r['sources'] and all(isinstance(r.get(k),(float,int)) for k in ['rev26','pat26','rev25','pat25'])
print('Research and listing safeguards passed')
