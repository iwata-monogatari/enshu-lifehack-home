import {towns,ids} from '/score.js';
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const selected=(params.get('cities')||'').split(',');
const names=['浜松','磐田','掛川','袋井','鷲津','浜岡営業所','菊川','遠州森','天竜川'];
const station=i=>names[i]+(i===5?'':'駅');
const link=(url,text)=>`<a target="_blank" rel="noopener" href="${url}">${text}</a>`;
$('towns').innerHTML=towns.map((t,i)=>`<label><input type="checkbox" value="${i}" ${selected.includes(ids[i])?'checked':''}>${t}</label>`).join('');
const checks=[...$('towns').querySelectorAll('input')];
function active(i){return !checks.some(x=>x.checked)||checks[i].checked}
const q=$('zoneQuery');
q.value=params.get('q')||'';
if(q.value.endsWith('園'))$('mode').selectedIndex=1;
function norm(t){
 return t.normalize('NFKC').replace(/[\s※]/g,'').replace(/ヶ/g,'ケ').replace(/([一二三四五六七八九])丁目/g,(_,n)=>(' 一二三四五六七八九'.indexOf(n))+'丁目');
}
let data;
function show(){
 if(!data)return;
 const directory=$('mode').selectedIndex;
 let count=0;
 $('results').innerHTML=towns.map((t,i)=>{
  if(!active(i))return '';
  const needle=norm(q.value).replace(t+'牧之原市学校組合立','').replace(t+'立','').replace(t,'');
  const match=s=>norm(s).includes(needle);
  const src=data.sources[i].map((url,j)=>link(url,i===1?(j?'中学区':'小学区'):'通学区域の原表')).join(' ／ ');
  const local=data.schools.filter(x=>x[0]===i);
  const address=name=>local.find(x=>x[2].endsWith('立'+name))?.[3]||'';
  const item=([a,b,c,n])=>`<li><b>${[b,c].filter(Boolean).join(' ／ ')}</b><div>${a}</div>${n?'<p>別途取扱・番地　'+n+'</p>':''}<small>${[b,c].filter(Boolean).map(x=>x+'　'+address(x)).join('<br>')}</small></li>`;
  const zs=data.zones[i];
  const direct=zs.filter(r=>r.some(match));
  // A junior high district may be defined by several elementary districts.
  const related=needle?zs.filter(r=>!r[1]&&!direct.includes(r)&&direct.some(x=>x[1]&&r[0].includes(x[1]))):[];
  const rows=directory?local.filter(x=>match(x[2])||match(x[3])).map(([,k,n,a])=>`<li><b>${n}</b>　${k}<div>${a}　${link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(a+' '+n),'地図')}</div></li>`):direct.map(item);
  count+=rows.length;
  return `<article><h3>${t} <small>${rows.length}件　${src}</small></h3>
   ${rows.length?'<ul>'+rows.slice(0,needle?4:1).join('')+'</ul>':'<p>該当なし</p>'}
   ${rows.length>(needle?4:1)?'<details><summary>残り'+(rows.length-(needle?4:1))+'件を表示</summary><ul>'+rows.slice(needle?4:1).join('')+'</ul></details>':''}
   ${!directory&&related.length?'<h4>該当小学校に関連する中学区（区域の一部を含む）</h4><ul>'+related.map(item).join('')+'</ul>':''}</article>`;
 }).join('');
 $('total').textContent=count?count+'件に一致。'+(directory?'所在地での検索です。':'町名の部分一致です。該当する条件を原表でもご確認ください。'):'該当なし。番地を省くか、町名だけでお試しください。';
}
// One row per example service. Times are minutes after midnight, in station order.
const minutes=n=>Math.floor(n/100)*60+n%100;
const clock=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
const services=[];
function add(stops,rows){
 for(const times of rows)services.push(new Map(stops.map((s,i)=>[s,minutes(times[i])])));
}
add([6,2,3,1,8],[[701,708,716,724,731],[714,721,729,738,745],[729,736,744,752,800],[740,747,755,804,811],[750,756,805,813,821],[809,815,823,831,838],[828,835,843,851,858]]);
add([4,0,8,1,3,2],[[635,701,705,712,719,728],[659,725,729,736,743,752]]);
add([0,8,1,3,2],[[711,715,722,730,740],[746,751,757,805,813],[757,801,808,816,824],[810,815,821,828,836],[823,827,834,842,850]]);
add([0,8,1,3],[[835,840,847,854]]);
add([0,8],[[849,854]]);
// The Atami service terminates at Hamamatsu. Its actual scheduled arrival is published separately.
add([6,2,3,1,8,0],[[740,747,755,804,811,816],[644,651,659,706,713,720]]);
const legs={5:[6,[[605,646],[619,702],[632,718],[650,736],[710,756],[730,815],[756,845]]],7:[2,[[555,619],[621,645],[640,706],[701,730],[720,749],[744,809],[804,833]]]};
function routes(){
 const dest=[8,1,3,2,0][$('dest').selectedIndex],limit=+$('limit').value;
 $('routes').innerHTML=towns.map((t,i)=>{
  if(!active(i))return '';
  const [via,first]=legs[i]||[i,[]];
  let trips=[];
  if(i===dest)return `<div class="trip"><b>${t}</b><span>${station(i)}が目的駅</span><strong>0分</strong></div>`;
  if(via===dest)trips=first.map(([a,b])=>[minutes(a),minutes(b),'天浜線']);
  else for(const line of services){
   if(line.has(6)&&line.has(0)&&dest!==0)continue;
   const end=line.get(dest),start=line.get(via);
   if(!(start<end))continue;
   if(!first.length)trips.push([start,end,'東海道線']);
   for(const [a,b] of first)if(minutes(b)+10<=start)trips.push([minutes(a),end,(i===5?'静鉄バス':'天浜線')+' → '+station(via)+(i===5?'前':'')+' '+clock(minutes(b))+'着 ／ JR '+clock(start)+'発']);
  }
  const best=trips.filter(x=>x[1]<=limit).sort((a,b)=>b[0]-a[0]||a[1]-b[1])[0];
  if(!best)return `<div class="trip"><b>${t}</b><span>${station(i)}からの掲載例なし</span></div>`;
  const [a,b,n]=best;
  return `<div class="trip"><b>${t}</b><span>${station(i)} ${clock(a)}発 → ${station(dest)} ${clock(b)}${via===dest||(dest===0&&b===496)?'着':'発'}<small>${n}</small></span><strong>${b-a}分</strong></div>`;
 }).join('');
}
$('sources').innerHTML=['Hamamatsu','Iwata','Kakegawa','Fukuroi','Washizu','','Kikugawa','','Tenryugawa'].map((s,i)=>s?(i===4?['u']:i===6?['d']:['u','d']).map(v=>link('https://railway.jr-central.co.jp/time-schedule/srch/_pdf/data/202603/tokaido_'+s+'_B_wh_'+v+'.pdf',station(i)+(v==='u'?' 上り':' 下り'))).join('　'):'').join('　')+'　'+link('https://timetables.jreast.co.jp/2701/train/010/011321.html','浜松 8:16着の停車駅')+'　'+link('https://www.tenhama.co.jp/wp-content/uploads/937378b40dcf9b17e60de8f9274a577c-2.pdf','天浜線')+'　'+link('https://www.justline.co.jp/wp-content/uploads/2026/11/12c5c91409987d148e7c3e0f7d3760a8-2.pdf','菊川浜岡線');
$('cars').innerHTML=towns.map((t,i)=>`<div class="car"><b>${t}</b><input aria-label="${t}の出発地" value="静岡県${station(i)}"><a target="_blank" rel="noopener noreferrer">経路 ↗</a><label><input aria-label="${t}の所要分" type="number" min="1" max="360" placeholder="分"> 分</label><output>未入力</output></div>`).join('');
function drive(){
 [...$('roadList').children].forEach((row,i)=>row.hidden=!active(i));
 const [h,m]=$('arrival').value.split(':').map(Number);
 [...$('cars').children].forEach((row,i)=>{
  row.hidden=!active(i);
  const [from,time]=row.querySelectorAll('input'),a=row.querySelector('a');
  if($('office').value.trim()&&from.value.trim())a.href='https://www.google.com/maps/dir/?api=1&travelmode=driving&origin='+encodeURIComponent(from.value)+'&destination='+encodeURIComponent($('office').value);
  else a.removeAttribute('href');
  const n=h*60+m-time.valueAsNumber;
  row.querySelector('output').textContent=!time.value?'未入力':!time.validity.valid?'1〜360分':!Number.isFinite(n)?'時刻を指定':(n<0?'前日 ':'')+clock((1440+n)%1440)+' 発';
 });
}
function refresh(){show();routes();drive()}
$('towns').onchange=refresh;
$('all').onclick=()=>{checks.forEach(x=>x.checked=false);refresh()};
q.oninput=$('mode').onchange=show;
$('dest').onchange=$('limit').onchange=routes;
$('drive').oninput=drive;
refresh();
fetch('/school/areas.json').then(r=>r.json()).then(x=>{data=x;show()}).catch(()=>{$('total').textContent='学校情報を読み込めませんでした。ページを再読み込みしてください。'});
fetch('/school/roads.json').then(r=>r.json()).then(roads=>{
 $('roadList').innerHTML=roads.map((list,i)=>`<div class="road"><label>${towns[i]}　${list.length}区間<select aria-label="${towns[i]}の道路区間"><option value="">道路区間を選択</option>${list.map(([name,a,b,km],j)=>`<option value="${j}">${name}　${a} → ${b}（${km}km）</option>`).join('')}</select></label><output></output></div>`).join('');
 [...$('roadList').children].forEach((row,i)=>{
  const select=row.querySelector('select');
  select.onchange=()=>{
   const out=row.querySelector('output');
   if(!select.value){out.textContent='';return}
   const [road,a,b,km,up,down,id]=roads[i][select.value];
   const show=v=>(km*60/v).toFixed(1)+'分（'+v+'km/h）';
   out.textContent=`${road}　${a} → ${b}　${km}km ／ 上り 約${show(up)} ／ 下り 約${show(down)}　区間番号 ${id}`;
  };
 });
 drive();
}).catch(()=>{$('roadList').textContent='道路区間データを読み込めませんでした。'});
