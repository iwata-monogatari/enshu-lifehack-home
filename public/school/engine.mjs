// Nodes in hundred-thousandths of a degree relative to (137E,34N).
const halls={"浜松市役所": [72611, 71078], "浜松市中央区元城町103-2": [72611, 71078], "磐田市役所": [85151, 71788], "磐田市国府台3-1": [85151, 71788], "掛川市役所": [99869, 76902], "掛川市長谷1-1-1": [99869, 76902], "袋井市役所": [92448, 75016], "袋井市新屋1-1-1": [92448, 75016], "湖西市役所": [53088, 71887], "湖西市吉美3268": [53088, 71887], "御前崎市役所": [112813, 63798], "御前崎市池新田5585": [112813, 63798], "菊川市役所": [108457, 75774], "菊川市堀之内61": [108457, 75774], "森町役場": [92709, 83560], "森町森2101-1": [92709, 83560]};
const stations={浜松駅:[73502,70402],磐田駅:[85227,71022],袋井駅:[92600,74143],掛川駅:[101456,76941],菊川駅:[108567,76177],鷲津駅:[54619,71677],天竜川駅:[77940,71706],遠州森駅:[92427,83111]};
export const normalize=s=>s.normalize('NFKC').replace(/\s/g,'').replace(/^(静岡県|愛知県)/,'').replace(/^周智郡/,'')
 .replace(/[ヶヵ]/g,'ケ').replace(/([一二三四五六七八九十])丁目/g,(_,x)=>' 一二三四五六七八九十'.indexOf(x)+'丁目')
 .replace(/丁目|番地の?|番|号|[−‐ー–―－]/g,'-').replace(/(\d)の(?=\d)/g,'$1-').replace(/-+$/,'');
export async function locate(raw,names,load,approx){
 const text=normalize(raw);
 if(Object.hasOwn(halls,text))return {xy:halls[text],label:'市役所・町役場の位置'};
 if(Object.hasOwn(stations,text))return {xy:stations[text],label:'駅の代表点'};
 if(/^3[45]\.\d+,13[78]\.\d+$/.test(text)){
  const [y,x]=text.split(',').map(Number);
  return {xy:[Math.round(x*1e5)-13700000,Math.round(y*1e5)-3400000],label:'緯度・経度'};
 }
 const hits=[];
 for(const [code,id,city,town,pos] of names){
  const full=city+town;
  for(const alias of new Set([full,full.replace(/^浜松市(中央|天竜|浜名)区/,'浜松市')])){
   const prefix=normalize(alias);
   if(!text.startsWith(prefix))continue;
   const tail=text.slice(prefix.length);
   if(/\d丁目$/.test(town)&&tail&&!tail.startsWith('-'))continue;
   const key=tail.replace(/^-/,'');
   if(key&&!/^\d+(-\d+){0,2}$/.test(key))continue;
   hits.push({code,id,full,pos,key,len:prefix.length});
  }
 }
 hits.sort((a,b)=>b.len-a.len);
 const h=hits[0];
 if(!h)return {error:'町名が見つかりません。市町名・区名から入力するか緯度,経度を指定してください。'};
 if(hits.some(v=>v.len===h.len&&v.full!==h.full))return {error:'同名の町があります。区名を含めてください。'};
 if(h.key){
  const entries=await load(h.code);
  const xy=entries[h.id]?.[h.key];
  if(xy)return {xy,label:'番地の代表点'};
 }
 if(approx&&h.pos)return {xy:h.pos,label:h.full+'の代表点（概算）',approx:true};
 return {error:h.full+'まで確認できました。番地・緯度経度を指定するか、代表点での概算を選んでください。'};
}
const distance=(x,y)=>Math.hypot(x*.915,y*1.11);
export function network(bin,walking=false){
 const a=new Uint32Array(bin),n=a[0],start=1+n*2;
 const size=2*(a.length-start)/3;
 const heads=new Int32Array(n).fill(-1),next=new Int32Array(size),to=new Uint32Array(size),speed=new Uint8Array(size),access=new Uint8Array(n);
 let count=0;
 function edge(u,v,s){
  // Reverse adjacency: all origins share one destination.
  next[count]=heads[v];to[count]=u;speed[count]=s&127;heads[v]=count++;
  if(s<256)access[u]=access[v]=1;
 }
 for(let i=start;i<a.length;i+=3){
  const u=a[i],v=a[i+1],s=a[i+2];
  if(walking&&(s&128))edge(v,u,s);else edge(u,v,s);if(!(s&128))edge(v,u,s);
 }
 const snap=([x,y])=>{
  let node=-1,best=350**2;
  for(let i=0;i<n;i++){
   if(!access[i])continue;
   const dx=(x-a[2*i+1])*.915,dy=(y-a[2*i+2])*1.11,d=dx*dx+dy*dy;
   if(d<best){best=d;node=i}
  }
  return {node,offset:Math.round(Math.sqrt(best))};
 };
 return (work,points)=>{
  const goal=snap(work),origins=points.map(p=>p.xy?snap(p.xy):null);
  if(goal.node<0)return points.map(()=>({error:'勤務先付近の道路が見つかりません。'}));
  const remaining=new Set(origins.filter(v=>v&&v.node>=0).map(v=>v.node));
  const times=new Float64Array(n).fill(Infinity),meters=new Float64Array(n);
  times[goal.node]=0;
  const heap=[[0,goal.node]];
  while(heap.length&&remaining.size){
   const [time,v]=heap[0],last=heap.pop();
   if(heap.length){
    let j=0;
    while(j*2+1<heap.length){
     let c=j*2+1;
     if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;
     if(last[0]<=heap[c][0])break;
     heap[j]=heap[c];j=c;
    }
    heap[j]=last;
   }
   if(walking&&time>14400)break;
   if(time>times[v])continue;
   remaining.delete(v);
   for(let k=heads[v];k!==-1;k=next[k]){
    const u=to[k],m=distance(a[2*u+1]-a[2*v+1],a[2*u+2]-a[2*v+2]);
    const t=time+3.6*m/speed[k];
    if(t>=times[u])continue;
    times[u]=t;meters[u]=meters[v]+m;
    let j=heap.length;
    while(j>0&&heap[(j-1)>>1][0]>t){heap[j]=heap[(j-1)>>1];j=(j-1)>>1}
    heap[j]=[t,u];
   }
  }
  return origins.map((o,i)=>{
   if(!o)return points[i];
   if(o.node<0||!Number.isFinite(times[o.node]))return {error:'通行できる道路を接続できません。位置を確認してください。'};
   if(walking&&remaining.has(o.node))return {error:"距離不明"};
   if(!walking&&meters[o.node]<50)return {error:'出発地と勤務先の道路上の位置が近すぎて比較できません。'};
   return {seconds:times[o.node],meters:meters[o.node],offset:o.offset,goalOffset:goal.offset,label:points[i].label};
  });
 };
}
