const $=id=>document.getElementById(id);
const form=$('carCompare'),list=$('properties'),out=$('outcome'),submit=$('runCar');
let seq=0,worker,current;
function invalidate(){
 seq++;current=null;out.replaceChildren();submit.disabled=false;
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
function show(){
 const {results,label,inputs,work}=current;
 const [h,m]=$('leave').value.split(':').map(Number);
 out.replaceChildren();
 line(out,'h3','勤務先　'+work);
 line(out,'p',label+' ／ 所要時間の短い順');
 const rows=results.map((x,i)=>({...x,...inputs[i]})).sort((a,b)=>(a.seconds??Infinity)-(b.seconds??Infinity));
 for(const r of rows){
  const row=line(out,'div','');
  line(row,'b','物件'+r.n+'　'+r.address);
  if(r.error)line(row,'p',r.error);
  else{
   const min=Math.ceil(r.seconds/60),arrival=h*60+m+min,gap=min-Math.ceil(rows[0].seconds/60);
   const time=Number.isFinite(arrival)?'　'+(arrival>=1440?'翌日 ':'')+Math.floor(arrival/60)%24+':'+String(arrival%60).padStart(2,'0')+'着':'';
   line(row,'strong','約'+min+'分　'+(r.meters/1000).toFixed(1)+' km'+time);
   if(gap)line(row,'span','最短より約'+gap+'分長い');
   line(row,'small',r.label+' ／ 道路までの直線距離（計算外） 物件 '+r.offset+'m・勤務先 '+r.goalOffset+'m');
  }
  const a=line(row,'a','経路を確認 ↗');
  a.href='https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',origin:r.address,destination:work,travelmode:'driving'});
  a.target='_blank';a.rel='noreferrer';
 }
 line(out,'small','道路 © OpenStreetMap contributors ／ 住所 デジタル庁　一般道の概算・渋滞の考慮なし');
}
form.oninput=e=>{if(e.target===$('leave')){if(current)show()}else invalidate()};
form.onreset=reset;
$('more').onclick=()=>{add();list.lastChild.lastChild.focus()};
form.onsubmit=e=>{
 e.preventDefault();
 const work=$('workplace').value.trim(),inputs=[...list.querySelectorAll('input')].map((x,i)=>({address:x.value.trim(),n:i+1})).filter(x=>x.address);
 if(!work||!inputs.length){out.textContent='物件と勤務先の住所を入力してください。';return}
 if(new Set(inputs.map(x=>x.address)).size<inputs.length){out.textContent='重複する物件住所があります。';return}
 const id=++seq;
 submit.disabled=true;out.textContent='住所を照合し、道路に沿って所要時間を計算しています…';
 const fail=()=>{worker?.terminate();worker=null;submit.disabled=false;out.textContent='計算できませんでした。ページを再読み込みしてください。'};
 try{
  worker??=new Worker('/school/worker.mjs',{type:'module'});
  worker.onerror=fail;
  worker.onmessage=({data})=>{
   if(data.id!==seq)return;
   submit.disabled=false;
   if(data.error){out.textContent=data.error;return}
   current={...data,inputs,work};show();
  };
  worker.postMessage({id,work,origins:inputs.map(x=>x.address),approx:$('coarse').checked});
 }catch{fail()}
};
reset();
