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
