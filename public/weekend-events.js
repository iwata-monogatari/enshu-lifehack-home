(() => {
  "use strict";
  const host = "https://enshu-lifehack.com";
  const groups = [...document.querySelectorAll("[data-weekend-events]")];
  if (!groups.length) return;
  const day = 86400000;
  const formatter = new Intl.DateTimeFormat("sv-SE", {timeZone:"Asia/Tokyo", year:"numeric", month:"2-digit", day:"2-digit"});
  const localDay = stamp => formatter.format(new Date(stamp));
  const later = (iso,n) => new Date(Date.parse(iso+"T00:00:00Z")+n*day).toISOString().slice(0,10);
  const friendly = iso => Number(iso.slice(5,7))+"月"+Number(iso.slice(8,10))+"日";
  const set = (e,s) => { if(e) e.textContent=s; };
  const maxAge = 36 * 3600000;
  let payload = null;
  const valid = (stamp,now) => {
    const parsed=Date.parse(stamp);
    return Number.isFinite(parsed) && parsed<=now+300000 && now-parsed<=maxAge;
  };
  const url = s => {
    try {const u=new URL(s); return u.protocol==="https:"&&!u.username&&!u.password ? u.href : null;} catch {return null;}
  };
// 明示的な施設休館（2026年12月27日に公式案内を照合）。
// 年を含む範囲で判定し、別年度や別会場の催しには適用しない。
// 香り: https://iwata-kaori.jp/news/347/ ; 創造館: https://www.iwata-souzoukan.jp/news/2026_12gallery/
// 浅羽: https://lib.city.fukuroi.shizuoka.jp/asaba ; 葛布: https://www.kakegawa-kankou.com/news/27300/
// 科学館: https://www.mirai-ra.jp/news/45452/
const closedVenueDates = new Map([
  ["磐田市香りの博物館", ["2026-12-28", "2027-01-02"]],
  ["磐田市新造形創造館", ["2026-12-28", "2027-01-04"]],
  ["浅羽図書館 展示コーナー前", ["2026-12-28", "2027-01-04"]],
  ["掛川市立中央図書館", ["2026-12-28", "2027-01-04"]],
  ["浜松科学館 ギャラリースペース", ["2026-12-28", "2027-01-03"]]
]);
function weekendAvailability(x, from, to) {
  const isoDate=value=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+"T00:00:00Z"));
  if(!isoDate(x.start)||!isoDate(x.end))return {days:[],excluded:false};
  const first=x.start>from?x.start:from, last=x.end<to?x.end:to;
  const affected=closedVenueDates.get(x.venue);
  const days=[];
  let excluded=false;
  for(let d=first; d<=last; d=new Date(Date.parse(d+"T00:00:00Z")+86400000).toISOString().slice(0,10)){
    if(affected && d>=affected[0] && d<=affected[1]) excluded=true;
    else days.push(d);
  }
  return {days, excluded};
}
  const scenes=new Map([
    ['磐田',['iwata','旧見付学校']],['浜松',['hamamatsu','浜松城']],
    ['掛川',['kakegawa','掛川城']],['袋井',['fukuroi','法多山']],
    ['湖西',['kosai','新居関所']],['森町',['morimachi','小國神社']],
    ['菊川',['kikugawa','茶畑']],['御前崎',['omaezaki','御前埼灯台']]
  ]);
  for(const group of groups){
    const scene=[...scenes.values()].find(([id])=>id===group.dataset.weekendEvents);
    if(!scene || group.dataset.weekendLayout!=='all')continue;
    const fig=document.createElement('figure'),img=document.createElement('img'),caption=document.createElement('figcaption');
    fig.className='region-scene';
    img.alt='';img.loading='lazy';img.src='/images/cities/'+scene[0]+'.webp';
    const source=document.createElement('a');
    source.href='/#photo-credits';source.textContent='写真の出典';
    caption.append('地域の風景　'+scene[1]+' ｜ ',source);
    fig.append(img,caption);
    group.querySelector('h2')?.after(fig);
  }
  // Match the actual venue, never just the municipality.
  const venuePhotos=[
    [/つま恋リゾート/,'light','つま恋のイルミネーション（2017年10月）',/イルミネーション/],
    [/つま恋リゾート/,'tsumagoi','会場・つま恋（2018年3月）'],
    [/はままつフラワーパーク/,'flower','会場・フラワーパーク（2013年4月）'],
    [/天竜二俣駅/,'rail','転車台（2010年5月）',/転車台/],
    [/ボートレース浜名湖/,'boat','会場・浜名湖競艇場（2008年8月）'],
    [/はままつフルーツパーク/,'fruit','園内の温室（2007年9月）']
  ];
  function planner(list,status,region,ranges,now) {
    const element=(tag,text,cls)=>{
      const node=document.createElement(tag);
      if(cls) node.className=cls;
      if(text) node.textContent=text;
      return node;
    };
    const short=d=>Number(d.slice(5,7))+'/'+Number(d.slice(8));
    const stamp=s=>new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(s));
    const weeks=ranges.map(([from,to])=>region.events.filter(x=>x && valid(x.checkedAt,now) &&
      ["scheduled","weather"].includes(x.status) && url(x.url) && (!x.endsAt||Date.parse(x.endsAt)>now) &&
      weekendAvailability(x,from,to).days.length)
      .sort((a,b)=>a.end.localeCompare(b.end)||Number(a.start>from)-Number(b.start>from)||b.start.localeCompare(a.start)||a.title.localeCompare(b.title,"ja")));
    const tools=element('div','','weektools'), rows=element('div','','outing-grid'), filter=element('select');
    filter.setAttribute('aria-label','市町で絞り込む');
    filter.add(new Option('全市町',''));
    for(const city of new Set(region.events.map(x=>x.area))) filter.add(new Option(city==='森町'?city:city+'市',city));
    filter.value=list.dataset.city||'';
    const tabs=weeks.map((week,i)=>{
      const [,end,start]=ranges[i];
      const button=element('button',i?'次の週末':'今週末');
      button.append(element('span',short(start)+' – '+short(end)));
      button.onclick=()=>{ list.dataset.week=i; draw(); };
      tools.append(button);
      return button;
    });
    tools.append(filter);
    filter.onchange=()=>{list.dataset.city=filter.value;draw();};
    list.append(tools,rows);
    function draw(){
      const index=Number(list.dataset.week||0);
      const [from,to]=ranges[index];
      tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
      const available=weeks[index].filter(x=>!filter.value||x.area===filter.value);
      const matchPhoto=x=>venuePhotos.find(([venue,,,event])=>venue.test(x.venue)&&(!event||event.test(x.title)));
      const featured=[];
      const photos=new Set();
      const matches=available.filter(matchPhoto).sort((a,b)=>Number(!!matchPhoto(b)[3])-Number(!!matchPhoto(a)[3]));
      for(const item of matches){
        const key=matchPhoto(item)[1];
        if(photos.has(key))continue;
        photos.add(key);featured.push(item);
        if(featured.length===3)break;
      }
      const results=[...featured,...available.filter(x=>!featured.includes(x))];
      rows.replaceChildren();
      if(!results.length) rows.append(element('p','この週末に掲載できる催しはありません。'));
      const more=element('button','','more');
      const seenPhotos=new Set();
      let n=0;
      function next(){
        more.remove();
        for(const x of results.slice(n,n+(n?6:3))){
          const days=weekendAvailability(x,from,to).days;
          const row=element('div','','outing');
          const match=matchPhoto(x);
          if(match && !seenPhotos.has(match[1])){
            seenPhotos.add(match[1]);
            const photo=element('figure','','venue-photo');
            const img=element('img');
            img.src='/images/venues/'+match[1]+'.webp';
            img.alt=match[2];img.loading='lazy';
            const source=element('a','出典');
            source.href='/#photo-credits';
            source.onclick=()=>{const d=document.getElementById('photo-credits');if(d)d.open=true};
            const caption=element('figcaption',match[2]+'　');
            caption.append(source);
            photo.append(img,caption);
            row.append(photo);
          }
          const title=element('a',x.title);
          title.href=url(x.url);
          const details=element('details');
          details.append(element('summary','詳細'),element('p',[friendly(x.start)+(x.start===x.end?'':'〜'+friendly(x.end)),x.note,x.status==='weather'?'天候による変更は主催者発表をご確認ください。':'','公式情報を確認 '+stamp(x.checkedAt)].filter(Boolean).join('　')));
          const date=days.map(d=>short(d)+(new Date(d).getUTCDay()?'(土)':'(日)')).join('・');
          const info=element('div');
          info.append(title,element('span',x.venue));
          row.append(element('b',date),element('span',x.area),info,element('div',x.hours,'hours'),details);
          rows.append(row);
          n++;
        }
        if(n<results.length){
          more.textContent='さらに'+Math.min(results.length-n,6)+'件を見る（残り'+(results.length-n)+'件）';
          rows.append(more);
        }
      }
      more.onclick=next;
      next();
      const update=document.querySelector('[data-events-update]');
      if(update)update.textContent='週末イベント　'+stamp(region.checkedAt).split(' ')[0]+' 確認';
      set(status,'最終更新 '+stamp(region.checkedAt)+'　変更・中止は各イベント名から主催者の案内をご確認ください。');
    }
    draw();
  }
  function render() {
    const now=Date.now(), today=localDay(now);
    const weekday = new Date(today+"T00:00:00Z").getUTCDay();
    const sat = later(today,weekday===0?-1:6-weekday), sun = later(sat,1);
    const followingSat=later(sat,7), followingSun=later(sun,7);
    for(const g of groups){
      const code=g.dataset.weekendEvents;
      const status=g.querySelector("[data-weekend-status]");
      const list=g.querySelector("[data-weekend-list]");
      if(!list) continue;
      const layout=g.dataset.weekendLayout;
      const region=payload?.regions?.[code];
      const ranges=[[today>sat?today:sat,sun,sat],[followingSat,followingSun,followingSat]];
      const version=region?.checkedAt+'-'+ranges[0][0]+'-'+Math.floor(now/60000);
      if(g.hasAttribute("data-planner") && region && valid(region.checkedAt,now) && list.dataset.version===version) continue;
      list.dataset.version=version;
      list.replaceChildren();
      if(!region||!valid(region.checkedAt,now)){
        const update=document.querySelector('[data-events-update]');
        if(update)update.textContent='週末イベント';
        set(status,"最新の情報を確認できていません。お出かけ前に主催者の公式情報をご確認ください。");
        continue;
      }
      const items=Array.isArray(region.events)?region.events:[];
      if(g.hasAttribute("data-planner")){
        planner(list,status,region,ranges,now);
        continue;
      }
      let displayed=0;
      for(const [from,to,displayStart] of ranges){
        const candidates=items.filter(x=>x && valid(x.checkedAt,now) &&
          (x.status==="scheduled"||x.status==="weather") && url(x.url) &&
          x.start<=to && x.end>=from && (!x.endsAt||Date.parse(x.endsAt)>now) && weekendAvailability(x,from,to).days.length).sort((a,b)=>a.start.localeCompare(b.start)||a.title.localeCompare(b.title,"ja"));
        if(!candidates.length) continue;
        const cluster=document.createElement("li");
        const label=document.createElement("strong");
        label.textContent=(displayStart===sat?"今週末":"次の週末")+"（"+friendly(displayStart)+"〜"+friendly(to)+"）";
        cluster.append(label);
        const ul=document.createElement("ul");
        for(const x of candidates.slice(0,layout==="all"?36:7)){
          const li=document.createElement("li");
          const a=document.createElement("a");a.href=url(x.url);a.textContent=(code==="enshu"&&x.area?"【"+x.area+"】":"")+x.title;
          const dates=friendly(x.start)+(x.end!==x.start?"〜"+friendly(x.end):"");
          const available=weekendAvailability(x,from,to);
          const details=[dates,available.excluded?"この週末の開催日："+available.days.map(friendly).join("・"):"",x.hours,x.venue,x.note,x.status==="weather"?"天候による変更は主催者発表を確認":""].filter(Boolean);
          li.append(a,document.createTextNode("　"+details.join("／")));ul.append(li);displayed++;
        }
        cluster.append(ul);list.append(cluster);
      }
      const dateTime=new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(region.checkedAt));
      const thisCount=items.filter(x=>x && valid(x.checkedAt,now) && ["scheduled","weather"].includes(x.status) && url(x.url) && x.start<=sun && x.end>=(today>sat?today:sat) && (!x.endsAt||Date.parse(x.endsAt)>now) && weekendAvailability(x,today>sat?today:sat,sun).days.length).length;
      set(status,(thisCount?"":"今週末に掲載できる催しは確認できていません。")+
        "公式情報の確認："+dateTime+"（日本時間）。"+(displayed?"変更・中止はリンク先でご確認ください。":""));
    }
  }
  async function refresh(){
    const interval=Math.floor(Date.now()/300000);
    const read=async base=>{
      const r=await fetch(base+"?v="+interval,{cache:"no-store",credentials:"omit"});
      if(!r.ok) throw new Error("unavailable");
      const next=await r.json();
      if(next.schema!==1||!next.regions||!valid(next.regions.enshu?.checkedAt,Date.now())) throw new Error("invalid");
      return next;
    };
    const sources=[host+"/weekend-events-data.json","https://raw.githubusercontent.com/iwata-monogatari/enshu-lifehack-home/main/public/weekend-events-data.json"];
    await Promise.all(sources.map(async u=>{
      try{
        const next=await read(u);
        if(!payload||Date.parse(next.regions.enshu.checkedAt)>=Date.parse(payload.regions.enshu.checkedAt)) payload=next;
        render();
      }catch{}
    }));
    render();
  }
  refresh();
  setInterval(refresh,5*60000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden) refresh();});
})();

