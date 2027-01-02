import {towns,ids} from '../score.js';
const fmt=n=>n.toLocaleString('ja-JP',{maximumFractionDigits:1});
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pick=(id,txt)=>'<button type="button" data-tool="'+id+'">'+txt+'</button>';
const contact='https://www.fujigaoka-service.co.jp/contact/';
const estate='https://www.fujigaoka-service.co.jp/';
const codes=[['22138','22139','22140'],['22211'],['22213'],['22216'],['22221'],['22223'],['22224'],['22461']];
const stationNames=['浜松','磐田','掛川'];
export function interpret(text){
 const work=stationNames.map((name,i)=>new RegExp(name+'(?:市|駅)?(?:まで|へ|に|で)?(?:の)?(?:勤務|通勤|出勤|職場)').test(text)?i:-1).filter(i=>i>=0);
 const family=/子育て|子ども|こども|子供|保育/.test(text);
 const wave=/津波/.test(text);
 const commute=work.length||/通勤|勤務/.test(text);
 const near=/買い物|スーパー/.test(text);
 const focus=[...work.map(i=>550+i),...(commute?[126,128,129]:[]),...(family?[155,139,149,136]:[]),...(wave?[73,74,378]:[]),...(near?['40067884-581']:[])].map(String);
 return {work,family,wave,focus,complex:!!(work.length||[family,wave,!!commute,near].filter(Boolean).length>1)};
}
export function planner(root,lookup,params){
 const $=s=>root.querySelector(s);
 let data,map,layer,overlay,selected=null,stock,places,links,last='',property='';
 const box=$('#decision');
 const number=(k,title,v,max,step=1)=>`<label>${title}<input type="number" min="0" max="${max}" step="${step}" id="${k}" value="${v}"></label>`;
 box.innerHTML=`<div class="routebar">${pick('geo','地図で比較')+pick('cost','総額・月々')+pick('sale','販売物件')+pick('ask','相談メモ')}</div>
 <p><a id="schoolRoute" href="/school/">町名から通学区域を調べる・朝の通勤時間を比べる →</a></p><div id="reasons"></div>
 <div class="sheet" id="geo" hidden><h2>住宅地と学校、浸水想定</h2>
 <div class="layers"><label>重ねる情報 <select id="risk"><option value="">浸水想定を非表示</option><option value="flood">洪水（想定最大規模）</option><option value="tsunami">津波浸水想定</option></select></label>
 <label><input type="checkbox" id="school" checked> 学校・園</label><button id="fit" type="button">全体を見る</button></div>
 <p id="mapkey"></p><div id="atlas" aria-label="住宅地の調査地点と学校の地図"></div><div role="status" id="mapnotice"></div>
 <label for="areaFocus">町名・調査時点で地点を選択<select id="areaFocus"></select></label>
 <div id="pointinfo"></div><div id="picks"></div>
 <p class="caveat">浸水想定は区域の目安です。色がなくても安全とは限りません。未整備・未読込の範囲があります。避難先と経路は自治体の最新資料で確認してください。<a href="https://disaportal.gsi.go.jp/hazardmapportal/legend.pdf">浸水深の凡例（PDF）</a></p>
 <p class="caveat">国土数値情報の<a href="https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P29-2021.html">位置情報（2021年）</a>、地価公示・県地価調査（2026年）を加工。青い点は静岡県の令和8年度学校名簿と名称・住所を照合できた学校・園のみ。通学区域は町名でご確認ください。</p></div>
 <div class="sheet" id="cost" hidden><h2>土地と建物、いくらになる？</h2>
 <label>試算の基準 <select id="basecity"></select></label>
 <div class="calc">${number('build','建物（万円）',2200,100000)+number('prep','造成・外構（万円）',150,100000)+number('fees','諸費用（万円）',200,100000)+number('cash','自己資金（万円）',300,100000)+number('rate','年利（%）',1.5,30,.01)+number('years','期間（年）',35,50)+number('rent','今の家賃（円／月）',80000,5000000)}</div>
 <div id="payment" aria-live="polite"></div><div id="compareCost"></div>
 <p class="caveat">初期値は入力例。元利均等、全期間同一金利、ボーナス払いなし。維持費・固定資産税等は別です。借入可能額や実際の見積もりは金融機関や施工会社にご確認ください。入力内容は端末内で計算します。</p>
 ${pick('ask','試算を相談メモへ')}</div>
 <div class="sheet" id="sale" hidden><h2>候補の市町で物件を見る</h2>
 <div class="calc"><label>市町<select id="stockcity"></select></label><label>建売価格の上限（万円）<input id="saleprice" type="number" min="0" placeholder="上限なし"></label></div>
 <p>建売は土地・建物込みの掲載価格です。土地だけの予算とは別に指定してください。</p><div id="catalog"></div>
 <div id="outlets"></div>${pick('ask','希望地区と条件を相談する')}</div>
 <div class="sheet" id="ask" hidden><h2>大石さんへの相談メモ</h2>
 <p>候補と試算を編集して、必要な部分だけ相談フォームに貼り付けてください。ここから自動送信はしません。</p>
 <textarea aria-label="相談内容" rows="9"></textarea>
 <button id="copyMemo">メモをコピー</button> <span id="copied" role="status"></span>
 <a href="${contact}" target="_blank" rel="noopener">富士ヶ丘サービスの相談フォームを開く ↗</a></div>`;
 const button=id=>$('[data-tool="'+id+'"]');
 function choices(el,cities){
  const prev=el.value;
  el.innerHTML=cities.map(i=>'<option value="'+i+'">'+towns[i]+'</option>').join('');
  if(cities.includes(+prev))el.value=prev;
 }
 function estimate(){
  $('#compareCost').replaceChildren();
  const read=k=>Number($('#'+k).value);
  const el=$('#payment'),city=read('basecity');
  if([...box.querySelectorAll('#cost input')].some(n=>!n.value||!n.validity.valid)||!read('years')){el.textContent='金額・金利は0以上、返済期間は1〜50年で入力してください。';return;}
  const land=selected?selected.history[0]*data.size/3025:data.cityPrice(city);
  const total=land+read('build')+read('prep')+read('fees'),loan=Math.max(0,total-read('cash'));
  const r=read('rate')/1200,n=read('years')*12;
  const pay=loan=>Math.round(loan*10000*(r?r/(1-(1+r)**-n):1/n));
  const monthly=pay(loan);
  const matrix=data.cities.map(i=>[towns[i]+'平均',data.cityPrice(i)]);
  if(selected)matrix.unshift(['選択地点',land]);
  if(matrix.length>1)$('#compareCost').innerHTML=`<h3>建物と諸費用をそろえた場合</h3><table><thead><tr><th>場所</th><th>土地</th><th>総額</th><th>月々</th></tr></thead><tbody>${matrix.map(([place,v])=>{
   const t=total-land+v;
   return `<tr><th>${place}</th><td>${fmt(Math.round(v))}万円</td><td>${fmt(Math.round(t))}万円</td><td>${fmt(pay(Math.max(0,t-read('cash'))))}円</td></tr>`;
  }).join('')}</tbody></table>`;
  const diff=monthly-read('rent');
  el.innerHTML=`<p>${esc(selected?.addr||towns[city]+'平均')}　${data.size}坪の土地 約${fmt(land)}万円</p><strong>総額 約${fmt(total)}万円</strong>　借入 約${fmt(loan)}万円<br><strong>月々 約${fmt(monthly)}円</strong>　家賃との差 ${diff>0?'＋':''}${fmt(diff)}円`;
 }
 $('#basecity').onchange=()=>{selected=null;estimate()};
 const resetPoint=document.createElement('button');resetPoint.textContent='市町平均に戻す';
 $('#basecity').parentElement.after(resetPoint);resetPoint.onclick=()=>{selected=null;estimate()};
 $('#cost').oninput=estimate;
 function memo(){
  estimate();
  const list=data.cities.map(i=>towns[i]).join('・');
  const details=[list+'で住まいを探しています。',data.query,property,'希望面積 '+data.size+'坪'+(data.max!==null?'、土地予算 '+data.max+'万円以内':''),$('#conditions').innerText.replaceAll('×',''),selected?.addr||'',compared.size?'比較中の地点 '+[...compared.values()].map(p=>p.addr+'（'+p.month+'月）').join('・'):'', '試算例（建物 '+$('#build').value+'万円、造成・外構 '+$('#prep').value+'万円、諸費用 '+$('#fees').value+'万円）',$('#payment').innerText,'この条件に近い物件と、現地で確かめたい点を教えてください。'];
  $('#ask textarea').value=details.filter(Boolean).join('\n');$('#copied').textContent='';
 }
 $('#copyMemo').onclick=async()=>{
  try{await navigator.clipboard.writeText($('#ask textarea').value);$('#copied').textContent='コピーしました'}
  catch{$('#ask textarea').select();$('#copied').textContent='選択した文をコピーしてください'}
 };
 async function catalogue(){
  const target=$('#catalog'),i=Number($('#stockcity').value);
  const limit=$('#saleprice').value?Number($('#saleprice').value)*10000:Infinity;
  target.textContent='販売情報を確認中…';
  if(!links)links=await fetch('/search/outlets.json').then(r=>r.json()).catch(()=>({}));
  if(+$('#stockcity').value!==i)return;
  $('#outlets').innerHTML='<h3>土地・中古住宅を探す</h3>'+codes[i].map((c,j)=>Object.entries(links[c]||{}).map(([name,url])=>`<a href="${esc(url)}">${i===0?['中央区','浜名区','天竜区'][j]:towns[i]}の${name} ↗</a>`).join(' ')).join(' ')+`<p><a href="${estate}area1/">全エリアの売買情報 ↗</a>　掲載終了時や希望地区の掲載がない場合は、下の相談メモをご利用ください。</p>`;
  try{
   if(!stock||Date.now()-stock.time>=300000||stock.today!==new Date(Date.now()+9*3600000).toISOString().slice(0,10)){
    const response=await fetch('/api/enshu-homes',{cache:'no-store'});
    if(!response.ok)throw Error();
    stock={...await response.json(),time:Date.now()};
   }
   if(i!==+$('#stockcity').value||limit!==($('#saleprice').value?Number($('#saleprice').value)*10000:Infinity))return;
   const items=stock.areas[ids[i]].filter(p=>p.price<=limit&&p.until>=stock.today&&/^u-[0-9a-f]{24}$/.test(p.id)).sort((a,b)=>a.price-b.price);
   target.innerHTML='<p>'+stock.today+' 取得　建売の掲載例（市町ごとに最大6件から抽出）</p>'+(items.length?items.map(p=>`<div class="propertyRow"><a class="unit" href="https://tateuri.atawi.link/property/${p.id}/?utm_source=enshu_lifehack&utm_medium=referral&utm_campaign=search"><img referrerpolicy="no-referrer" loading="lazy" src="https://tateuri.atawi.link${esc(p.photo)}" alt=""><span>${esc(p.address)} ${esc(p.unit)}号棟<br><b>${fmt(p.price/10000)}万円</b>　${esc(p.plan)}<br>販売確認 ${esc(p.confirmed)}　期限 ${esc(p.until)}</span></a><button data-home="${p.id}">この物件を相談メモへ</button></div>`).join(''):'掲載例に合う建売がありません。');
   target.querySelectorAll('img').forEach(img=>{img.onerror=()=>{img.hidden=true}});
  }catch{target.textContent='建売情報を取得できません。しばらくしてから再度お試しください。'}
 }
 setInterval(()=>{if(!$('#sale').hidden&&!document.hidden)catalogue()},300000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('#sale').hidden)catalogue()});
 $('#stockcity').onchange=catalogue;$('#saleprice').oninput=catalogue;

 const compared=new Map();
 function districts(){
  $('#picks').innerHTML=compared.size?`<h3>選んだ住宅地を比較</h3><p>上限3か所。地積と道路幅は調査地点の値です。</p><table><thead><tr><th>住所・調査月</th><th>${data.size}坪</th><th>地積</th><th>道幅</th></tr></thead><tbody>${[...compared.values()].map(p=>`<tr><td>${esc(p.addr)}（${p.month}月）<br><button data-remove="${p.index}">外す</button></td><td>${fmt(Math.round(p.history[0]*data.size/3025))}万円</td><td>${p.area}㎡</td><td>${p.width>0?p.width+'m':'不明'}</td></tr>`).join('')}</tbody></table>`:'';
 }
 $('#areaFocus').onchange=e=>draw(e.target.value?data.land.find(p=>p.index===Number(e.target.value)):null);
 function focus(p){
  $('#areaFocus').value=p.index;
  selected=p;
  $('#basecity').value=p.city;$('#stockcity').value=p.city;
  const [lat,lng]=places.coords[p.index];
  $('#pointinfo').innerHTML=`<strong>${esc(p.addr)}</strong>　2026年${p.month}月　${data.size}坪で約${fmt(Math.round(p.history[0]*data.size/3025))}万円<br><a href="/school/?cities=${ids[p.city]}">この市町の通学区域・朝の通勤</a> <button id="pinDistrict">この地点を比較に追加</button> ${pick('cost','この地点で試算')} ${pick('sale','この市町の物件')} <a href="https://disaportal.gsi.go.jp/maps/index.html?ll=${lat},${lng}&z=15&base=pale&layerset=${$('#risk').value==='tsunami'?'tsunami':'flood'}">重ねるハザードマップ ↗</a>`;
 }
 function switchLayer(){
  if(!map)return;
  if(overlay)overlay.remove();
  const risk=$('#risk').value;
  $('#mapnotice').textContent='';
  if(risk){
   const name=risk==='tsunami'?'04_tsunami_newlegend_data':'01_flood_l2_shinsuishin_data';
   overlay=L.tileLayer('https://disaportaldata.gsi.go.jp/raster/'+name+'/{z}/{x}/{y}.png',{opacity:.68,maxZoom:17,attribution:'<a href="https://disaportal.gsi.go.jp/hazardmap/copyright/opendata.html">ハザードマップポータルサイト</a>'});
   overlay.on('tileerror',()=>{$('#mapnotice').textContent='一部の範囲で浸水想定の画像を表示できません。公式地図もご確認ください。'});
   overlay.addTo(map);
  }
  if(selected)focus(selected);
 }
 async function draw(p){
  try{
   if(!places)places=await fetch('/search/places.json').then(r=>r.json());
   if(!map){
    map=L.map('atlas',{scrollWheelZoom:false,maxZoom:17,minZoom:8});
    L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',{maxZoom:17,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>'}).on('tileerror',()=>{$('#mapnotice').textContent='背景地図の一部を読み込めません。'}).addTo(map);
    layer=L.layerGroup().addTo(map);
   }
   map.invalidateSize();layer.clearLayers();
   const items=data.land;
   $('#areaFocus').innerHTML='<option value="">調査地点を選択</option>'+items.map(x=>`<option value="${x.index}">${esc(x.addr)}（${x.month}月）</option>`).join('');
   districts();
   const bounds=items.map(x=>places.coords[x.index]);
   if($('#school').checked)for(const [y,x,name,type,i] of places.schools){
    L.circleMarker([y,x],{radius:4,color:'white',weight:1,fillOpacity:.94,fillColor:'#155495'}).bindPopup(esc(name)+'<br><a href="/school/?cities='+ids[i]+'&q='+encodeURIComponent(name)+'">学校情報・通学区域</a>').addTo(layer);
   }
   $('#mapkey').innerHTML='住宅地 '+items.length+'件　<span style="color:#126744">●</span> 10万円未満　<span style="color:#c0550b">●</span> 10〜20万円未満　<span style="color:#723886">●</span> 20万円以上／坪。青い点は学校・園です。';
   for(const x of items){
    const v=x.history[0]/3025;
    const m=L.circleMarker(places.coords[x.index],{radius:8,color:'white',weight:2,fillOpacity:1,fillColor:v<10?'#126744':v<20?'#c0550b':'#723886'});
    m.bindPopup(esc(x.addr)+'<br>'+x.month+'月　'+v.toFixed(1)+'万円／坪').on('click',()=>focus(x)).addTo(layer);
   }
   if(p){map.setView(places.coords[p.index],15);focus(p)}
   else if(bounds.length){map.fitBounds(bounds,{padding:[25,25],maxZoom:14});selected=null;$('#pointinfo').textContent='地図の地点または町名から選ぶと、試算と比較ができます。'}
   else{map.setView([34.78,137.93],10);$('#pointinfo').textContent='この条件に該当する住宅地はありません。'}
   switchLayer();
  }catch(err){$('#mapnotice').textContent='地図を読み込めませんでした。住宅地タブから住所と価格をご確認ください。'}
 }
 $('#school').onchange=()=>draw(selected);$('#fit').onclick=()=>draw();$('#risk').onchange=switchLayer;
 function open(id,p,scroll=true){
  for(const el of box.querySelectorAll('.sheet')){
   el.hidden=el.id!==id;
   button(el.id).setAttribute('aria-expanded',!el.hidden);
  }
  if(id==='cost')estimate();
  if(id==='geo')draw(p);
  if(id==='sale')catalogue();
  if(id==='ask')memo();
  if(scroll)box.scrollIntoView({block:'start'});
 }
 onClick();
 function onClick(){
  root.addEventListener('click',e=>{
   const b=e.target.closest('button');
   if(!b)return;
   if(b.dataset.home){
    const link=b.previousElementSibling;
    property='気になる建売 '+link.innerText+' '+link.href;
    open('ask');property='';return;
   }
   if(b.id==='pinDistrict'&&selected){
    if(compared.size>=3&&!compared.has(selected.index)){b.textContent='1件外してから追加してください';return}
    compared.set(selected.index,selected);districts();
   }
   if(b.dataset.remove!==undefined){compared.delete(Number(b.dataset.remove));districts();if($('#pinDistrict'))$('#pinDistrict').textContent='この地点を比較に追加'}
   if(b.dataset.point!==undefined)open('geo',data.land.find(p=>p.index===+b.dataset.point));
   if(b.dataset.tool)open(b.getAttribute('aria-expanded')==='true'?'':b.dataset.tool);
  });
 }
 return ctx=>{
  data=ctx;
  const {cities,size,intent,query}=ctx;
  box.hidden=!cities.length||ctx.invalid;
  if(box.hidden){last='';return}
  const signature=JSON.stringify([cities,size,query,ctx.max,ctx.land.map(p=>p.index)]);
  if(signature!==last){
   selected=null;last=signature;compared.clear();
   choices($('#basecity'),cities);choices($('#stockcity'),cities);
   open('',null,false);
  }
  $('#schoolRoute').href='/school/?cities='+cities.map(i=>ids[i]).join(',');
  const explain=$('#reasons');
  const work=intent.work;
  const score=i=>Math.max(...work.map(k=>lookup.get(String(550+k)).v[i]));
  const sorted=[...cities].sort((a,b)=>work.length?score(a)-score(b):ctx.cityPrice(a)-ctx.cityPrice(b));
  explain.innerHTML=(!intent.complex?'':`<h3>条件に近い市町を見比べる</h3>
  <p>${work.length?'役所から'+work.map(k=>stationNames[k]+'駅').join('・')+'までの車の道のりで、最も遠い駅までの距離が短い順。実際の職場への所要時間とは異なります。':'市町平均の土地代が安い順。'}${intent.wave?'津波は市町だけで安全性を判定せず、地図で地点ごとに確認してください。':''}</p>
  ${sorted.map(i=>`<p><a href="/city/${ids[i]}/">${towns[i]}</a>　${size}坪 約${fmt(Math.round(ctx.cityPrice(i)))}万円　${work.map(k=>stationNames[k]+'駅 '+lookup.get(String(550+k)).v[i]+'km').join(' ／ ')} ${intent.family?'　小児科 '+lookup.get('155').v[i]+'か所（15歳未満1万人あたり）':''}</p>`).join('')}`);
  if(intent.wave)$('#risk').value='tsunami';else if(!query)$('#risk').value='';
  if(params.has('tool')&&['geo','cost','sale','ask'].includes(params.get('tool'))){
   open(params.get('tool'),null,false);params.delete('tool');
  }
 };
}
