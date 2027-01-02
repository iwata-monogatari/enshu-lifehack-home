(() => {
  const target=document.querySelector('[data-listings]');
  if(!target) return;
  const root='https://tateuri.atawi.link';
  const keys=target.dataset.listings.split(',');
  const node=(tag,text)=>{
    const el=document.createElement(tag);
    el.textContent=text||'';
    return el;
  };
  function card(p){
    const a=node('a');
    a.href=root+'/property/'+p.id+'/?utm_source=enshu_lifehack&utm_medium=referral&utm_campaign=land_to_home&utm_content=property_photo';
    const img=node('img');
    img.alt=p.address+' '+p.unit+'号棟の外観';
    img.referrerPolicy='no-referrer';
    img.onerror=()=>{a.remove(); if(!target.querySelector('a'))target.hidden=true};
    img.src=root+p.photo;
    img.decoding='async';
    a.append(img,node('strong',p.address+' '+p.unit+'号棟'),node('b',(p.price/10000).toLocaleString('ja-JP',{maximumFractionDigits:4})+'万円'),
      node('span',p.plan),node('small','販売確認 '+p.confirmed.replaceAll('-','/')+'　掲載期限 '+p.until.slice(5).replace('-','/')),node('em','写真と物件詳細を見る ↗'));
    return a;
  }
  let active=false, refreshTimer;
  async function refresh(){
    if(active||document.hidden)return;
    active=true;
    clearTimeout(refreshTimer);
    let delay=300000;
    try{
      const response=await fetch('/api/enshu-homes',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12500)});
      if(!response.ok)throw Error();
      const {areas,today}=await response.json();
      const candidates=keys.flatMap(k=>(areas[k]||[]).map((p,i)=>({p,i})))
        .sort((a,b)=>a.i-b.i||b.p.confirmed.localeCompare(a.p.confirmed)).slice(0,3);
      if(!candidates.length)throw Error();
      const group=node('div');
      group.className='house-grid';
      group.append(...candidates.map(({p})=>card(p)));
      const caption=node('p','広告｜富士ヶ丘サービス株式会社（仲介）　静岡県知事 (2) 第14083号');
      const note=node('p','情報・写真提供　TATEURI ／ 価格は土地・建物の総額です。諸費用は別途かかります。販売状況・取引条件は各物件の詳細でご確認ください。');
      const until=Date.parse(today+'T00:00:00+09:00')+86400000-Date.now();
      if(until<=0)throw Error();
      delay=Math.min(delay,until);
      target.replaceChildren(node('h3','販売中の新築建売住宅'),caption,group,note);
      target.hidden=false;
    }catch{target.hidden=true;target.replaceChildren()}
    finally{active=false;refreshTimer=setTimeout(()=>{target.hidden=true;refresh()},delay)}
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
  window.addEventListener('pagehide',()=>{target.hidden=true;clearTimeout(refreshTimer)});
  refresh();
})();