import {locate,network} from './engine.mjs';
import {assignment,walking} from './district.mjs';
async function read(key){
 const response=await fetch('/school/local/'+key+'.bin');
 if(!response.ok)throw Error();
 const data=new Response(response.body.pipeThrough(new DecompressionStream('gzip')));
 return ['roads','walk'].includes(key)?data.arrayBuffer():data.json();
}
let names,route,campus,foot,bounds,data;
self.onmessage=async ({data:{id,work,origins,approx,overrides}})=>{
 try{
  names??=await read('names');
  const files=new Map();
  campus??=await fetch('/school/local/campus.json').then(r=>r.json());
  const find=raw=>Object.hasOwn(campus,raw)?{xy:campus[raw],label:'学校・園の位置（2021年座標）'}:locate(raw,names,k=>{
   if(!files.has(k))files.set(k,read(k));
   return files.get(k);
  },approx);
  const dest=work?await find(work):{};
  const points=await Promise.all(origins.map(find));
  files.clear();
  let results=points.map(p=>({error:p.error||''}));
  if(dest.xy&&points.some(p=>p.xy)){
   try{
    route??=network(await read('roads'));
    results=route(dest.xy,points);
   }catch{results=points.map(()=>({error:'車の経路を取得できません。'}))}
  }
  const label=dest.error||dest.label||'勤務先の住所を入れると、車の通勤時間も比較できます。';
  const reply={id,label,results,car:!!dest.xy};
  try{
   [data,bounds]=await Promise.all([data??fetch('/school/areas.json').then(r=>r.json()),bounds??read('districts')]);
   const groups=points.map((p,i)=>assignment(origins[i],p,names,data,bounds));
   results.forEach((r,i)=>{
    const group=groups[i];
    r.group=group;
    for(const col of [1,2]){
     const name=overrides?.[i]?.[col-1];
     if(!name||!group.options?.[col-1].includes(name))continue;
     group.schools=group.schools.filter(s=>s.col!==col);
     group.schools.push({name,col,xy:bounds[0][group.i+name],reference:'手動で選択'});
     group.note='選択した学校の徒歩時間を表示しています。';
    }
   });
   if(groups.some((g,i)=>points[i].xy&&g.schools.length)){
    postMessage({...reply,pending:true});
    foot??=network(await read('walk'),true);
    walking(groups,points,foot);
   }
  }catch{reply.schoolError='通学データを取得できませんでした。再読み込みしてお試しください。'}
  postMessage(reply);
 }catch{postMessage({id,error:'データを読み込めませんでした。最新のブラウザでページを再読み込みしてください。'})}
};
