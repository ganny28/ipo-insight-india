'use strict';
// Static Pages data only. Keep all journal and watchlist data on this device.
let currentRead;
async function getPublicData(){
 if(location.protocol==='file:')return window.IPO_DATA;
 if(!currentRead){
  currentRead=fetch('./data.js',{cache:'no-store',signal:AbortSignal.timeout(15000)}).then(async r=>{
   if(!r.ok)throw Error('No data');
   const text=(await r.text()).trim();
   if(!text.startsWith('window.IPO_DATA=')||!text.endsWith(';'))throw Error('Format');
   const d=JSON.parse(text.slice(16,-1));
   if(!d.snapshot?.rows?.length||!d.research?.rows||!Array.isArray(d.history))throw Error('Invalid data');
   window.IPO_DATA=d;return d;
  }).catch(e=>{
   if(!window.IPO_DATA)throw e;
   const d=structuredClone(window.IPO_DATA);
   d.snapshot.note='Connection unavailable. Showing the saved copy. Verify all dates.';
   return d;
  });
  setTimeout(()=>{currentRead=null},3000);
 }
 return currentRead;
}
async function readIPO(path){
 const d=await getPublicData(),u=new URL(path,'https://localhost/');
 if(u.pathname==='/api/history'){
  const issue=u.searchParams.get('issue');
  const points=d.history.filter(x=>x.id===issue).sort((a,b)=>a.observedAt.localeCompare(b.observedAt));
  const issues=[...new Map(d.history.map(x=>[x.id,{id:x.id,name:x.name}])).values()];
  return Response.json(issue?{issue,points,retentionDays:90}:{issues,retentionDays:90});
 }
 if(u.pathname==='/api/research')return Response.json(d.research);
 if(u.pathname==='/api/snapshot')return Response.json(d.snapshot);
 return new Response(null,{status:404});
}
