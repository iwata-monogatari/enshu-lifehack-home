import {normalize} from './engine.mjs';
const towns=['浜松市','磐田市','掛川市','袋井市','湖西市','御前崎市','菊川市','森町'];
function inside([x,y],ring){
 let hit=false;
 for(let a=0,b=ring.length-1;a<ring.length;b=a++){
  const [u,v]=ring[a],[q,w]=ring[b];
  if((v>y)!==(w>y)&&x<(q-u)*(y-v)/(w-v)+u)hit=!hit;
 }
 return hit;
}
function unique(values){return [...new Set(values.filter(Boolean))]}
function townPart(text,names,i){
 const body=text.slice(towns[i].length).replace(/^(中央区|浜名区|天竜区)/,'');
 let area='';
 for(const [,,city,town] of names){
  if(!city.startsWith(towns[i]))continue;
  const p=normalize(town).replace(/旧(磐田市|豊田町|福田町)$/,'');
  if(p.length>area.length&&body.startsWith(p)&&/^-?[\d-]*$/.test(body.slice(p.length))&&
    (!/\d$/.test(p)||!/\d/.test(body.charAt(p.length))))area=p;
 }
 return {area,key:body.slice(area.length).replace(/^-/,'')};
}
function matches(i,area,key,zones){
 if(!area)return [];
 const base=area.replace(/\d+$/,'');
 const find=name=>zones.filter(([a])=>{
  const s=normalize(a.replace(/\s+/g,i===4?'、':'')).replace(/御前崎市/g,'').replace(/-(?![0-9])/g,'');
  if(i===0)return s.split('(')[0]===name;
  return s.split(/、|及び|および|・|。|\(|\)|ただし|のうち/).some(w=>{
   const part=w.replace(/^大字/,'');
   return part===name||['の','を','地区','に限る'].some(x=>part.startsWith(name+x))||

    (i===2&&part.startsWith(name)&&/^\d+区/.test(part.slice(name.length)));
  });
 });
 let rows=find(area);
 if(!rows.length&&base!==area)rows=find(base);
 const exact=(e,j)=>[[area,e,j,'']];
 if(i===0&&area==='葵西1'&&/^\d+-\d+$/.test(key))
  return /^13-(3|5|19|20)$/.test(key)?exact('瑞穂小学校','開成中学校'):exact('葵西小学校','北星中学校');
 if(i===2&&area==='菊浜'&&key)
  return exact(['708-3','724','725','756-3','756-15'].includes(key)?'大坂小学校':'千浜小学校','大浜中学校');
 if(i===5&&area==='白羽'&&key)
  return exact(['6305-9','6054','6178-4'].includes(key)?'御前崎小学校':'白羽小学校','御前崎中学校');
 if(i===6&&area==='高橋'&&key)return exact(parseInt(key)<738?'小笠東小学校':'小笠南小学校','岳洋中学校');
 if(i===0)rows=rows.filter(r=>!r[1].includes('分校'));
 if(i===4&&area.startsWith('新居町'))rows=zones.filter(r=>r[1]==='新居小学校');
 if(i===5&&area==='御前崎')return exact('御前崎小学校','御前崎中学校');
 return rows;
}
export function assignment(raw,point,names,data,bounds){
 const text=normalize(raw),i=towns.findIndex(t=>text.startsWith(t));
 if(i<0)return {note:'学区の照合には遠州8市町の市町名から始まる住所を入力してください。',schools:[]};
 const {area,key}=townPart(text,names,i),z=data.zones[i];
 const rows=matches(i,area,key,z);
 const map=point.xy&&!point.approx?unique((bounds[1][i]||[]).filter(([,rings])=>
  inside(point.xy,rings[0])&&!rings.slice(1).some(r=>inside(point.xy,r))).map(([n])=>n)):[];
 const schools=[];
 for(const col of [1,2]){
  const suffix=col===1?'小学校':'中学校';
  let choices=unique(rows.map(r=>r[col]));
  if(col===2&&!choices.length){
   const primaries=schools.map(s=>s.name);
   choices=unique(z.filter(r=>!r[1]&&primaries.some(n=>r[0].includes(n))).map(r=>r[2]));
  }
  const mapped=map.filter(n=>n.endsWith(suffix));
  const fallback=!choices.length;
  if(fallback)choices=mapped;
  choices.sort((a,b)=>Number(mapped.includes(b))-Number(mapped.includes(a)));
  for(const name of choices){
   const xy=bounds[0][i+name];
   if(xy)schools.push({name,xy,col,reference:fallback?'2021年の学区図から推定':choices.length>1&&mapped.includes(name)?'2021年の学区図と一致':''});
  }
 }
 const note=(!schools.length?'町名では学校を絞れません。自治会名などを原表でご確認ください。':
  [1,2].some(c=>schools.filter(x=>x.col===c).length>1)?'複数の候補があります。番地・自治会の条件を原表でご確認ください。':
  rows.some(([a,,,n])=>n||/一部|※|除く|自治会/.test(a))?'番地・自治会による例外を原表でご確認ください。':'');
 const options=[1,2].map(col=>unique(z.map(r=>r[col])).filter(n=>!n.includes('分校')));
 return {schools,note,sources:data.sources[i],options,i};
}
export function walking(groups,points,route){
 groups.forEach(({schools},index)=>{
  const p=points[index];
  if(!schools.length||!p.xy)return;
  const trips=route(p.xy,schools);
  schools.forEach((school,j)=>{
   const trip=trips[j];
   if(!trip.error&&trip.offset<=220&&trip.goalOffset<=220){
    school.meters=Math.round(trip.meters+trip.offset+trip.goalOffset);
    school.approx=!!p.approx;
   }
  });
 });
}
