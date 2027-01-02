import {locate,network} from './engine.mjs';
async function read(key){
 const response=await fetch('/school/local/'+key+'.bin');
 if(!response.ok)throw Error();
 const data=new Response(response.body.pipeThrough(new DecompressionStream('gzip')));
 return key==='roads'?data.arrayBuffer():data.json();
}
let names,route,campus;
self.onmessage=async ({data:{id,work,origins,approx}})=>{
 try{
  names??=await read('names');
  const files=new Map();
  campus??=await fetch('/school/local/campus.json').then(r=>r.json());
  const find=raw=>Object.hasOwn(campus,raw)?{xy:campus[raw],label:'学校・園の位置（2021年座標）'}:locate(raw,names,k=>{
   if(!files.has(k))files.set(k,read(k));
   return files.get(k);
  },approx);
  const dest=await find(work);
  if(dest.error)return postMessage({id,error:'勤務先　'+dest.error});
  const points=await Promise.all(origins.map(find));
  if(!points.some(p=>p.xy))return postMessage({id,label:dest.label,results:points});
  route??=network(await read('roads'));
  postMessage({id,label:dest.label,results:route(dest.xy,points)});
 }catch{postMessage({id,error:'データを読み込めませんでした。最新のブラウザでページを再読み込みしてください。'})}
};
