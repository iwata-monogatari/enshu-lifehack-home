const $=id=>document.getElementById(id);
const form=$('carCompare'),list=$('properties'),out=$('outcome'),submit=$('runCar');
let seq=0,worker,current;
const choices=new Map();
function invalidate(){
 seq++;choices.clear();current=null;out.replaceChildren();submit.disabled=false;
}
function add(){
 const row=document.createElement('label');
 row.textContent='物件'+(list.children.length+1);
 const input=document.createElement('input');
 input.maxLength=90;input.required=!list.children.length;
 input.placeholder=list.children.length?'袋井市新屋1丁目1-1':'磐田市国府台3-1';
 row.append(input);list.append(row);$('more').hidden=list.children.length>=4;
 invalidate();
}
function reset(){list.replaceChildren();add();add()}
function line(parent,tag,text){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
}
function schoolRows(row,group,pending,n){
 if(!group)return;
 const grid=line(row,'div','');grid.className='walkGrid';
 for(const col of [1,2]){
  const side=line(grid,'div','');
  const matches=group.schools.filter(s=>s.col===col);
  line(side,'b',(col===1?'小学校':'中学校')+'の候補');
  if(!matches.length)line(side,'span','判定できません');
  for(const s of matches){
   const entry=line(side,'div','');
   line(entry,'span',s.name);
   const pace=Number($(col===1?'primaryPace':'middlePace').value);
   line(entry,'em',s.meters?'徒歩 約'+Math.ceil(s.meters/pace)+'分 ／ '+s.meters.toLocaleString('ja-JP')+' m':pending?'徒歩経路を計算中…':'徒歩距離を算出できません');
   if(s.approx)line(entry,'small','町・丁目の代表点からの概算');
   if(s.reference)line(entry,'small',s.reference);
  }
 }
 if(group.note)line(row,'small',group.note);
 if(group.options&&!pending){
  const details=line(row,'details','');
  line(details,'summary','指定校を確認済みの方はこちら');
  const selects=group.options.map((options,j)=>{
   const label=line(details,'label',j?'中学校':'小学校');
   const select=line(label,'select','');
   select.add(new Option('自動判定',''));
   for(const name of options)select.add(new Option(name,name));
   select.value=choices.get(n)?.[j]||'';
   return select;
  });
  const apply=line(details,'button','この物件の学校を変更');
  apply.type='button';
  apply.onclick=()=>{choices.set(n,selects.map(s=>s.value));form.requestSubmit(submit)};
 }
 for(const [j,url] of (group.sources||[]).entries()){
  const link=line(row,'a',group.sources.length===1?'通学区域の原表 ↗':(j?'中学区':'小学区')+'の原表 ↗');
  link.href=url;link.rel='noreferrer';link.target='_blank';
 }
}

function show(){
 const {results,label,inputs,work}=current;
 const [h,m]=$('leave').value.split(':').map(Number);
 out.replaceChildren();
 line(out,'h3',work?'勤務先　'+work:'物件ごとの通学時間');
 line(out,'p',label+(current.car?' ／ 車の所要時間が短い順':''));
 if(current.schoolError)line(out,"p",current.schoolError);
 const rows=results.map((x,i)=>({...x,...inputs[i]})).sort((a,b)=>(a.seconds??Infinity)-(b.seconds??Infinity));
 for(const r of rows){
  const row=line(out,'div','');
  line(row,'b','物件'+r.n+'　'+r.address);
  if(r.error)line(row,'p',r.error);
  else if(r.seconds){
   const min=Math.ceil(r.seconds/60),arrival=h*60+m+min,gap=min-Math.ceil(rows[0].seconds/60);
   const time=Number.isFinite(arrival)?'　'+(arrival>=1440?'翌日 ':'')+Math.floor(arrival/60)%24+':'+String(arrival%60).padStart(2,'0')+'着':'';
   line(row,'strong','車で約'+min+'分　'+(r.meters/1000).toFixed(1)+' km'+time);
   if(gap)line(row,'span','最短より約'+gap+'分長い');
   line(row,'small',r.label+' ／ 道路までの直線距離（計算外） 物件 '+r.offset+'m・勤務先 '+r.goalOffset+'m');
  }
  schoolRows(row,r.group,current.pending,r.n);
  if(!work)continue;
  const a=line(row,'a','車の経路を確認 ↗');
  a.href='https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',origin:r.address,destination:work,travelmode:'driving'});
  a.target='_blank';a.rel='noreferrer';
 }
 line(out,'small','道路 © OpenStreetMap contributors ／ 住所 デジタル庁　一般道の概算・渋滞の考慮なし');
}
form.oninput=e=>{if(out.contains(e.target))return;if(['leave','primaryPace','middlePace'].includes(e.target.id)){if(current)show()}else invalidate()};
form.onreset=reset;
$('more').onclick=()=>{add();list.lastChild.lastChild.focus()};
form.onsubmit=e=>{
 e.preventDefault();
 const work=$('workplace').value.trim(),inputs=[...list.querySelectorAll('input')].map((x,i)=>({address:x.value.trim(),n:i+1})).filter(x=>x.address);
 if(!inputs.length){out.textContent='物件の住所を入力してください。';return}
 if(new Set(inputs.map(x=>x.address)).size<inputs.length){out.textContent='重複する物件住所があります。';return}
 const id=++seq;
 submit.disabled=true;out.textContent='住所を照合し、道路に沿って所要時間を計算しています…';
 const fail=()=>{worker?.terminate();worker=null;submit.disabled=false;out.textContent='計算できませんでした。ページを再読み込みしてください。'};
 try{
  worker??=new Worker('/school/worker.mjs',{type:'module'});
  worker.onerror=fail;
  worker.onmessage=({data})=>{
   if(data.id!==seq)return;
   submit.disabled=!!data.pending;
   if(data.error){out.textContent=data.error;return}
   current={...data,inputs,work};show();
  };
  worker.postMessage({id,work,origins:inputs.map(x=>x.address),overrides:inputs.map(x=>choices.get(x.n)),approx:$('coarse').checked});
 }catch{fail()}
};
reset();
