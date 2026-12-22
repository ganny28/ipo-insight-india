'use strict';
const $=id=>document.getElementById(id), q=s=>document.querySelector(s), qa=s=>[...document.querySelectorAll(s)];
const nse='https://ipoforms.nseindia.com/issueforms/html/index.jsp';
const seed=[];
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const offset=d=>{let t=new Date();t.setDate(t.getDate()+d);return t.toISOString().slice(0,10)};
const demoSeed=[{id:'demo1',name:'Example Renewables',symbol:'DEMO',open:offset(-1),close:offset(2),low:110,high:120,lot:125,total:8.4,retail:4.3,qib:11.6,nii:9.2},{id:'demo2',name:'Example Digital',symbol:'DEMO',open:offset(3),close:offset(6),low:195,high:205,lot:70,total:null,retail:null,qib:null,nii:null},{id:'demo3',name:'Example Manufacturing',symbol:'DEMO',open:offset(-8),close:offset(-5),low:95,high:100,lot:150,total:2.1,retail:2.9,qib:1.2,nii:2.2}].map(x=>({...x,asof:today(),origin:'Fictional example'}));
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
let snapshot=seed, snapshotMeta=null, syncError=false, data=read('ipo-india-v1',[]).filter(x=>x.origin==='Manual entry'), demoData=read('ipo-demo-v1',demoSeed), watch=read('ipo-watch-v1',[]), reviews=read('ipo-reviews-v1',{}), filter='All', search='', view='overview', isDemo=false;
const list=()=>isDemo?demoData:[...snapshot,...data];
const persist=()=>{write('ipo-india-v1',data);write('ipo-demo-v1',demoData);write('ipo-watch-v1',watch);write('ipo-reviews-v1',reviews)};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rupee=v=>v==null||!Number.isFinite(+v)?'—':new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:0}).format(v);
const dt=(s,year=false)=>s?new Date(s+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',...(year?{year:'numeric'}:{})}):'—';
const status=x=>!x.open||!x.close?'Upcoming':today()<x.open?'Upcoming':today()>x.close?'Closed':'Open';
const count=x=>x==null?'—':Number(x).toLocaleString('en-IN',{maximumFractionDigits:2})+'×';
const chip=(s)=>'<span class="chip '+({Open:'green',Upcoming:'blue',Closed:'gray',Apply:'green',Avoid:'red',Wait:'yellow','Research pending':'yellow'}[s]||'gray')+'">'+esc(s)+'</span>';
const priceBand=x=>x.low&&x.high?rupee(x.low)+'–'+rupee(x.high):'Not announced';
const getReview=id=>reviews[id]||{checks:[],notes:'',decision:'Research pending'};
const company=x=>'<div class="company"><div class="monogram">'+esc(x.name.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase())+'</div><div><button class="company-btn" data-research="'+esc(x.id)+'">'+esc(x.name)+'</button><small>'+esc(x.origin||'Manual entry')+' · '+dt(x.asof,true)+'</small></div></div>';
function sourceLink(x){try{const u=new URL(x.source);if(['http:','https:'].includes(u.protocol))return '<a target="_blank" rel="noopener" href="'+esc(u.href)+'">View source</a>'}catch{}return '<span>No source supplied</span>'}
function visible(){return list().filter(x=>(filter==='All'||(filter==='Watchlist'?watch.includes(x.id):status(x)===filter))&&x.name.toLowerCase().includes(search.toLowerCase()))}
function render(){
 const items=list();$('snapshot').textContent=isDemo?'Demo data · fictional companies':snapshotMeta?'Last checked · '+new Date(snapshotMeta.checkedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}):'Awaiting data snapshot';$('watchCount').textContent=items.filter(x=>watch.includes(x.id)).length;
 const metrics=[['Open IPOs',items.filter(x=>status(x)==='Open').length,'Currently accepting bids','●'],['Upcoming IPOs',items.filter(x=>status(x)==='Upcoming').length,'Scheduled to open','▣'],['Watchlist',items.filter(x=>watch.includes(x.id)).length,'Saved for research','☆'],['Research notes',items.filter(x=>getReview(x.id).decision!=='Research pending').length,'Your personal decisions','✓']];
 $('metrics').innerHTML=metrics.map(m=>'<div class="metric"><div class="symbol">'+m[3]+'</div><div class="label">'+m[0]+'</div><strong>'+m[1]+'</strong><small>'+m[2]+'</small></div>').join('');
 const next=items.filter(x=>status(x)!=='Closed').sort((a,b)=>(a.open||'9999').localeCompare(b.open||'9999'))[0];
 $('featured').innerHTML=next?'<div class="featured-title">'+company(next)+chip(status(next))+'</div><div class="stats-grid"><div><small>Price band</small><strong>'+priceBand(next)+'</strong></div><div><small>Bid lot</small><strong>'+next.lot+' shares</strong></div><div><small>One lot at cap</small><strong>'+(next.lot&&next.high?rupee(next.lot*next.high):'—')+'</strong></div></div><div class="timeline"><div><strong>'+dt(next.open)+'</strong><small>Opens</small></div><div class="track"></div><div><strong>'+dt(next.close)+'</strong><small>Closes</small></div></div><button class="outline wide" data-research="'+esc(next.id)+'">Research this IPO</button>':'<div class="empty">No upcoming or open issues in your tracker.</div>';
 options($('subSelect'),items);renderChart();renderRows();
 $('calendarRows').innerHTML=items.length?[...items].sort((a,b)=>(a.open||'9999').localeCompare(b.open||'9999')).map(x=>'<div class="calendar-row">'+company(x)+'<div><strong>'+dt(x.open,true)+' – '+dt(x.close,true)+'</strong><p>Offer period</p></div>'+chip(status(x))+'</div>').join(''):'<div class="empty">No issues to show.</div>';
 const saved=items.filter(x=>watch.includes(x.id));
 $('watchCards').innerHTML=saved.length?saved.map(x=>'<article class="panel"><div class="featured-title">'+company(x)+chip(status(x))+'</div><div class="stats-grid"><div><small>Price band</small><strong>'+priceBand(x)+'</strong></div><div><small>Lot size</small><strong>'+(x.lot||'—')+'</strong></div><div><small>Subscription</small><strong>'+count(x.total)+'</strong></div></div><button class="outline" data-star="'+esc(x.id)+'">Remove from watchlist</button> <button class="primary" data-research="'+esc(x.id)+'">Research</button></article>').join(''):'<article class="panel empty">No saved IPOs yet. Select the star beside a company in the tracker.</article>';
 options($('researchSelect'),items);renderResearch();renderShortlist();renderTools();renderListing();renderQuality();renderScreener();renderAutomaticMatches();if(view==='history'&&!historyLoading)openHistory();
}
function options(el,items){const old=el.value;el.innerHTML=items.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('');if(items.some(x=>x.id===old))el.value=old;el.disabled=!items.length}
function renderRows(){let rows=visible();$('rows').innerHTML=rows.length?rows.map(x=>'<tr><td>'+company(x)+'</td><td>'+chip(status(x))+'</td><td>'+dt(x.open)+' – '+dt(x.close)+'</td><td>'+priceBand(x)+'</td><td>'+(x.lot||'—')+'</td><td>'+count(x.total)+'</td><td>'+rowAnalysisCell(x)+'</td><td>'+personalDecisionControl(x)+'</td><td><div class="actions"><button class="icon-btn '+(watch.includes(x.id)?'starred':'')+'" data-star="'+esc(x.id)+'" aria-label="'+(watch.includes(x.id)?'Remove from':'Add to')+' watchlist">'+(watch.includes(x.id)?'★':'☆')+'</button><button class="mini" data-edit="'+esc(x.id)+'">'+(isDemo||x.origin==='Manual entry'?'Edit':'Details')+'</button></div></td></tr>').join(''):'<tr><td colspan="9" class="empty">No IPOs match this filter.</td></tr>';$('tableFooter').textContent='Showing '+rows.length+' of '+list().length+' tracked issues · '+(isDemo?'Fictional examples only':'Scheduled snapshot and your manual entries')}
function renderChart(){let x=list().find(x=>x.id===$('subSelect').value);if(!x||[x.total,x.retail,x.qib,x.nii].every(v=>v==null)){$('subChart').innerHTML='<div class="sub-empty"><div class="empty-icon">▥</div><b>Subscription data unavailable</b><span>Check the official exchange or enter verified figures.</span></div>';return}let max=Math.max(1,...[x.total,x.retail,x.qib,x.nii].filter(v=>v!=null));$('subChart').innerHTML=[['Retail',x.retail],['QIB',x.qib],['NII',x.nii],['Total',x.total]].map(([k,v])=>'<div class="chart-row"><span>'+k+'</span><div class="bar"><i style="width:'+Math.max(0,(v||0)/max*100)+'%"></i></div><span class="bar-value">'+count(v)+'</span></div>').join('')+'<small style="color:#64748b">As of '+dt(x.asof,true)+' · '+esc(x.origin)+'</small>'}
const criteria=['Read the latest RHP and risk factors','Review revenue, profits and operating cash flow','Compare offer valuation with listed peers','Review debt levels and use of proceeds','Understand promoter holdings and offer for sale','Check official subscription figures and allocation terms'];
function renderResearch(){const x=list().find(x=>x.id===$('researchSelect').value);const r=x?getReview(x.id):{checks:[],notes:'',decision:'Research pending'};$('checklist').innerHTML=criteria.map((c,i)=>'<label class="check-row"><input type="checkbox" data-check="'+i+'" '+(r.checks.includes(i)?'checked':'')+' '+(!x?'disabled':'')+'>'+c+'</label>').join('');$('researchInfo').innerHTML=x?'<div class="stats-grid"><div><small>Price band</small><strong>'+priceBand(x)+'</strong></div><div><small>Subscription</small><strong>'+count(x.total)+'</strong></div><div><small>Source</small>'+sourceLink(x)+'</div></div>':'<p>Add an issue first.</p>';$('notes').value=r.notes;$('decision').value=r.decision;$('saveResearch').disabled=!x;$('savedMsg').textContent='';$('notes').disabled=!x;$('decision').disabled=!x;}
function show(v){view=v;qa('.view').forEach(x=>x.classList.toggle('hidden',x.id!==v));qa('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view===v));$('crumb').textContent={overview:'Overview',calendar:'IPO Calendar',watchlist:'Watchlist',research:'My Research Notes',shortlist:'IPO Financials',about:'About & Privacy',compare:'Compare IPOs',applications:'My Applications',deadlines:'Deadline Radar',listingPerformance:'Listing Performance',calculator:'Lot calculator',history:'Subscription History',quality:'Data Health & Sources'}[v];if(v==='research')renderResearch();if(v==='history')openHistory();if(v==='quality')renderQuality();window.scrollTo({top:0,behavior:'instant'})}
function openEditor(id){let x=list().find(x=>x.id===id);if(x&&!isDemo&&x.origin!=='Manual entry'){show('research');$('researchSelect').value=x.id;renderResearch();return;}$('ipoForm').reset();$('formError').textContent='';$('modalTitle').textContent=x?'Edit IPO':'Add an IPO';$('deleteIpo').classList.toggle('hidden',!x);let f=$('ipoForm').elements;f.asof.value=today();if(x)Object.keys(x).forEach(k=>{if(f[k]&&x[k]!=null)f[k].value=x[k]});$('editor').showModal()}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.view)show(b.dataset.view);if(b.dataset.filter){filter=b.dataset.filter;qa('[data-filter]').forEach(x=>x.classList.toggle('selected',x===b));renderRows()}if(b.dataset.star){let id=b.dataset.star;watch=watch.includes(id)?watch.filter(v=>v!==id):[...watch,id];persist();render()}if(b.dataset.research){show('research');$('researchSelect').value=b.dataset.research;renderResearch()}if(b.dataset.edit)openEditor(b.dataset.edit)});
$('demo').addEventListener('change',e=>{isDemo=e.target.checked;filter='All';search='';$('search').value='';qa('[data-filter]').forEach(x=>x.classList.toggle('selected',x.dataset.filter==='All'));render()});
$('search').addEventListener('input',e=>{search=e.target.value;renderRows()});$('subSelect').addEventListener('change',renderChart);$('researchSelect').addEventListener('change',renderResearch);$('addOpen').onclick=()=>openEditor();$('closeEditor').onclick=()=>$('editor').close();
$('ipoForm').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target),v=Object.fromEntries(f.entries());if(v.close<v.open||+v.high<+v.low){$('formError').textContent='Check that closing date and upper price are not below their starting values.';return}if(v.source&&!/^https?:\/\//i.test(v.source)){$('formError').textContent='Source must be an HTTP or HTTPS URL.';return}let old=list().find(x=>x.id===v.id),x={...old,...v,id:v.id||'local-'+Date.now(),origin:isDemo?'Fictional example':'Manual entry'};['low','high','lot','total','retail','qib','nii'].forEach(k=>x[k]=v[k]===''?null:Number(v[k]));const target=isDemo?demoData:data;if(old)target[target.findIndex(y=>y.id===x.id)]=x;else target.push(x);persist();$('editor').close();render()};
$('deleteIpo').onclick=()=>{let id=$('ipoForm').elements.id.value;if(!id||!confirm('Delete this issue from your local tracker?'))return;let target=isDemo?demoData:data,i=target.findIndex(x=>x.id===id);if(i>=0)target.splice(i,1);watch=watch.filter(x=>x!==id);delete reviews[id];persist();$('editor').close();render()};
$('saveResearch').onclick=()=>{let id=$('researchSelect').value;if(!id)return;reviews[id]={checks:qa('[data-check]:checked').map(x=>+x.dataset.check),notes:$('notes').value,decision:$('decision').value};persist();renderRows();$('savedMsg').textContent='Research saved on this device.'};
const calc=()=>{const vals=['price','lot','lots','listing'].map(k=>Number($(k).value));let [price,lot,lots,listing]=vals;if(vals.some(v=>!Number.isFinite(v)||v<0)||price<=0||lot<1||lots<1||!Number.isInteger(lot)||!Number.isInteger(lots)){$('bid').textContent='—';$('gain').textContent='—';$('return').textContent='Enter valid bid details';return}let cost=price*lot*lots,gain=(listing-price)*lot*lots;$('bid').textContent=rupee(cost);$('gain').textContent=rupee(gain);$('gain').style.color=gain<0?'#bb3e42':'#087f66';$('return').textContent=(gain/cost*100).toFixed(2)+'% hypothetical return'};
['price','lot','lots','listing'].forEach(k=>$(k).addEventListener('input',calc));
$('export').onclick=()=>{let csv=[['Company','Status','Open','Close','Lower price','Upper price','Lot','Total subscription','Financial status','Conditions explanation','Personal decision','Source','Data date'],...visible().map(x=>[x.name,status(x),x.open,x.close,x.low,x.high,x.lot,x.total,rowFinancialEvidence(x).state,rowFinancialEvidence(x).reason,getReview(x.id).decision,x.source,x.asof])].map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\n');let a=document.createElement('a'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.href=url;a.download=isDemo?'ipo-demo.csv':'ipo-tracker.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
let researchData=[],researchFilter='all';
const known=v=>typeof v==='number'&&Number.isFinite(v);
const number=(v,unit='')=>known(v)?v.toLocaleString('en-IN',{maximumFractionDigits:2})+unit:'Not verified';
const compare=(a,b,f)=>known(a)&&known(b)?f(a,b):null;
function examine(x){
 const r=researchData.find(y=>x.name.toLowerCase().includes(y.key))||{};
 const pe=known(r.eps)&&r.eps>0&&known(x.high)?x.high/r.eps:null;
 const vals=[compare(r.rev26,r.rev25,(a,b)=>a>b),compare(r.pat26,r.pat25,(a,b)=>a>b&&a>0),known(r.cfo)?r.cfo>0:null,known(r.de)?r.de<=1:null,compare(pe,r.peer,(a,b)=>a<=b)];
 return {x,r,pe,vals,passed:vals.filter(v=>v===true).length,state:vals.every(v=>v===true)?'pass':vals.some(v=>v===false)?'review':'pending'};
}
function renderShortlist(){
 const rows=isDemo?[]:snapshot.filter(x=>status(x)!=='Closed').map(examine).sort((a,b)=>a.x.name.localeCompare(b.x.name));
 const available=rows.filter(y=>y.r.date).length;
 $('shortMetrics').innerHTML=[['Open & upcoming',rows.length,'Current offer records'],['Financial records',available,'With sourced figures'],['Data pending',rows.length-available,'No verified financial record']].map(m=>'<div class="metric"><span class="label">'+m[0]+'</span><strong>'+m[1]+'</strong><small>'+m[2]+'</small></div>').join('');
 $('shortTeaser').innerHTML='<div><small>IPO FINANCIALS</small><h2>'+available+' current IPO financial records</h2><p>Explore published financial metrics and source documents.</p></div><button class="primary" data-view="shortlist">View financial data</button>';
 const display=rows.filter(y=>researchFilter==='all'||(researchFilter==='available'?!!y.r.date:!y.r.date));
 $('shortCards').innerHTML=display.length?display.map(({x,r,pe})=>'<article class="panel research-card"><div class="featured-title"><div><h2>'+esc(x.name)+'</h2><small>'+esc(status(x))+' · '+priceBand(x)+' · Closes '+dt(x.close,true)+'</small></div>'+chip(r.date?'Data available':'Data pending')+'</div><div class="research-figures">'+[['FY26 revenue',number(r.rev26,' Cr')],['FY25 revenue',number(r.rev25,' Cr')],['FY26 PAT',number(r.pat26,' Cr')],['FY25 PAT',number(r.pat25,' Cr')],['Operating cash',number(r.cfo,' Cr')],['Debt / equity',number(r.de,'×')],['Historical P/E',number(pe,'×')],['Disclosed peer P/E',number(r.peer,'×')],['Subscription',count(x.total)+' · '+dt(x.asof,true)]].map(m=>'<div><small>'+m[0]+'</small><b>'+m[1]+'</b></div>').join('')+'</div><p>Review the original offer document, financial statements and risk factors before making an investment decision.</p><small>'+esc(r.basis||'No financial record yet')+(r.date?' · Reviewed '+dt(r.date,true):'')+'</small><div class="research-links">'+(r.sources||[]).map((u,i)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">Source '+(i+1)+'</a>').join(' ')+'<button class="outline" data-research="'+esc(x.id)+'">My research notes</button></div></article>').join(''):'<article class="panel empty">'+(isDemo?'Financial data is available in official-source mode.':'No financial records in this category. Select All or check again later.')+'</article>';
}
async function refreshResearch(){try{const r=await readIPO('/api/research',{cache:'no-store'});if(!r.ok)throw Error();const j=await r.json();if(Array.isArray(j.rows)){researchData=j.rows;screenResearchMeta=j;screenResearchError=false}renderShortlist();renderCompare();renderQuality();renderScreener();renderAutomaticMatches();renderRows()}catch{ $('researchFresh').textContent='Research service unavailable; showing previously loaded evidence only.';screenResearchError=true;renderScreener();renderAutomaticMatches() }}

$('researchFilter').onchange=e=>{researchFilter=e.target.value;renderShortlist()};
const cmpIds=['cmp1','cmp2','cmp3'];
function compareOptions(){
 const items=list().filter(x=>status(x)!=='Closed');
 const chosen=new Set();
 cmpIds.forEach((id,i)=>{
  const el=$(id),old=el.value;
  el.innerHTML=(i===2?'<option value="">None</option>':'')+items.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('');
  if(items.some(x=>x.id===old)&&!chosen.has(old))el.value=old;
  else if(i!==2){const next=items.find(x=>!chosen.has(x.id));el.value=next?next.id:'';}
  else el.value='';
  if(el.value)chosen.add(el.value);
 });
}
function renderCompare(){
 const selected=cmpIds.map(id=>list().find(x=>x.id===$(id).value)).filter(Boolean);
 const unique=[...new Map(selected.map(x=>[x.id,x])).values()];
 if(!unique.length){$('compareTable').innerHTML='<p class="empty">No current IPOs available to compare.</p>';$('scenarioTable').innerHTML='';return}
 const budget=Number($('cmpBudget').value),r=unique.map(examine);
 const money=v=>known(v)?rupee(v):'Not verified';
 const pct=(a,b)=>known(a)&&known(b)&&b>0?((a/b-1)*100).toFixed(1)+'%':'Not verified';
 const rows=[
 ['Status',o=>chip(status(o.x))],['Price band',o=>priceBand(o.x)],['Offer period',o=>dt(o.x.open,true)+' – '+dt(o.x.close,true)],
 ['Lot size',o=>number(o.x.lot)],['One lot at cap',o=>money(known(o.x.high)&&known(o.x.lot)?o.x.high*o.x.lot:null)],
 ['Lots within budget',o=>known(o.x.high)&&known(o.x.lot)&&o.x.high*o.x.lot>0&&Number.isFinite(budget)&&budget>=0&&$('cmpBudget').value!==''?String(Math.floor(budget/(o.x.high*o.x.lot))):'Not verified'],
 ['Total subscription',o=>count(o.x.total)+' · '+dt(o.x.asof,true)],['Retail subscription',o=>count(o.x.retail)],['QIB subscription',o=>count(o.x.qib)],['NII subscription',o=>count(o.x.nii)],
 ['FY26 revenue (₹ Cr)',o=>number(o.r.rev26)],['Revenue growth',o=>pct(o.r.rev26,o.r.rev25)],['FY26 PAT (₹ Cr)',o=>number(o.r.pat26)],['PAT growth',o=>pct(o.r.pat26,o.r.pat25)],['Operating cash (₹ Cr)',o=>number(o.r.cfo)],['Debt / equity',o=>number(o.r.de,'×')],['Historical P/E / peer',o=>number(o.pe,'×')+' / '+number(o.r.peer,'×')],
 ['Evidence date',o=>dt(o.r.date,true)],['Sources',o=>sourceLink(o.x)+' '+(o.r.sources||[]).map((u,i)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener">Research '+(i+1)+'</a>').join(' ')]];
 const header='<thead><tr><th>Metric</th>'+r.map(o=>'<th>'+esc(o.x.name)+'</th>').join('')+'</tr></thead>';
 $('compareTable').innerHTML='<table class="compare-table">'+header+'<tbody>'+rows.map(([label,f])=>'<tr><th>'+label+'</th>'+r.map(o=>'<td>'+f(o)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(unique.length<selected.length?'<p class="note">Duplicate selections are shown once. Choose different companies to compare.</p>':'');
 $('scenarioTable').innerHTML='<table class="compare-table">'+header.replace('Metric','Price change')+'<tbody>'+[-20,-10,0,10,20].map(p=>'<tr><th>'+(p>0?'+':'')+p+'%</th>'+r.map(o=>{const amount=known(o.x.high)&&known(o.x.lot)?o.x.high*o.x.lot*p/100:null;return '<td class="'+(p<0?'bad':p>0?'good':'')+'">'+(amount===null?'Not verified':(amount>0?'+':'')+rupee(amount))+'</td>'}).join('')+'</tr>').join('')+'</tbody></table>';
}
cmpIds.forEach(id=>$(id).onchange=renderCompare);$('cmpBudget').oninput=renderCompare;
let journal=read('ipo-journal-v1',[]);
if(!Array.isArray(journal))journal=[];
const jf=$('journalForm'),je=jf.elements;
function updateJournalOptions(){
 const old=$('journalIpo').value;const items=list();
 const option=items.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>');
 if(old&&!items.some(x=>x.id===old)){const saved=journal.find(x=>x.ipoId===old);if(saved)option.push('<option value="'+esc(saved.ipoId)+'">'+esc(saved.name)+' (saved record)</option>')}
 $('journalIpo').innerHTML=option.join('');
 if([...$('journalIpo').options].some(x=>x.value===old))$('journalIpo').value=old;
 $('journalSave').disabled=isDemo||!$('journalIpo').value;
}
function populateJournal(){
 const x=list().find(x=>x.id===je.ipoId.value);
 if(x){je.size.value=x.lot??'';je.price.value=x.high??''}
 estimateJournal();
}
function estimateJournal(){
 je.shares.disabled=je.state.value!=='Allotted';if(je.shares.disabled)je.shares.value=0;
 const amount=Number(je.lots.value)*Number(je.size.value)*Number(je.price.value);
 $('journalEstimate').textContent='Illustrative bid amount: '+(Number.isFinite(amount)?rupee(amount):'—')+'. Estimated from the values entered.';
}
function resetJournal(){jf.reset();je.entryId.value='';je.date.value=today();$('journalTitle').textContent='Record an application';$('journalSave').textContent='Save application';populateJournal()}
function renderJournal(){
 const pending=journal.filter(x=>x.state==='Pending'),allotted=journal.filter(x=>x.state==='Allotted');const outcomes=allotted.map(journalPL).filter(x=>known(x.amount)),gross=outcomes.reduce((a,x)=>a+x.amount,0);
 const pendingAmount=pending.reduce((t,x)=>t+x.lots*x.size*x.price,0),cost=allotted.reduce((t,x)=>t+x.shares*(x.issuePrice??x.price),0);
 $('journalMetrics').innerHTML=[['Pending bids',pending.length,'Manual records'],['Estimated pending bid amount',rupee(pendingAmount),'Not actual bank balance'],['Allotted cost estimate',rupee(cost),'Based on saved records'],['Gross listing P/L',outcomes.length?plText(gross):'—',outcomes.length+' allotment records with actual prices']].map(([a,b,c])=>'<div class="metric"><span class="label">'+a+'</span><strong>'+b+'</strong><small>'+c+'</small></div>').join('');
 $('journalRows').innerHTML=journal.length?'<table class="compare-table"><thead><tr><th>Company</th><th>Status</th><th>Bid amount</th><th>Shares allotted</th><th>Gross listing P/L</th><th>Actions</th></tr></thead><tbody>'+[...journal].sort((a,b)=>b.date.localeCompare(a.date)).map(x=>'<tr><td>'+esc(x.name)+'<small class="cell-meta">'+dt(x.date,true)+'</small></td><td>'+esc(x.state)+'</td><td>'+rupee(x.lots*x.size*x.price)+'</td><td>'+x.shares+'</td><td>'+(plText(journalPL(x).amount)+'<small class="cell-meta">'+esc(journalPL(x).basis)+'</small>')+'</td><td><button class="mini" data-jedit="'+esc(x.entryId)+'">Edit</button> <button class="mini" data-jdelete="'+esc(x.entryId)+'">Delete</button></td></tr>').join('')+'</tbody></table>':'<div class="empty">No applications recorded yet.</div>';
}
je.ipoId.onchange=populateJournal;jf.oninput=estimateJournal;
$('journalClear').onclick=()=>{resetJournal();$('journalMsg').textContent=''};
jf.onsubmit=e=>{
 e.preventDefault();if(isDemo){$('journalMsg').textContent='Switch to official-source mode before saving.';return}
 const x=list().find(y=>y.id===je.ipoId.value),old=journal.find(y=>y.entryId===je.entryId.value);
 if(!x&&!old){$('journalMsg').textContent='Choose a company.';return}
 const lots=+je.lots.value,size=+je.size.value,price=+je.price.value,shares=je.state.value==='Allotted'?+je.shares.value:0,issuePrice=je.issuePrice.value===''?null:+je.issuePrice.value,listingPrice=je.listingPrice.value===''?null:+je.listingPrice.value;
 if(!Number.isInteger(lots)||lots<1||!Number.isInteger(size)||size<1||!Number.isFinite(price)||price<=0||!Number.isInteger(shares)||shares<0||shares>lots*size||(je.state.value==='Allotted'&&shares===0)||!je.date.value){$('journalMsg').textContent='Check lots, bid price, date and allotted shares.';return}
 const row={entryId:old?.entryId||'bid-'+Date.now(),ipoId:je.ipoId.value,name:x?.name||old.name,date:je.date.value,lots,size,price,shares,state:je.state.value,issuePrice,listingPrice};
 if(old)journal=journal.map(y=>y.entryId===old.entryId?row:y);else journal.push(row);write('ipo-journal-v1',journal);renderJournal();resetJournal();$('journalMsg').textContent='Saved on this device.';
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.jedit){const x=journal.find(y=>y.entryId===b.dataset.jedit);if(!x)return;show('applications');if(![...je.ipoId.options].some(o=>o.value===x.ipoId))je.ipoId.add(new Option(x.name+' (saved record)',x.ipoId));for(const k of ['entryId','ipoId','lots','size','price','date','state','shares','issuePrice','listingPrice'])je[k].value=x[k]??'';$('journalTitle').textContent='Edit application';$('journalSave').textContent='Save changes';estimateJournal();$('journalMsg').textContent=''}
 if(b.dataset.jdelete&&confirm('Delete this saved application?')){journal=journal.filter(y=>y.entryId!==b.dataset.jdelete);write('ipo-journal-v1',journal);renderJournal();resetJournal()}
});
function downloadFile(filename,value,type){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([value],{type}));a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$('appExport').onclick=()=>{const columns=['name','date','lots','size','price','state','shares','issuePrice','listingPrice'];const csv=[columns,...journal.map(x=>columns.map(k=>x[k]))].map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\n');downloadFile('ipo-application-journal.csv',csv,'text/csv')};
const addDate=(date,days)=>{const t=new Date(date+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+days);return t.toISOString().slice(0,10)};
function deadlineEvents(){
 const start=today(),end=addDate(start,+$('deadlineScope').value);
 return (isDemo?[]:snapshot).flatMap(x=>[['Opens',x.open],['Closes',x.close]].filter(([kind,date])=>date&&date>=start&&date<=end).map(([kind,date])=>({x,kind,date}))).sort((a,b)=>a.date.localeCompare(b.date)||a.kind.localeCompare(b.kind));
}
function renderDeadlines(){
 const events=deadlineEvents(),closing=events.filter(e=>e.kind==='Closes');
 $('deadlineMetrics').innerHTML=[['Closing today',closing.filter(e=>e.date===today()).length,'Check actual bid cut-off'],['Opening dates',events.filter(e=>e.kind==='Opens').length,'Selected date range'],['Closing dates',closing.length,'Selected date range']].map(([a,b,c])=>'<div class="metric"><span class="label">'+a+'</span><strong>'+b+'</strong><small>'+c+'</small></div>').join('');
 $('deadlineRows').innerHTML=events.length?events.map(({x,kind,date})=>'<div class="radar-row"><div class="radar-date"><strong>'+dt(date)+'</strong><small>'+Math.round((Date.parse(date)-Date.parse(today()))/86400000)+' days</small></div><div><b>'+esc(x.name)+'</b><small class="cell-meta">'+priceBand(x)+' · verified '+dt(x.asof,true)+' · '+sourceLink(x)+'</small></div><span class="chip '+(kind==='Closes'?'yellow':'blue')+'">'+kind+'</span><button class="mini" data-calendar="'+esc(x.id)+'" data-kind="'+kind+'">Download event</button></div>').join(''):'<p class="empty">'+(isDemo?'Switch to official-source mode to view verified dates.':'No dates in the selected range.')+'</p>';
 const next=closing[0];$('deadlineTeaser').innerHTML='<div><small>DEADLINE RADAR</small><h2>'+(next?esc(next.x.name)+' closes '+dt(next.date):'No verified closing dates this week')+'</h2><p>Check the cut-off and export an IPO calendar.</p></div><button class="primary" data-view="deadlines">View deadlines</button>';
}
function makeIcs(events){
 const clean=s=>String(s).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
 const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//IPO Insight India//IPO Dates//EN','CALSCALE:GREGORIAN'];
 for(const {x,kind,date} of events){lines.push('BEGIN:VEVENT','UID:'+clean(x.id+'-'+kind+'-'+date+'@ipo-insight'),'DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+date.replaceAll('-',''),'DTEND;VALUE=DATE:'+addDate(date,1).replaceAll('-',''),'SUMMARY:'+clean(x.name+' IPO '+kind),'DESCRIPTION:'+clean('Check official offer notice and broker cut-off. Source: '+(x.source||'not provided')),'END:VEVENT')}
 lines.push('END:VCALENDAR');return lines.join('\r\n')+'\r\n';
}
$('deadlineScope').onchange=renderDeadlines;
$('calendarExport').onclick=()=>{const events=deadlineEvents();if(events.length)downloadFile('ipo-deadlines.ics',makeIcs(events),'text/calendar');else alert('No deadlines available for this range.')};
document.addEventListener('click',e=>{const b=e.target.closest('[data-calendar]');if(!b)return;const event=deadlineEvents().find(v=>v.x.id===b.dataset.calendar&&v.kind===b.dataset.kind);if(event)downloadFile('ipo-event.ics',makeIcs([event]),'text/calendar')});
function renderTools(){
 compareOptions();renderCompare();updateJournalOptions();renderJournal();renderDeadlines();
 if(!je.entryId.value&&!je.size.value)populateJournal();
}
je.date.value=today();

$('clearLocal').onclick=()=>{if(!confirm('Delete your watchlist, notes, manual entries and application journal from this browser?'))return;for(const k of ['ipo-india-v1','ipo-demo-v1','ipo-watch-v1','ipo-reviews-v1','ipo-journal-v1','ipo-screen-v1']){try{localStorage.removeItem(k)}catch{}}location.reload()};
let historyCatalog=[], historyPoints=[], historyLoading=false, historyRequest=0;
const hcat={total:'Total',retail:'Retail',qib:'QIB',nii:'NII'};
const stamp=v=>v?new Date(v).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'}):'Not available';
function setHistoryCatalog(items){
 const el=$('historyIssue'),old=el.value,merged=new Map();
 for(const x of [...items,...snapshot])if(x.id&&x.name)merged.set(x.id,x);
 historyCatalog=[...merged.values()].sort((a,b)=>a.name.localeCompare(b.name));
 el.innerHTML=historyCatalog.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('');
 if(historyCatalog.some(x=>x.id===old))el.value=old;
 el.disabled=!historyCatalog.length;
}
async function openHistory(){
 if(isDemo){$('historyStatus').textContent='Subscription history is available only for recorded real issues.';historyPoints=[];renderHistory();return}
 if(historyLoading)return;historyLoading=true;
 try{const res=await readIPO('/api/history',{cache:'no-store'});if(!res.ok)throw Error();const j=await res.json();setHistoryCatalog(j.issues||[]);await loadIssueHistory()}
 catch{setHistoryCatalog(snapshot);$('historyStatus').textContent='History service is unavailable. Please retry.';historyPoints=[];renderHistory()}
 finally{historyLoading=false}
}
async function loadIssueHistory(){
 const id=$('historyIssue').value,request=++historyRequest;historyPoints=[];$('historyExport').disabled=true;
 if(!id||isDemo){$('historyStatus').textContent='No recorded issue available.';renderHistory();return}
 $('historyStatus').textContent='Loading recorded observations…';renderHistory();
 try{const res=await readIPO('/api/history?issue='+encodeURIComponent(id),{cache:'no-store'});if(!res.ok)throw Error();const data=await res.json();if(request!==historyRequest||$('historyIssue').value!==id)return;
 historyPoints=Array.isArray(data.points)?data.points:[];$('historyStatus').textContent=historyPoints.length?'Recorded observations available. Source dates appear below.':'No historical observations recorded yet.';renderHistory()}
 catch{if(request===historyRequest){$('historyStatus').textContent='Could not load history. Please retry.';renderHistory()}}
}
function historyVisible(){
 const days=Number($('historyRange').value)||30,cut=Date.now()-days*86400000;
 return historyPoints.filter(x=>Number.isFinite(Date.parse(x.observedAt))&&Date.parse(x.observedAt)>=cut).sort((a,b)=>a.observedAt.localeCompare(b.observedAt));
}
function renderHistory(){
 const points=historyVisible(),cat=$('historyCategory').value,values=points.filter(x=>known(x[cat])),first=values[0],last=values.at(-1);
 $('historyTitle').textContent=hcat[cat]+' subscription observations';
 $('historyMetrics').innerHTML=[['Observations',points.length,'Within selected period'],['Latest reported '+hcat[cat],last?count(last[cat]):'—',last?'Source '+dt(last.sourceAsOf,true):'No recorded figure'],['Change across observations',values.length>1?(last[cat]-first[cat]>=0?'+':'')+(last[cat]-first[cat]).toFixed(2)+'×':'—','Not a prediction']].map(([a,b,c])=>'<div class="metric"><span class="label">'+esc(a)+'</span><strong>'+esc(b)+'</strong><small>'+esc(c)+'</small></div>').join('');
 const box=$('historyChart');
 if(values.length===0)box.innerHTML='<div class="empty">No reported '+esc(hcat[cat])+' subscription figures in this period.</div>';
 else if(values.length===1)box.innerHTML='<div class="single-observation"><strong>'+count(last[cat])+'</strong><p>One recorded value · '+esc(stamp(last.observedAt))+'</p><small>A trend needs at least two reported observations. More data will accumulate with scheduled updates.</small></div>';
 else{
  box.innerHTML='<canvas id="trendCanvas" role="img" aria-label="'+esc(hcat[cat])+' subscription chart for recorded observations"></canvas>';
  drawHistoryChart(points,cat);
 }
 $('historyTable').innerHTML=points.length?'<table class="compare-table"><thead><tr><th>Observed (IST)</th><th>Source date</th><th>Total</th><th>Retail</th><th>QIB</th><th>NII</th><th>Source</th></tr></thead><tbody>'+[...points].reverse().map(x=>'<tr><td>'+esc(stamp(x.observedAt))+'</td><td>'+dt(x.sourceAsOf,true)+'</td>'+['total','retail','qib','nii'].map(k=>'<td>'+count(x[k])+'</td>').join('')+'<td>'+sourceLink(x)+'</td></tr>').join('')+'</tbody></table>':'<p class="empty">No records in the selected period.</p>';
 $('historyExport').disabled=!points.length;
}
function drawHistoryChart(points,cat){
 const canvas=$('trendCanvas');if(!canvas)return;const width=Math.max(280,canvas.parentElement.clientWidth||600),height=260,ratio=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);canvas.style.width=width+'px';canvas.style.height=height+'px';const ctx=canvas.getContext('2d');if(!ctx)return;ctx.scale(ratio,ratio);
 const left=56,right=16,top=19,bottom=38,area=height-top-bottom,span=width-left-right;
 const good=points.filter(x=>known(x[cat])),max=Math.max(1,...good.map(x=>x[cat]))*1.12;
 const start=Date.parse(points[0].observedAt),end=Date.parse(points.at(-1).observedAt),xFor=x=>left+span*(end===start?0:(Date.parse(x.observedAt)-start)/(end-start));
 const yFor=y=>top+area*(1-y/max);ctx.font='12px system-ui';ctx.fillStyle='#64748b';ctx.strokeStyle='#e2e8f0';ctx.lineWidth=1;
 for(let i=0;i<=4;i++){const y=top+area*i/4;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(width-right,y);ctx.stroke();ctx.textAlign='right';ctx.fillText(Number((max*(1-i/4)).toFixed(1))+'×',left-9,y+4)}
 ctx.textAlign='left';ctx.fillText(new Date(start).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'}),left,height-12);ctx.textAlign='right';ctx.fillText(new Date(end).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'}),width-right,height-12);
 ctx.lineWidth=2.5;ctx.strokeStyle='#087f66';let previous=null;
 for(const p of points){if(!known(p[cat])){previous=null;continue}const x=xFor(p),y=yFor(p[cat]);if(previous){ctx.beginPath();ctx.moveTo(previous.x,previous.y);ctx.lineTo(x,y);ctx.stroke()}ctx.fillStyle='#087f66';ctx.beginPath();ctx.arc(x,y,good.length>80?2:3.5,0,2*Math.PI);ctx.fill();previous={x,y}}
}
function csvFile(name,rows){const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\n');downloadFile(name,csv,'text/csv')}
$('historyIssue').onchange=loadIssueHistory;$('historyCategory').onchange=renderHistory;$('historyRange').onchange=renderHistory;$('historyRefresh').onclick=openHistory;
$('historyExport').onclick=()=>csvFile('ipo-subscription-history.csv',[['Company','Observed at (UTC)','Source date','Total','Retail','QIB','NII','Source'],...historyVisible().map(x=>[x.name,x.observedAt,x.sourceAsOf,x.total,x.retail,x.qib,x.nii,x.source])]);
window.addEventListener('resize',()=>{if(view==='history'&&$('trendCanvas'))drawHistoryChart(historyVisible(),$('historyCategory').value)});
const present=v=>v!==null&&v!==undefined&&v!=='';
const coverageFields=['open','close','low','high','lot','total','retail','qib','nii'];
function qualityInfo(x){
 const r=researchData.find(y=>x.name.toLowerCase().includes(y.key))||{};
 const fields=coverageFields.filter(k=>present(x[k])).length;
 const age=x.asof?Math.round((Date.parse(today())-Date.parse(x.asof))/86400000):null;
 return {x,r,fields,age};
}
function qualityList(){
 let rows=(isDemo?[]:snapshot).map(qualityInfo);
 const f=$('qualityFilter').value,sort=$('qualitySort').value;
 rows=rows.filter(({x,fields})=>f==='all'||(f==='open'&&status(x)==='Open')||(f==='upcoming'&&status(x)==='Upcoming')||(f==='watch'&&watch.includes(x.id))||(f==='missing'&&fields<coverageFields.length));
 return rows.sort((a,b)=>sort==='coverage'?a.fields-b.fields||a.x.name.localeCompare(b.x.name):sort==='date'?(a.x.asof||'').localeCompare(b.x.asof||''):a.x.name.localeCompare(b.x.name));
}
function renderQuality(){
 const all=(isDemo?[]:snapshot).map(qualityInfo),rows=qualityList(),sub=all.filter(({x})=>['total','retail','qib','nii'].some(k=>present(x[k]))).length,research=all.filter(({r})=>r.date).length;
 const stampValue=snapshotMeta?.checkedAt?stamp(snapshotMeta.checkedAt):'Awaiting data';
 $('qualityMetrics').innerHTML=[['Snapshot checked',stampValue,syncError?'Latest request failed':'Source refresh time · IST'],['Subscription available',sub+' / '+all.length,'At least one category reported'],['Financial records',research+' / '+all.length,'Sourced record availability']].map(([a,b,c])=>'<div class="metric quality-metric"><span class="label">'+esc(a)+'</span><strong>'+esc(b)+'</strong><small>'+esc(c)+'</small></div>').join('');
 $('qualityRows').innerHTML=rows.length?'<table class="compare-table"><thead><tr><th>Company</th><th>Offer status</th><th>Source date</th><th>Data fields present</th><th>Missing fields</th><th>Financial data</th><th>Source and history</th></tr></thead><tbody>'+rows.map(({x,r,fields,age})=>'<tr><td>'+esc(x.name)+'</td><td>'+chip(status(x))+'</td><td>'+dt(x.asof,true)+'<small class="cell-meta">'+(age===null?'Date unavailable':age<0?'Future date — verify':age===0?'Dated today':age+' days old')+'</small></td><td><div class="coverage"><div class="bar"><i style="width:'+Math.round(fields/coverageFields.length*100)+'%"></i></div><span>'+fields+' / '+coverageFields.length+'</span></div></td><td>'+esc(coverageFields.filter(k=>!present(x[k])).map(k=>({open:'Open date',close:'Close date',low:'Lower price',high:'Upper price',lot:'Lot size',total:'Total',retail:'Retail',qib:'QIB',nii:'NII'}[k])).join(', ')||'None')+'</td><td>'+(r.date?'Recorded '+dt(r.date,true):'Not yet verified')+'</td><td>'+sourceLink(x)+'<br><button class="mini" data-history-issue="'+esc(x.id)+'">History</button></td></tr>').join('')+'</tbody></table>':'<p class="empty">'+(isDemo?'Source coverage is available in official-source mode.':'No matching issues in the current snapshot.')+'</p>';
}
$('qualityFilter').onchange=renderQuality;$('qualitySort').onchange=renderQuality;
$('qualityExport').onclick=()=>csvFile('ipo-data-coverage.csv',[['Company','Status','Source date','Fields present','Missing fields','Financial record date','Source'],...qualityList().map(({x,r,fields})=>[x.name,status(x),x.asof,fields,coverageFields.filter(k=>!present(x[k])).join('; '),r.date,x.source])]);
document.addEventListener('click',async e=>{const b=e.target.closest('[data-history-issue]');if(!b)return;show('history');setHistoryCatalog(historyCatalog);if(historyCatalog.some(x=>x.id===b.dataset.historyIssue)){$('historyIssue').value=b.dataset.historyIssue;await loadIssueHistory()}});

const screenKeys=['Rev','Pat','Cash','Debt','Pe','Qib','Retail'];
const screenFields=['Status','Coverage','DebtMax','QibMin','RetailMin'];
function screenPrefs(){
 const p={};for(const k of screenKeys)p[k]=$('screen'+k).checked;
 for(const k of screenFields)p[k]=$('screen'+k).value;
 return p;
}
const savedScreen=read('ipo-screen-v1',{});
if(savedScreen&&typeof savedScreen==='object'){
 for(const k of screenKeys)if(typeof savedScreen[k]==='boolean')$('screen'+k).checked=savedScreen[k];
 for(const k of screenFields)if(typeof savedScreen[k]==='string')$('screen'+k).value=savedScreen[k];
}
let screenResearchMeta=null,screenResearchError=false;
function screenChecks(o,p){
 const {x,r,pe}=o;
 const max=Number(p.DebtMax),qib=Number(p.QibMin),retail=Number(p.RetailMin);
 const fn=(enabled,actual)=>enabled?actual:null;
 return [
 ['Revenue increase',fn(p.Rev,known(r.rev26)&&known(r.rev25)&&r.rev26>r.rev25)],
 ['Positive PAT increase',fn(p.Pat,known(r.pat26)&&known(r.pat25)&&r.pat26>0&&r.pat26>r.pat25)],
 ['Operating cash > 0',fn(p.Cash,known(r.cfo)&&r.cfo>0)],
 ['Debt/equity maximum',fn(p.Debt,p.DebtMax!==''&&Number.isFinite(max)&&max>=0&&known(r.de)&&r.de>=0&&r.de<=max)],
 ['Historical P/E vs peer',fn(p.Pe,known(pe)&&pe>0&&known(r.peer)&&r.peer>0&&pe<=r.peer)],
 ['QIB subscription',fn(p.Qib,p.QibMin!==''&&Number.isFinite(qib)&&qib>=0&&known(x.qib)&&x.qib>=qib)],
 ['Retail subscription',fn(p.Retail,p.RetailMin!==''&&Number.isFinite(retail)&&retail>=0&&known(x.retail)&&x.retail>=retail)]
 ];
}
function screenRows(){
 const p=screenPrefs();
 const all=(isDemo?[]:snapshot).filter(x=>x.open&&x.close&&status(x)!=='Closed'&&(p.Status==='all'||status(x)===p.Status)).map(examine).sort((a,b)=>a.x.name.localeCompare(b.x.name));
 const covered=all.filter(o=>o.r.date);
 return {p,all,covered,rows:all.filter(o=>(p.Coverage==='all'||!!o.r.date)&&screenChecks(o,p).every(([,v])=>v!==false))};
}
function growth(a,b){
 if(!known(a)||!known(b)||b<=0)return 'Not comparable';
 const p=(a/b-1)*100;return (p>0?'+':'')+p.toFixed(1)+'%';
}
function renderScreener(){
 const {p,all,covered,rows}=screenRows(),active=screenKeys.filter(k=>p[k]).length;
 for(const [flag,num] of [['Debt','DebtMax'],['Qib','QibMin'],['Retail','RetailMin']])$('screen'+num).disabled=!p[flag];
 $('screenUpdate').textContent=screenResearchError?'Research refresh failed':screenResearchMeta?.checkedAt?'Research checked '+stamp(screenResearchMeta.checkedAt):'Awaiting research data';
 $('screenSummary').innerHTML='<strong>'+rows.length+' '+(active?'matching':'displayed')+' IPO'+(rows.length===1?'':'s')+'</strong><span>'+covered.length+' of '+all.length+' issues have a sourced financial record · '+active+' active filter'+(active===1?'':'s')+'</span>';
 $('screenResults').innerHTML=rows.length?rows.map(({x,r,pe})=>{
 const metrics=[['Revenue growth',growth(r.rev26,r.rev25)],['PAT growth',growth(r.pat26,r.pat25)],['FY26 revenue',number(r.rev26,' Cr')],['FY26 PAT',number(r.pat26,' Cr')],['Operating cash',number(r.cfo,' Cr')],['Debt / equity',number(r.de,'×')],['Offer P/E',number(pe,'×')],['Peer P/E',number(r.peer,'×')],['QIB subscription',count(x.qib)],['Retail subscription',count(x.retail)]];
 return '<div class="screen-card"><div class="featured-title"><div><h3>'+esc(x.name)+'</h3><small>'+esc(priceBand(x))+' · Closes '+dt(x.close,true)+'</small></div>'+chip(status(x))+'</div><div class="screen-figures">'+metrics.map(([label,val])=>'<div><small>'+esc(label)+'</small><b>'+esc(val)+'</b></div>').join('')+'</div><div class="screen-source"><small>Financial data '+(r.date?dt(r.date,true):'not verified')+' · Subscription source '+dt(x.asof,true)+'</small>'+(r.basis?'<small>'+esc(r.basis)+'</small>':'')+'</div><div class="screen-links">'+sourceLink(x)+' '+(r.sources||[]).map((u,i)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">Financial source '+(i+1)+'</a>').join(' ')+'<button class="mini" data-star="'+esc(x.id)+'">'+(watch.includes(x.id)?'Remove watchlist':'Add to watchlist')+'</button><button class="mini" data-research="'+esc(x.id)+'">My research notes</button></div></div>';
 }).join(''):'<div class="empty">'+(isDemo?'The screener uses official-source mode only.':active?'No issue matches all selected filters with available data. Clear filters or wait for new verified information.':'No sourced financial records match this view yet. Change data availability to see all issues.')+'</div>';
 $('screenCSV').disabled=!rows.length;
}
for(const k of [...screenKeys,...screenFields])$('screen'+k).onchange=()=>{write('ipo-screen-v1',screenPrefs());renderScreener()};
$('screenFive').onclick=()=>{for(const k of ['Rev','Pat','Cash','Debt','Pe'])$('screen'+k).checked=true;$('screenDebtMax').value='1';$('screenQib').checked=false;$('screenRetail').checked=false;write('ipo-screen-v1',screenPrefs());renderScreener()};
$('screenReset').onclick=()=>{for(const k of screenKeys)$('screen'+k).checked=false;$('screenStatus').value='all';$('screenCoverage').value='available';$('screenDebtMax').value='1';$('screenQibMin').value='1';$('screenRetailMin').value='1';write('ipo-screen-v1',screenPrefs());renderScreener()};
$('screenCSV').onclick=()=>csvFile('ipo-screener-results.csv',[['Company','Offer status','Open','Close','Price band','FY26 revenue (Cr)','FY25 revenue (Cr)','FY26 PAT (Cr)','FY25 PAT (Cr)','Operating cash (Cr)','Debt/equity','Historical offer P/E','Peer P/E','QIB','Retail','Financial source date','Subscription source date','Source','Financial sources'],...screenRows().rows.map(({x,r,pe})=>[x.name,status(x),x.open,x.close,priceBand(x),r.rev26,r.rev25,r.pat26,r.pat25,r.cfo,r.de,pe,r.peer,x.qib,x.retail,r.date,x.asof,x.source,(r.sources||[]).join('; ')])]);

$('screenJump').onclick=()=>{show('overview');$('ipoScreener').scrollIntoView({behavior:'smooth',block:'start'})};
const defaultFinancialConditions={Rev:true,Pat:true,Cash:true,Debt:true,Pe:true,DebtMax:'1',Qib:false,Retail:false};
function automaticCandidates(items,research){
 return items.filter(x=>x.open&&x.close&&status(x)!=='Closed').map(x=>{
  const r=research.find(y=>typeof y.key==='string'&&y.key&&x.name.toLowerCase().includes(y.key))||{};
  const pe=known(r.eps)&&r.eps>0&&known(x.high)&&x.high>0?x.high/r.eps:null;
  return {x,r,pe};
 }).filter(o=>o.r.date&&Array.isArray(o.r.sources)&&o.r.sources.length&&screenChecks(o,defaultFinancialConditions).every(([,v])=>v!==false)).sort((a,b)=>a.x.name.localeCompare(b.x.name));
}
function renderAutomaticMatches(){
 const matches=isDemo?[]:automaticCandidates(snapshot,researchData),active=isDemo?[]:snapshot.filter(x=>x.open&&x.close&&status(x)!=='Closed');
 const dataAge=snapshotMeta?.checkedAt?(Date.now()-Date.parse(snapshotMeta.checkedAt))/3600000:null;
 $('autoMatchFresh').textContent=isDemo?'Official-source mode only':syncError||screenResearchError?'Data refresh unavailable':dataAge!==null&&dataAge>12?'Snapshot older than 12 hours':snapshotMeta?.checkedAt?'Checked '+stamp(snapshotMeta.checkedAt):'Awaiting data';
 $('autoMatchSummary').innerHTML='<strong>'+matches.length+' IPO'+(matches.length===1?'':'s')+' meet all five conditions</strong><span>Among '+active.length+' open and dated upcoming issues · Updated automatically</span>';
 $('autoMatchCards').innerHTML=matches.length?matches.map(({x,r,pe})=>{
 const facts=[
  ['Revenue increase',number(r.rev26,' Cr')+' vs '+number(r.rev25,' Cr')+' in FY25 · '+growth(r.rev26,r.rev25)],
  ['Profit increase',number(r.pat26,' Cr')+' vs '+number(r.pat25,' Cr')+' in FY25 · '+growth(r.pat26,r.pat25)],
  ['Positive operating cash',number(r.cfo,' Cr')+' in FY26'],
  ['Debt / equity',number(r.de,'×')+' vs threshold 1×'],
  ['Relative historical valuation',number(pe,'×')+' offer P/E vs '+number(r.peer,'×')+' peer benchmark']
 ];
 return '<article class="automatch-card"><div class="featured-title"><div><h3>'+esc(x.name)+'</h3><small>'+esc(priceBand(x))+' · Closes '+dt(x.close,true)+'</small></div>'+chip(status(x))+'</div><div class="automatch-tag">5 of 5 conditions met</div><h4>Why it appears in this list</h4><div class="automatch-facts">'+facts.map(([name,value])=>'<div><span class="fact-check">✓</span><span><b>'+esc(name)+'</b><small>'+esc(value)+'</small></span></div>').join('')+'</div><div class="automatch-context"><b>Check before deciding</b><p>Historical offer P/E is '+number(pe,'×')+'; a lower relative multiple does not mean the offer is cheap. Total subscription: '+count(x.total)+' (source date '+dt(x.asof,true)+'). Review the offer document risk factors and use of proceeds.</p><small>'+esc(r.basis||'Financial basis not supplied')+' · Financial verification '+dt(r.date,true)+'</small></div><div class="screen-links">'+sourceLink(x)+' '+r.sources.map((u,i)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">Financial source '+(i+1)+'</a>').join(' ')+'<button class="mini" data-star="'+esc(x.id)+'">'+(watch.includes(x.id)?'Remove watchlist':'Add to watchlist')+'</button></div></article>';
 }).join(''):'<div class="empty">'+(isDemo?'Switch to official-source mode for verified financial comparisons.':!snapshotMeta||!screenResearchMeta?'Awaiting sourced snapshot and financial records.':'No currently open or dated upcoming IPO meets every condition using the available sourced figures. The list will refresh when new data is verified.')+'</div>';
}

function rowFinancialEvidence(x){
 const official=!isDemo&&snapshot.some(y=>y.id===x.id);
 const r=official?researchData.find(y=>typeof y.key==='string'&&y.key&&x.name.toLowerCase().includes(y.key))||{}:{};
 const sourced=!!r.date&&Array.isArray(r.sources)&&r.sources.length>0;
 const pe=sourced&&known(r.eps)&&r.eps>0&&known(x.high)&&x.high>0?x.high/r.eps:null;
 const check=(v,text)=>({v:sourced?v:null,text});
 const checks=[
  {...check(known(r.rev26)&&known(r.rev25)?r.rev26>r.rev25:null,number(r.rev26,' Cr')+' vs '+number(r.rev25,' Cr')),label:'Revenue growth'},
  {...check(known(r.pat26)&&known(r.pat25)?r.pat26>0&&r.pat26>r.pat25:null,number(r.pat26,' Cr')+' vs '+number(r.pat25,' Cr')),label:'Positive PAT growth'},
  {...check(known(r.cfo)?r.cfo>0:null,number(r.cfo,' Cr')),label:'Operating cash'},
  {...check(known(r.de)?r.de>=0&&r.de<=1:null,number(r.de,'×')+' vs maximum 1×'),label:'Debt / equity'},
  {...check(known(pe)&&known(r.peer)&&r.peer>0?pe<=r.peer:null,number(pe,'×')+' vs '+number(r.peer,'×')+' peer'),label:'Historical offer P/E'}
 ];
 const pass=checks.filter(c=>c.v===true).length,failed=checks.filter(c=>c.v===false),missing=checks.filter(c=>c.v===null);
 let state='Data pending',color='yellow',reason='No complete sourced financial record yet.';
 if(!official){state='Not verified';color='gray';reason='Manual or example data is not part of the verified financial screen.'}
 else if(status(x)==='Closed'){state='Offer closed';color='gray';reason='This issue is no longer accepting bids.'}
 else if(!x.open||!x.close){state='Data pending';reason='Issue dates are not fully verified.'}
 else if(pass===5){state='5/5 criteria met';color='green';reason='All five disclosed financial conditions met.'}
 else if(failed.length){state='Criteria gap';color='red';reason=failed.map(c=>c.label).join(', ')+' condition'+(failed.length===1?'':'s')+' not met.'+(missing.length?' '+missing.length+' also unverified.':'')}
 else if(sourced){reason=missing.map(c=>c.label).join(', ')+' not verified.'}
 return {state,color,reason,checks,pass,failed,missing,r,sourced};
}
function rowAnalysisCell(x){
 const a=rowFinancialEvidence(x);
 return '<div class="row-analysis"><span class="chip '+a.color+'">'+esc(a.state)+'</span><small class="row-reason">'+esc(a.reason)+'</small><details><summary>See financial checks</summary><div class="row-checks">'+a.checks.map(c=>'<div><span class="'+(c.v===true?'row-yes':c.v===false?'row-no':'row-gap')+'">'+(c.v===true?'Met':c.v===false?'Not met':'Unknown')+'</span><strong>'+esc(c.label)+'</strong><small>'+esc(a.sourced?c.text:'Not verified')+'</small></div>').join('')+'</div>'+(a.sourced?'<small class="row-source-date">Financial record '+dt(a.r.date,true)+(a.r.basis?' · '+esc(a.r.basis):'')+'</small><div class="row-source-links">'+a.r.sources.map((u,i)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">Source '+(i+1)+'</a>').join(' ')+'</div>':'')+'<small class="row-source-date">Statistical criteria, not an investment recommendation.</small></details></div>';
}
function personalDecisionControl(x){
 const saved=getReview(x.id).decision;
 return '<select class="row-decision" data-personal-decision="'+esc(x.id)+'" aria-label="My personal decision for '+esc(x.name)+'">'+['Research pending','Apply','Avoid','Wait'].map(v=>'<option value="'+v+'" '+(saved===v?'selected':'')+'>'+(v==='Research pending'?'Not decided':v)+'</option>').join('')+'</select>';
}
document.addEventListener('change',e=>{
 const el=e.target.closest('[data-personal-decision]');if(!el)return;const id=el.dataset.personalDecision;
 if(!list().some(x=>x.id===id)||!['Research pending','Apply','Avoid','Wait'].includes(el.value))return;
 const review=getReview(id);reviews[id]={checks:review.checks,notes:review.notes,decision:el.value};persist();
 if($('researchSelect').value===id)$('decision').value=el.value;
 $('decisionFeedback').textContent='Your personal decision was saved on this device.';
});

const positive=v=>known(v)&&v>0;
function listingQuote(x){
 const l=x?.listing||{};
 const traded=l.dateStatus==='actual'&&l.listingDate&&l.listingDate<=today()&&l.priceSource&&['NSE','BSE'].includes(l.exchange);
 const confirmedIssue=positive(l.issuePrice)&&l.issueSource;
 const opening=traded&&positive(l.openPrice)?l.openPrice:null,closing=traded&&positive(l.closePrice)?l.closePrice:null;
 const quote=closing??opening;
 return {l,issue:confirmedIssue?l.issuePrice:null,opening,closing,quote,kind:closing!==null?'Listing-day close':opening!==null?'Listing opening price':null,ready:!!confirmedIssue&&quote!==null};
}
function listingReturn(price,issue){return positive(price)&&positive(issue)?(price-issue)/issue*100:null}
function plText(v,unit='money'){return known(v)?(v>0?'+':'')+(unit==='pct'?v.toFixed(2)+'%':rupee(v)):'—'}
function plClass(v){return v>0?'good':v<0?'bad':''}
function listingRows(){
 const closed=isDemo?[]:snapshot.filter(x=>status(x)==='Closed'||x.listing?.dateStatus==='actual').map(x=>({x,...listingQuote(x)}));
 const f=$('listingFilter').value;
 return {all:closed,rows:closed.filter(o=>f==='all'||(f==='available'?o.ready:!o.ready)).sort((a,b)=>(b.l.listingDate||b.x.close||'').localeCompare(a.l.listingDate||a.x.close||'')||a.x.name.localeCompare(b.x.name))};
}
function renderListing(){
 const {all,rows}=listingRows(),ready=all.filter(x=>x.ready);
 $('listingMetrics').innerHTML=[['Verified listing results',ready.length,'Actual opening or closing observation'],['Awaiting result',all.length-ready.length,'No verified prices yet'],['Positive gross results',ready.filter(o=>o.quote>o.issue).length,'At recorded listing price']].map(([a,b,c])=>'<div class="metric"><span class="label">'+a+'</span><strong>'+b+'</strong><small>'+c+'</small></div>').join('');
 $('listingRows').innerHTML=rows.length?'<table class="compare-table listing-table"><thead><tr><th>Company</th><th>Allotment / listing</th><th>Final issue price</th><th>Listing open</th><th>Listing-day close</th><th>Open return</th><th>Close return</th><th>Gross P/L per lot</th><th>Source</th></tr></thead><tbody>'+rows.map(({x,l,issue,opening,closing,quote,kind,ready})=>{
 const openRet=listingReturn(opening,issue),closeRet=listingReturn(closing,issue),pl=ready&&positive(x.lot)?(quote-issue)*x.lot:null;
 return '<tr><td>'+esc(x.name)+'<small class="cell-meta">'+(ready?'Verified listing record':'Awaiting verified listing data')+'</small></td><td>Allotment '+dt(l.allotmentDate,true)+'<small class="cell-meta">Listing '+dt(l.listingDate,true)+(l.dateStatus==='tentative'?' · Tentative':'')+'</small></td><td>'+rupee(issue)+'</td><td>'+rupee(opening)+'</td><td>'+rupee(closing)+'</td><td class="'+plClass(openRet)+'">'+plText(openRet,'pct')+'</td><td class="'+plClass(closeRet)+'">'+plText(closeRet,'pct')+'</td><td class="'+plClass(pl)+'">'+plText(pl)+(kind?'<small class="cell-meta">'+esc(kind)+'</small>':'')+'</td><td>'+esc(l.exchange||'')+' '+[['Schedule',l.scheduleSource],['Issue price',l.issueSource],['Market price',l.priceSource]].filter(([,url])=>url).map(([name,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+name+'</a>').join(' ')+'<small class="cell-meta">'+dt(l.asof,true)+'</small></td></tr>';
 }).join('')+'</tbody></table>':'<p class="empty">'+(isDemo?'Available only in official-source mode.':'No records in this view yet.')+'</p>';
 $('listingTeaser').innerHTML='<div><small>LISTING PERFORMANCE</small><h2>'+ready.length+' verified listing result'+(ready.length===1?'':'s')+'</h2><p>Compare actual issue and first-day market prices. '+(all.length-ready.length)+' closed issues awaiting verified results.</p></div><button class="primary" data-view="listingPerformance">View listing profit / loss</button>';
 $('listingExport').disabled=!rows.length;
}
$('listingFilter').onchange=renderListing;
$('listingExport').onclick=()=>csvFile('ipo-listing-performance.csv',[['Company','Allotment date','Listing date','Date status','Exchange','Final issue price','Listing open','Listing day close','Open return %','Close return %','Gross per lot','P/L basis','Source as of','Schedule source','Issue source','Price source'],...listingRows().rows.map(({x,l,issue,opening,closing,quote,kind,ready})=>[x.name,l.allotmentDate,l.listingDate,l.dateStatus,l.exchange,issue,opening,closing,listingReturn(opening,issue),listingReturn(closing,issue),ready&&positive(x.lot)?(quote-issue)*x.lot:null,kind,l.asof,l.scheduleSource,l.issueSource,l.priceSource])]);
function journalPL(x){
 if(x.state!=='Allotted'||!positive(x.shares))return {amount:null,basis:'No allotted shares'};
 const official=!isDemo?snapshot.find(y=>y.id===x.ipoId):null,q=listingQuote(official);
 const manual=positive(x.issuePrice)&&positive(x.listingPrice);
 if(manual)return {amount:(x.listingPrice-x.issuePrice)*x.shares,basis:'Manually entered prices'};
 if(q.ready)return {amount:(q.quote-q.issue)*x.shares,basis:q.kind+' · '+q.l.exchange};
 return {amount:null,basis:'Awaiting verified prices or enter actual prices'};
}

render();calc();refreshResearch();setInterval(()=>{if(!document.hidden)refreshResearch()},120000);

async function refreshSnapshot(){
 const btn=$('refreshNow'); if(btn.disabled)return;btn.disabled=true;btn.textContent='Checking…';
 try{const r=await readIPO('/api/snapshot',{cache:'no-store'});if(!r.ok)throw Error('Could not load data');const j=await r.json();
 if(j.checkedAt&&Array.isArray(j.rows)){snapshot=j.rows;snapshotMeta=j;syncError=false;}else{syncError=false;}
 }catch{syncError=true;}finally{btn.disabled=false;btn.textContent='Refresh data';}
 const report=$('syncDetail'),fresh=$('freshness');
 if(syncError){fresh.textContent='Update unavailable · showing saved data';report.textContent='Could not reach the saved data service. Values may be stale; verify with official sources.'}
 else if(snapshotMeta){const age=(Date.now()-Date.parse(snapshotMeta.checkedAt))/3600000;fresh.textContent=(age>12?'Stale · ':'')+'Saved snapshot · not real-time';report.textContent=(snapshotMeta.note||'Verified records from official public sources.')+' Last checked: '+new Date(snapshotMeta.checkedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+'. Individual values may be older. Check the linked sources.'}
 else{fresh.textContent='Awaiting source data';report.textContent='Waiting for the published data service; please check again later.'}
 if(view==='research'){const notes=$('notes').value,decision=$('decision').value,checks=qa('[data-check]:checked').map(x=>x.dataset.check),id=$('researchSelect').value;render();if($('researchSelect').value===id){$('notes').value=notes;$('decision').value=decision;qa('[data-check]').forEach(x=>x.checked=checks.includes(x.dataset.check))}}else render();
}
$('refreshNow').onclick=refreshSnapshot;refreshSnapshot();setInterval(()=>{if(!document.hidden)refreshSnapshot()},120000);
