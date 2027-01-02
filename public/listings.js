(() => {
  const target=document.querySelector('[data-listings]');
  if(!target)return;
  const root='https://tateuri.atawi.link';
  const keys=target.dataset.listings.split(',');
  const names={hamamatsu:'浜松市',iwata:'磐田市',kakegawa:'掛川市',fukuroi:'袋井市',kosai:'湖西市',omaezaki:'御前崎市',kikugawa:'菊川市',morimachi:'森町'};
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    el.textContent=text||'';
    if(cls)el.className=cls;
    return el;
  };
  const price=n=>(n/10000).toLocaleString('ja-JP',{maximumFractionDigits:4})+'万円';
  const date=d=>d.slice(5).replace('-','/');
  const recent=(d,today)=>d && d<=today && Date.parse(today)-Date.parse(d)<7*86400000;
  let latest=false;
  let active=false,timer,chosen=keys.length===1?keys[0]:'',expanded=false;
  const historyKey='enshu:shown-prices:1';
  function remember(p,today){
    try{
      const saved=JSON.parse(localStorage.getItem(historyKey)||'{}');
      for(const id in saved)if(!recent(saved[id]?.day,today))delete saved[id];
      const prev=saved[p.id];
      const changed=prev?.price && prev.price!==p.price?today:prev?.changed;
      saved[p.id]={price:p.price,day:today,changed};
      localStorage.setItem(historyKey,JSON.stringify(saved));
      return recent(changed,today);
    }catch{return false}
  }
  function card(p,today){
    const a=node('a');
    a.href=root+'/property/'+p.id+'/?utm_source=enshu_lifehack&utm_medium=referral&utm_campaign=land_to_home&utm_content=property_photo';
    const photos=node('div','','property-photos');
    function picture(path,label){
      const img=node('img');
      img.alt=p.address+' '+p.unit+'号棟の'+label;
      img.referrerPolicy='no-referrer';
      img.onerror=()=>{
        if(path!==p.photo){img.remove();return}
        const grid=a.parentElement;
        a.remove();
        if(grid&&!grid.children.length)grid.replaceChildren(node('p','写真を読み込めませんでした。下のリンクから物件をご確認ください。'));
      };
      img.src=root+path;
      photos.append(img);
    }
    picture(p.photo,'外観');
    if(p.room)picture(p.room.url,p.room.label);
    const isNew=recent(p.listed,today);
    const changed=remember(p,today);
    if(changed||isNew)photos.append(node('mark',changed?'価格変更（閲覧履歴との比較）':'新着 '+date(p.listed)));
    const payment=node('div','月々の返済例 ','repayment');
    payment.append(node('b',p.monthly.toLocaleString('ja-JP')+'円'));
    a.append(photos,node('strong',p.address+' '+p.unit+'号棟'),node('div',price(p.price)+'　'+p.plan),payment);
    a.append(node('small',p.parking?'駐車 '+p.parking+'台（車種・配置による）':'駐車台数は要確認'));
    if(p.school)a.append(node('small','近隣校　'+p.school));
    a.append(node('small','販売確認 '+p.confirmed.replaceAll('-','/')+'　掲載期限 '+date(p.until)),node('em','写真と物件詳細を見る ↗'));
    return a;
  }
  function render({areas,today}){
    const title=node('h3'),grid=node('div','','house-grid'),controls=node('div','','area-switch');
    const more=node('button','ほかの物件も見る','more-houses');
    const count=node('p','','house-count');
    count.setAttribute('aria-live','polite');
    const buttons=new Map();
    const fresh=node('button','新着のみ');
    fresh.type='button';
    fresh.onclick=()=>{latest=!latest;expanded=false;draw()};
    if(keys.length>1)for(const k of ['',...keys]){
      const button=node('button',names[k]||'まとめて');
      button.type='button';
      button.onclick=()=>{chosen=k;expanded=false;draw()};
      buttons.set(k,button);controls.append(button);
    }
    controls.append(fresh);
    function draw(){
      fresh.setAttribute('aria-pressed',String(latest));
      for(const [k,b] of buttons)b.setAttribute('aria-pressed',String(k===chosen));
      const all=(chosen?[chosen]:keys).flatMap(k=>(areas[k]||[]).map((p,i)=>({p,i})))
        .sort((a,b)=>a.i-b.i||b.p.confirmed.localeCompare(a.p.confirmed));
      const newest=all.filter(({p})=>recent(p.listed,today)).sort((a,b)=>b.p.listed.localeCompare(a.p.listed));
      const rows=latest?newest:all;
      fresh.textContent='新着のみ';
      const top=rows.slice(0,expanded?6:3).map(x=>x.p);
      title.textContent=(chosen?names[chosen]+'の':'遠州の')+'新築建売特集';
      count.textContent=top.length?(latest?'直近7日間の新着から':'販売中の物件から')+top.length+'件を掲載　'+today.replaceAll('-','/')+' 取得':latest?'この地域に直近7日間の新着物件はありません。':'現在、販売状況と外観写真を確認できた掲載物件はありません。';
      more.hidden=rows.length<=3;
      more.textContent=expanded?'3件に戻す':'ほかの物件も見る';
      grid.replaceChildren(...top.map(p=>card(p,today)));
      grid.hidden=!top.length;
      grid.scrollLeft=0;
    }
    more.type='button';
    more.onclick=()=>{
      expanded=!expanded;draw();
      const card=grid.children[expanded?3:0];
      if(card)card.scrollIntoView({block:'nearest',inline:'start'});
    };
    const caption=node('p','広告｜富士ヶ丘サービス株式会社（仲介）　静岡県知事 (2) 第14083号');
    const note=node('p','返済例は物件価格を全額借入、年1.5％、35年、元利均等、ボーナス払いなしで試算。諸費用・税金・保険・修繕費は別途。近隣校は指定校とは限りません。');
    const info=node('p','情報・写真提供　TATEURI ／ 新着は自社掲載日から7日間。価格変更はこのブラウザで過去7日間に表示した同一物件との比較です。最新の販売状況と取引条件は詳細でご確認ください。');
    draw();
    const swipe=node('p','左右にスワイプしてほかの物件を見る','swipe-note');
    target.replaceChildren(title,caption,controls,count,swipe,grid,more,note,info);
    target.hidden=false;
    const update=document.querySelector('[data-homes-update]');
    if(update){update.href='#featured-homes';update.textContent='建売特集　'+date(today)+' 取得'}
  }
  async function refresh(){
    if(active||document.hidden)return;
    active=true;clearTimeout(timer);
    let delay=300000;
    try{
      const response=await fetch('/api/enshu-homes',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12500)});
      if(!response.ok)throw Error();
      const data=await response.json();
      const until=Date.parse(data.today+'T00:00:00+09:00')+86400000-Date.now();
      if(!Number.isFinite(until)||until<=0)throw Error();
      delay=Math.min(delay,until);
      render(data);
    }catch{
      target.hidden=true;target.replaceChildren();
      const update=document.querySelector('[data-homes-update]');
      if(update){update.href='#browse-homes';update.textContent='建売住宅を探す'}
    }finally{active=false;timer=setTimeout(()=>{target.hidden=true;refresh()},delay)}
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
  window.addEventListener('pagehide',()=>{target.hidden=true;clearTimeout(timer)});
  refresh();
})();