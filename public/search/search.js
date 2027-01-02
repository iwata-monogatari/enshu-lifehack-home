import {planner,interpret} from './planner.js';
import {towns,ids,fields,eight,path,value,pair} from '/score.js';
const root=document.querySelector('#finder');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s・、]/g,'');
const fmt=x=>x.toLocaleString('ja-JP');
const aliases=[
 ['小児科','しょうにか','子どもの病院'],['スーパー','食料品小売'],['保育園','保育所','保育施設'],['こども','子ども','子供','子育て','児童'],['一人暮らし','ひとり暮らし','単独世帯','単身'],['地震','震度','耐震'],['病院','医療','診療所'],['クルマ','自動車','車'],['地価','坪単価','土地代','土地価格'],['持家','持ち家'],['賃貸','借家'],['高齢者','シニア','65歳以上'],['通勤','従業地','就業者'],['移住','転入','転出'],['水道代','水道料金'],['補助金','補助','助成'],['防災','災害','ハザード'],['ドラッグストア','医薬品小売','薬局']
].map(a=>a.map(norm));
const dictionary=word=>aliases.find(group=>group.includes(word))||[word];
const cityTerms=towns.map((t,i)=>[t,t==='森町'?t:t.slice(0,-1),['はままつ','いわた','かけがわ','ふくろい','こさい','おまえざき','きくがわ','もりまち'][i],ids[i]]);
const link=(href,text)=>'<a href="'+esc(href)+'">'+esc(text)+'</a>';
const params=new URLSearchParams(location.search);
const $=s=>root.querySelector(s);
const on=(el,type,fn)=>el.addEventListener(type,fn);
const option=(v,t)=>'<option value="'+esc(v)+'">'+esc(t)+'</option>';
const price=(sqm,size)=>sqm*size/3025;
const positive=e=>e.value!==''&&e.validity.valid?Number(e.value):null;
function setup({main,rows,land,sources}){
 const basic=main.map(m=>({id:String(m.i),title:m.t,tag:fields[m.k],year:m.year,unit:m.u,v:m.v,raw:m.raw,source:m.src,href:path(m),orig:m,extra:m.tip+' '+m.note}));
 const order=['1','44','550','155','89','16','40067884-581','40067884-85A','32222185-22211'];
 const all=[...basic,...rows.map(([id,tag,title,unit,v])=>{
   const [source,href]=sources[id.split('-')[0]];
   return {id,title,tag,unit,v,source,href,year:id.startsWith('4')?'2021':'2020'};
 })];
 const packs=[
  ['土地と購入費',['1','11','16','534','549','46']],
  ['子どものいる家庭',['155','136','139','145','170','149','40067884-85A']],
  ['浜松への通勤',['550','127','32222185-22130','128','129','107']],
  ['地震への備え',['88','89','90','386','387','389']],
  ['買い物と医療',['40067884-581','40067884-831','155','44','47']]
 ];
 const lookup=new Map(all.map(m=>[m.id,m]));
 const tags=[...new Set(all.map(m=>m.tag))];
 for(const m of all){
   m.text=norm(m.title);
   m.idx=norm([m.tag,m.title,m.extra||'',m.year].join(' '));
 }
 const landRows=land.map(([city,month,addr,station,dist,area,width,description,history],index)=>({index,
   city,month,addr,station,dist,area,width,description,history,
   idx:norm(addr+' '+station+'駅 '+description+' 住宅地 地価 土地代 坪単価 '+(month===1?'地価公示':'地価調査'))
 }));
 let conditions=[],limit=12;
 let selected=eight.filter(i=>(params.get('cities')||'').split(',').includes(ids[i]));
 let pinned=[...new Set((params.get('keep')||'').split(',').filter(id=>lookup.has(id)))];
 let mode=params.get('view')==='land'?'land':params.get('view')==='keep'?'keep':'stats';
 let auto=!params.has('view');
 const numeric=m=>m&&!['65','140','274','276','325','363','378'].includes(m.id);
 for(const c of params.getAll('where')){
  const [id,op,n]=c.split(':');
  if(numeric(lookup.get(id))&&['min','max'].includes(op)&&n!==''&&Number.isFinite(+n))conditions.push({id,op,n:+n});
 }
 root.innerHTML=`<div class="finder-head">
 <form id="lookup" role="search"><input aria-label="項目・町名・駅名を検索" placeholder="例　磐田駅 50坪 900万円以内" type="search" id="term"><button>検索</button></form>
 <div class="prompts"><button data-term="子育て 通勤">子育てと通勤</button>${['小児科','スーパー','保育園','水道代','津波','磐田駅','浜松市への通勤'].map(t=>'<button data-term="'+t+'">'+t+'</button>').join('')}</div>
 <fieldset><legend>候補の市町 <small>複数選択可・未選択なら全市町</small></legend><div class="checks">${towns.map((t,i)=>`<label><input type="checkbox" value="${i}" ${selected.includes(i)?'checked':''}>${t}</label>`).join('')}</div></fieldset>
 <div class="controls"><label>土地の広さ（坪）<input type="number" min="20" max="200" id="size" value="50"><span id="sqm"></span></label>
 <label>土地予算の上限（万円）<input id="budget" type="number" min="0" step="any" placeholder="上限なし"></label>
 <label id="category">分野<select id="tag"><option value="">すべての分野</option>${tags.map(t=>option(t,t)).join('')}</select></label>
 <label id="distance">駅などからの道路距離<select id="dist"><option value="">指定なし</option>${[500,1000,1500,2000,3000,5000].map(n=>option(n,fmt(n)+'m以内')).join('')}</select></label></div>
 <div class="packs"><label>テーマ別に保存項目へ追加 <select id="pack"><option value="">テーマを選ぶ</option>${packs.map(([name],i)=>option(i,name)).join('')}</select></label></div>
 <div id="conditions"></div>
 <div class="actions"><button id="clear">条件をリセット</button><button id="share">この検索のURLをコピー</button><span id="notice" role="status"></span></div>
 <div id="shareFallback"></div></div>
 <div class="modes"><button data-mode="stats">市町比較</button><button data-mode="land">住宅地</button><button data-mode="keep">保存項目</button></div>
 <div class="order" hidden><label>住宅地の並び順 <select id="sort"><option value="cheap">安い順</option><option value="near">駅などに近い順</option><option value="new">7月の調査を先に</option></select></label></div><div class="summary" role="status"></div><div id="cities"></div><div id="decision"></div><div id="list"></div>
 <button id="more">さらに表示</button>
 <details class="methods"><summary>調査年・比較条件・出典</summary>
 <p>市町比較の土地予算判定は2026年7月の住宅地平均地価、住宅地の一覧は各調査地点の地価を使います。1坪＝400/121㎡。表示前の単価で判定し、金額は万円単位に丸めます。売出物件ではなく、建物・造成・諸費用を含まない参考額です。</p>
 <p>住宅地は2026年1月の地価公示と7月の都道府県地価調査の延べ件数です。同じ場所でも調査ごとに掲載。距離は最寄り駅などへの道路距離です。面積と道路幅は調査時点の現地条件です。</p>
 <p>追加した国勢調査（2020年）・経済センサス（2021年）は当時の行政区と産業分類による実数です。浜松市の区は再編前。事業所数は現在の営業店舗数や空き状況を表しません。人口規模が大きい市ほど件数が多くなる傾向があります。</p>
 <p>「該当なし」は件数0。対象外・未確認は数値条件の判定から除外。保存した項目はこのページのURLに含まれます。</p>
 <a href="/data/">出典と計算方法</a></details>`;
 const updatePlan=planner(root,lookup,params);
 const q=$('#term'),size=$('#size'),budget=$('#budget'),tag=$('#tag'),dist=$('#dist');
 q.value=params.get('q')||'';
 for(const el of [size,budget,tag,dist,$('#sort')])if(params.has(el.id)){
   el.value=params.get(el.id);
   if(!el.validity.valid||el.selectedIndex===-1)el.value=el.defaultValue||'';
 }
 function parseQuery(){
  let text=q.value.normalize('NFKC').replace(/(\d),(?=\d{3})/g,'$1').trim();
  text=text.replace(/(?:土地)?(?:面積|広さ)?(\d{2,3})坪(?!以上|以下|未満|当たり|あたり)/g,(v,n)=>{
   if(+n<20||+n>200)return v;
   size.value=+n;return ' ';
  }).replace(/(?:土地代|土地予算|予算)?(\d+(?:\.\d+)?)万(?:円)?(?!円|以上|未満|\/坪)(?:以下|以内|まで)?/g,(v,n)=>{
   budget.value=+n;return ' ';
  });
  for(const t of towns)if(text.startsWith(t)&&!text.startsWith(t+"勤務")&&!text.startsWith(t+'へ')&&!text.startsWith(t+'役所')&&!text.startsWith(t+'内'))text=t+' '+text.slice(t.length);
  text=text.replace(/土地は?[、。]/g,' ').replace(/[、。]/g,' ');
  q.value=text.trim().replace(/\s+/g,' ');
 }
 parseQuery();
 const update=(reset=true)=>{
  if(reset)limit=12;
  $('#notice').textContent='';$('#shareFallback').replaceChildren();
  const words=q.value.normalize('NFKC').trim().split(/[\s、,　]+/).filter(Boolean).map(norm);
  const implicit=eight.filter(i=>words.some(w=>cityTerms[i].includes(w))&&!q.value.includes(towns[i]+'勤務'));
  const terms=words.filter(w=>!implicit.some(i=>cityTerms[i].includes(w)));
  const intent=interpret(q.value.normalize('NFKC'));
  const focus=intent.complex?intent.focus:[];
  const keys=terms.map(dictionary);
  const locations=keys.filter(group=>landRows.some(p=>group.some(k=>p.idx.includes(k))));
  const pointKeys=intent.complex?locations.filter(group=>!group.some(x=>['浜松駅','磐田駅','掛川駅'].includes(x))):keys;

  const candidates=eight.filter(i=>(!selected.length||selected.includes(i))&&(!implicit.length||implicit.includes(i)));
  const sizeValue=positive(size);
  const max=positive(budget);
  const allowed=candidates.filter(i=>conditions.every(({id,n,op})=>{
   const v=lookup.get(id).v[i];return Number.isFinite(v)&&(op==='min'?v>=n:v<=n);
  }));
  const sort=$('#sort').value;
  const geographic=pointKeys.length===0||locations.length>0;
  const topicOnly=!geographic&&all.some(m=>keys.every(group=>group.some(k=>m.idx.includes(k))));
  const hits=landRows.filter(p=>allowed.includes(p.city)&&(topicOnly||pointKeys.every(group=>group.some(k=>p.idx.includes(k))))&&(!dist.value||p.dist<=+dist.value)&&(max===null||price(p.history[0],sizeValue)<=max))
   .sort((a,b)=>(sort==='near'?a.dist-b.dist:sort==='new'?b.month-a.month:0)||a.history[0]-b.history[0]||b.month-a.month);
  const stats=all.filter(m=>(!tag.value||m.tag===tag.value)&&(focus.length?focus.includes(m.id):keys.every(group=>group.some(k=>m.idx.includes(k))))).sort((a,b)=>{
   if(focus.length)return focus.indexOf(a.id)-focus.indexOf(b.id);
   const score=m=>terms.reduce((s,t)=>s+(m.text.includes(t)?10:dictionary(t).some(x=>m.text.includes(x))?5:0),0)+(order.includes(m.id)?(10-order.indexOf(m.id))/10:0);
   return score(b)-score(a);
  });
  if(auto) mode=!focus.length&&terms.length&&hits.length&&geographic&&(!stats.length||terms.some(t=>t.endsWith('駅')))?'land':'stats';
  const points=mode==='land';
  $('.order').hidden=!points;
    $('#category').hidden=points||mode==='keep';$('#distance').hidden=!points;
  tag.disabled=mode==='keep';
  $('#sqm').textContent=sizeValue?'約'+Math.round(sizeValue*400/121)+'㎡':'20〜200坪で入力';
  const cityPrice=i=>price(lookup.get('1').raw[i],sizeValue);
  const cities=points?allowed.filter(i=>hits.some(p=>p.city===i)):allowed.filter(i=>max===null||cityPrice(i)<=max);
  const shown=points?hits:mode==='keep'?pinned.map(id=>lookup.get(id)):stats;
  const invalid=!sizeValue||!budget.validity.valid||budget.validity.badInput;
  for(const btn of root.querySelectorAll('[data-mode]')){
   const m=btn.dataset.mode;
   btn.setAttribute('aria-pressed',m===mode);
   btn.textContent=({stats:'市町比較 '+fmt(stats.length),land:'住宅地 '+hits.length,keep:'保存 '+pinned.length})[m];
  }
  $('#conditions').innerHTML=conditions.map(({id,op,n},j)=>`<button data-delete="${j}">${esc(lookup.get(id).title)} ${fmt(n)}${esc(lookup.get(id).unit)}${op==='min'?'以上':'以下'} ×</button>`).join('');
  const state=new URLSearchParams();
  if(q.value.trim())state.set('q',q.value.trim());
  if(selected.length)state.set('cities',selected.map(i=>ids[i]).join(','));
  for(const el of [size,budget,tag,dist,$('#sort')])if(el.value)state.set(el.id,el.value);
  state.set('view',mode);
  if(pinned.length)state.set('keep',pinned.join(','));
  for(const c of conditions)state.append('where',[c.id,c.op,c.n].join(':'));
  history.replaceState(null,'','?'+state);
  $('.summary').textContent=invalid?'広さは20〜200坪の整数、予算は0以上の数値で入力してください。':(cities.length+'市町　'+(points?sizeValue+'坪の試算・売出物件ではありません'+(topicOnly||focus.length?'（分野名は地点の絞り込み対象外）':''):sizeValue+'坪の市町平均による試算')+(mode==='keep'?'　保存項目はキーワード・分野にかかわらず表示':''));
  $('#cities').innerHTML=invalid?'':points?cities.map(i=>towns[i]+' '+hits.filter(p=>p.city===i).length+'件').join('　'):cities.map(i=>link('/city/'+ids[i]+'/',towns[i]+' 約'+fmt(Math.round(cityPrice(i)))+'万円')).join('')+(cities.length===2?link(pair(...cities),'この2市町を詳しく比較'):'');
  updatePlan({cities,invalid,land:points?hits:hits.filter(p=>cities.includes(p.city)),cityPrice,size:sizeValue,max,intent,query:q.value});
  $('#more').hidden=invalid||!cities.length||shown.length<=limit;
  $('#more').textContent='次の'+Math.min(12,Math.max(0,shown.length-limit))+'件を表示';
  if(invalid){$('#list').replaceChildren();return;}
  if(!cities.length||!shown.length){
   $('#list').innerHTML='<p>'+(mode==='keep'&&!pinned.length?'比較項目の「保存」を押すと、ここでまとめて読めます。':!cities.length&&!points?'該当する市町がありません。市町選択や予算、数値条件を緩めてください。':'一致する結果がありません。キーワードを短くするか、条件を減らしてください。')+'</p>';return;
  }
  $('#list').innerHTML=shown.slice(0,limit).map(m=>points?pointRow(m,sizeValue):metricRow(m,cities,pinned.includes(m.id))).join('');
 };

 function metricRow(m,cities,saved){
  const unit=m.unit==='—'?'':m.unit;
  const display=i=>m.orig?value(m.orig,i):m.v[i]===0?'0（該当なし）':fmt(m.v[i])+unit;
  return `<article><div class="caption">${esc(m.tag)}　${esc(m.year)} <button data-pin="${m.id}" aria-pressed="${saved}">${saved?'保存済み':'保存'}</button></div>
  <h2>${m.orig?link(m.href,m.title):esc(m.title)}</h2>
  <dl>${cities.map(i=>`<div><dt>${towns[i]}</dt><dd>${esc(display(i))}</dd></div>`).join('')}</dl>
  ${m.id.startsWith('4006788')?'<small>2021年の業種別統計です。現在営業中の店舗や施設の数とは異なります。</small>':''}<div class="byline">${m.orig?link(m.href,'比較条件と出典'):link(m.href,m.source+'（Excel）')}
  ${numeric(m)?`<details><summary>この値で絞る</summary><form data-filter="${m.id}"><input type="number" step="any" required aria-label="条件の数値" placeholder="数値">${esc(unit)}<select aria-label="以上または以下">${option('max','以下')}${option('min','以上')}</select><button>条件に追加</button></form></details>`:''}</div></article>`;
 }
 function pointRow(p,n){
  const [v]=p.history;
  const url='https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-'+(p.month===1?'L01':'L02')+'-2026.html';
  return `<article><div class="caption">2026年${p.month}月　${esc(p.station)}から${fmt(p.dist)}m</div>
  <h2>${esc(p.addr)}</h2><div class="yen">${n}坪で約 <b>${fmt(Math.round(price(v,n)))}万円</b>　坪単価 ${price(v,1).toFixed(1)}万円</div>
  <p>${esc(p.description)}。調査地 ${fmt(p.area)}㎡（約${Math.round(p.area*.3025)}坪）${p.width>0?' ／ 前面道路幅 '+p.width+'m':''}</p>
  <button data-point="${p.index}">地図・学校・浸水想定を見る</button>
  <details><summary>過去の地価と出典</summary>
  <p>同じ調査の地点別価格（円/㎡）。価格の記録がない年は「―」です。</p>
  <dl>${p.history.map((y,j)=>`<div><dt>${2026-j}年</dt><dd>${y>0?fmt(y):'―'}</dd></div>`).join('')}</dl>
  ${link(url,'国土数値情報 '+(p.month===1?'地価公示':'都道府県地価調査')+'を加工')}</details></article>`;
 }
 on($('#lookup'),'submit',e=>{e.preventDefault();parseQuery();auto=true;update();$('.modes').scrollIntoView()});
 on(q,'input',()=>{auto=true;update()});
 for(const input of [size,budget,tag,dist,$('#sort')])on(input,'input',()=>{auto=false;update()});
 on($('.checks'),'change',()=>{selected=[...root.querySelectorAll('.checks :checked')].map(el=>+el.value);update()});
 on(root,'submit',e=>{
   const id=e.target.dataset.filter;if(!id)return;
   e.preventDefault();
   const op=e.target.querySelector('select').value,n=Number(e.target.querySelector('input').value);
   conditions=conditions.filter(c=>c.id!==id||c.op!==op);conditions.push({id,op,n});
   q.value='';tag.value='';auto=false;update();$('#conditions').scrollIntoView();
 });
 on(root,'click',e=>{
   const btn=e.target.closest('button');if(!btn)return;
   const data=btn.dataset;
   if(data.mode){mode=data.mode;auto=false;update()}
   if(data.term){q.value=data.term;tag.value='';auto=true;update();$('.modes').scrollIntoView()}
   if(data.pin){
    const id=data.pin;
    pinned=pinned.includes(id)?pinned.filter(k=>k!==id):[...pinned,id];
    update(false);root.querySelector('[data-pin="'+id+'"]')?.focus({preventScroll:true});
   }
   if(data.delete!==undefined){conditions.splice(+data.delete,1);update()}
 });
 on($('#pack'),'change',e=>{
   if(e.target.value==='')return;
   const pack=packs[+e.target.value][1];
   pinned=[...new Set([...pack,...pinned])];
   e.target.value='';auto=false;mode='keep';update();$('.modes').scrollIntoView();
 });
 $('#clear').onclick=()=>{
   $('#sort').value='cheap';
   for(const el of [q,tag,dist,budget])el.value='';
   selected=[];conditions=[];size.value='50';auto=true;
   root.querySelectorAll('.checks input').forEach(el=>el.checked=false);
   update();
 };
 $('#share').onclick=async()=>{
   try{await navigator.clipboard.writeText(location.href);$('#notice').textContent='URLをコピーしました'}
   catch{const box=document.createElement('input');box.value=location.href;box.readOnly=true;$('#shareFallback').replaceChildren(box);box.select()}
 };
 $('#more').onclick=()=>{limit+=12;update(false)};
 update();
}
fetch('/search/data.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(setup).catch(err=>{
 console.error(err);
 root.innerHTML='<p>検索データを読み込めませんでした。ページを再読み込みするか、<a href="/ranking/">分野別の一覧</a>をご利用ください。</p>';
});
