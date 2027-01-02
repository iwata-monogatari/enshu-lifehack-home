import {
  towns as T,
  ids as I,
  fields as F,
  keys as K,
  eight as E,
  prepare,
  value as val,
  pair,
  path,
} from "../../public/score.js";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const read = (f) => fs.readFileSync(f, "utf8"),
  load = (f) => JSON.parse(read(f + ".json")),
  pub = "../../public",
  save = (p, s) => fs.writeFileSync(pub + p, s);
const M = prepare(load("metrics")),
  Q = load("questions"),
  pending = load("pending"),
  A = Object.fromEntries(M.map((m) => [m.i, m]));
if (
  new Set([...M, ...pending].map((m) => m.i)).size !== 191 ||
  M.some(
    (m) => m.v.length !== 8 || !m.src || !m.year || !m.v.some(Number.isFinite) || !m.v.every(x=>Number.isFinite(x) || (m.d==="並" && x===null && [73,74,286,51,65,67].includes(m.i))),
  )
)
  throw Error("比較データを確認");
const site = "https://enshu-lifehack.com",
  contact = "https://www.fujigaoka-service.co.jp/contact/",
  pages = [],
  emoji = [..."🎹🌱🍵🍈🌅🌊🌼🌲"],
  cats = E.concat([8, 9, 10, 11]).map((i) => i + 1);
const join = (a, f) => a.map(f).join(""),
  link = (u, s, c = "") =>
    '<a class="' + c + '" href="' + u + '">' + s + "</a>",
  city = (i) => "/city/" + I[i] + "/",
  field = (k) => "/ranking/" + K[k] + "/",
  metric = (i) => link(path(A[i]), A[i].t),
  grid = (s) => '<div class="grid">' + s + "</div>",
  list = (s) => '<div class="list">' + s + "</div>",
  panel = (s) => '<section class="panel">' + s + "</section>",
  h = (s, e = "") => "<h2>" + s + "</h2>" + e,
  tag = (s) => "<small>" + s + "</small>",
  btn = (u, s) => link(u, s + "　→", "btn"),
  consult = btn(contact, "土地・家の購入を相談する"),
  cta = btn("/shindan/", "10問で相性を診断する");

const details = load("details");
const total = (details.rows.length + M.length).toLocaleString("ja-JP");
fs.mkdirSync(pub+"/search",{recursive:true});
save("/search/data.json", JSON.stringify({...details, main:M}));
function tateuriUrl(placement) {
  return "https://tateuri.atawi.link/?utm_source=enshu_lifehack&amp;utm_medium=referral&amp;utm_campaign=land_to_home&amp;utm_content=" + placement;
}
function findBox(towns="", home=false){
 return `<form class="findbox" action="/search/" role="search">
${towns?'<input type="hidden" name="cities" value="'+towns+'">':''}
 <label for="query">${home?'どんな条件で探しますか？':total+'項目と住宅地を検索'}</label>
 <div><input type="search" id="query" name="q" placeholder="例　磐田駅 50坪 900万円以内"><button>検索</button></div>
 ${link("/search/"+(towns?'?cities='+towns:''),"市町・予算から絞り込む")}
 <div class="shortcuts">${link("/search/?view=land"+(towns?"&cities="+towns:""),"町名・駅別の坪単価")}${link("/search/?view=keep&keep=155,136,139,145,170,149"+(towns?"&cities="+towns:""),"小児科と保育料")}${link("/search/?view=keep&keep=550,127,32222185-22130,128"+(towns?"&cities="+towns:""),"浜松への通勤")}${link("/search/?view=keep&keep=88,89,90,386,387"+(towns?"&cities="+towns:""),"地震・液状化")}${home ? `<a class="new-homes" href="${tateuriUrl("home_search")}">新築建売を探す <span aria-hidden="true">↗</span></a>` : ""}</div>
 </form>`
}
const nav =
  link("/#towns", "市町カルテ") +
  link("/ranking/", "ランキング") +
  link("/compare/", "2市町比較") +
  link("/theme/", "目的別") +
  link("/data/", "出典・計算方法");
const brand = link(
  "/",
  '<img src="/favicon.svg" width="34" height="34" alt="">遠州ライフハック',
  "logo",
);
const tracker =
  '<script defer src="https://fujigaoka-analytics-worker.hiroyukio0122.workers.dev/tracker.js" data-site="enshu-lifehack" data-fujigaoka-analytics="true"></script>';
const eveningPath = "/blog/iwata-fukuroi-evening/";
function page(u, title, body, label = "遠州8市町の住まい比較", desc = "") {
  const home = u === "/",
    quiz = u === "/shindan/";
  pages.push(u);
  const name = title + "｜遠州ライフハック",
    summary =
      desc ||
      title +
        "。静岡県西部の浜松市・磐田市・掛川市・袋井市・湖西市・御前崎市・菊川市・森町を、住宅購入の視点で比較します。";
  const dir = pub + u;
  fs.mkdirSync(dir, { recursive: true });
  save(
    u + "index.html",
    `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title><meta name="description" content="${summary}"><link rel="canonical" href="${site + u}"><meta property="og:title" content="${name}"><meta property="og:image" content="${site}/images/tea.webp"><meta property="og:url" content="${site + u}"><meta property="og:description" content="${summary}"><meta name="referrer" content="origin"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/enshu.css"><link rel="stylesheet" href="/banners.css">${home || u === eveningPath ? '<link rel="stylesheet" href="/reading.css">' : ""}<link rel="alternate" type="application/rss+xml" href="/feed.xml"><script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": home ? "WebSite" : "WebPage", name, url: site + u, description: summary, inLanguage: "ja", publisher: { "@type": "Organization", name: "富士ヶ丘サービス株式会社" } })}</script>${home||u==="/search/"||u.startsWith("/city/")||u.startsWith("/compare/")?'<link rel="stylesheet" href="/choose.css">':""}</head>
<body><header><div class="wrap">${brand}<nav>${nav}${home?link("/#weekend-events","週末イベント"):""}</nav>${link("/shindan/", "相性診断 →", "pill")}<details class="menu"><summary aria-label="メニュー">☰</summary>${nav}${home?link("/#weekend-events","週末イベント"):""}</details></div></header>
${home ? "" : `<div class="band"><div class="wrap">${link("/", "トップ")}　/　${label}<h1>${title}</h1></div></div>`}
<main class="${home ? "home" : "wrap sub"}">${body}</main>
<footer><div class="wrap">${brand}<p>運営　富士ヶ丘サービス株式会社　静岡県知事 (2) 第14083号<br>当サイトは民間の地域情報サイトです。制度や申請条件は各市町にご確認ください。</p><div class="foot">${link("/data/", "出典と計算方法")}${link("/#albums", "懐かし写真館")}${link("/#support-title", "実家・介護の相談")}${link("/feed.xml", "RSS")}${link("/network-sites/", "運営サイト・ツール一覧")}</div>${home ? read("credits.html") : ""}</div></footer>
${quiz ? '<script type="module" src="/quiz.js"></script>' : tracker}${home ? '<script defer src="/weekend-events.js?v=4"></script>' : ""}</body></html>`,
  );
}
const pick = `<form class="pick" action="/compare/"><strong><span aria-hidden="true">⇄</span> 2市町を比べる</strong>${join([1, 3], (v, j) => `${j ? "<b>VS</b>" : ""}<select aria-label="比較する市町${j + 1}">${join(T, (t, i) => `<option value="${i}" ${i === v ? "selected" : ""}>${t}</option>`)}</select>`)}<button>比較する　→</button></form><script type="module">import {pair} from '/score.js';let f=document.querySelector('.pick'),[a,b]=f.querySelectorAll('select');f.onchange=()=>b.setCustomValidity(a.value===b.value?'異なる市町を選んでください':'');f.onsubmit=e=>{e.preventDefault();location.href=pair(+a.value,+b.value)}</script>`;
const groups = grid(
  join(cats, (k) =>
    link(field(k), F[k] + tag(M.filter((m) => m.k === k).length + "観点")),
  ),
);
const themes = [
  [
    "land",
    "土地代を抑える",
    "希望の面積を決め、給水の引き込みや造成の見積もりも加えて比べましょう。",
    [1, 46, 44, 534, 2, 3, 11],
  ],
  [
    "house",
    "中古の家を買う",
    "価格に改修費を足して予算を組みます。補助対象の空き家は、契約前に要件を市に確認しましょう。",
    [16, 17, 549, 523],
  ],
  [
    "tsunami",
    "津波の想定を確認する",
    "海岸の最大値と敷地の浸水深は異なります。住所から浸水域を調べ、避難場所まで実際に歩いてください。",
    [73, 74, 89, 90, 389],
  ],
  [
    "children",
    "子育てで選ぶ",
    "保育料は年齢と所得で変わります。学区の境界や通学路の交通量も見ておきましょう。",
    [139, 155, 163, 167],
  ],
  [
    "retire",
    "老後まで住む",
    "運転をやめた後も通える診療所と、買い物や通院に使える交通手段を調べましょう。",
    [185, 189, 522, 202],
  ],
  [
    "travel",
    "通勤先から探す",
    "駅や勤務先までの距離を比べたら、平日の出発時刻に候補地から走ってみましょう。",
    [550, 551, 552, 553, 554, 555, 556, 558],
  ],
  [
    "budget",
    "毎月の支出を比べる",
    "水道と下水道を合わせて試算。浄化槽の地域では点検や清掃の費用を別に確認します。",
    [44, 45, 47, 341],
  ],
  [
    "future",
    "将来の売却に備える",
    "市全体の人口動向に加えて、同じ学区で似た面積の家が売れているかを確認しましょう。",
    [255, 258, 17, 283],
  ],
];
const themesGrid = grid(
  join(themes, ([slug, t]) => link("/theme/" + slug + "/", t)),
);
const notes = [
 ["浜松駅への近さ", "中央区・浜名区・天竜区で価格も交通手段も違います。市平均と購入候補の町名を分けて見てください。","904419","私が勧める比較方法は、気になる性能の「項目名・等級等の記載・書類名」を一組で転記することです。","建売の性能評価書"],
 ["浜松方面への通勤", "橋の手前の混雑や、自宅から幹線道路までの道幅を、朝の通勤時間に確かめましょう。","910396","私は、地図を広く表示して交差点の形を見たあと、車庫の前まで拡大する順を勧めます。","道路幅と車庫"],
 ["駅周辺の交通", "掛川駅の南北や海側の地区まで範囲が広い市です。駅への送迎と高低差を現地で確認しましょう。","899569","私は、公的な点検資料があることは、買主が質問を作る助けになると考えます。","中古住宅の擁壁"],
 ["磐田方面との行き来", "袋井駅・愛野駅までの道と、雨の日に水のたまりやすい低い道を別々に確かめましょう。","908658","私なら「浸水なし」とだけ書いた家と、「玄関の土間までは確認、床下は未確認」と書いた家を、丸とバツで順位づけしません。","中古住宅の浸水歴"],
 ["浜松・豊橋方面の通勤", "通勤先の方向と最寄り駅を確認。住み替えでは旧居の売却時期と引渡しも照らし合わせます。","896457","私は、家の売り出し価格とローン残高の差だけで、住み替え予算を決めない方がよいと考えます。","住み替えの資金"],
 ["土地代と避難経路", "坪単価に加えて、高台まで歩く経路と、普段の買い物・送迎に使う車の台数も確認しましょう。","908658","私なら、売主さんに当時の様子を聞く前に、間取り図の余白に前の道と駐車場を描き足します。","浸水歴の聞き方"],
 ["駅と生活圏", "駅周辺と南部では移動経路が変わります。中古なら修繕費も含めて比較してください。","898763","私は、見た目を整える良さは認めつつ、不具合を見えなくする手直しには慎重でありたいと考えます。","住宅の手直し"],
 ["敷地と家の状態", "町内の住宅地調査は延べ4件。町平均だけで判断せず、道路幅や水道引き込みの有無を確認しましょう。","902314","私は、部屋の広さや窓の位置を写真で伝えられる良さを活かしたいと思います。","居住中の内覧"]
];
function localView(i){
 const [topic,note,id,quote,article]=notes[i];
 const url="https://www.fujigaoka-service.co.jp/"+(["910396","908658"].includes(id)?id+"blog":"blog/entry-"+id+"/");
 const cost=n=>Math.round(A[1].raw[n]*50/3025);
 const diff=cost(i)-cost(1);
 const good=[1,44,89,90,155,126,550,551,552].map(n=>A[n]).map(m=>{
  const dir=[155,126].includes(m.i)?-1:1;
  return {m,rank:m.v.filter(v=>dir*v<dir*m.v[i]).length}
 }).sort((a,b)=>a.rank-b.rank);
 const describe=({m})=>link(path(m),m.t)+"　"+val(m,i)+"（8市町の単純平均 "+(m.v.reduce((a,b)=>a+b,0)/8).toFixed(1)+m.u+"）";
 return `<section class="decision-note"><h2>${T[i]}で考えたい、${topic}</h2>
 <p>50坪の土地代は約${cost(i).toLocaleString("ja-JP")}万円。${diff?"磐田市の目安より約"+Math.abs(diff)+"万円"+(diff>0?"高く":"安く")+"なります。":"袋井市の目安より約"+(cost(1)-cost(3))+"万円高くなります。"}</p>
 <h3>比較での強み</h3><p>${describe(good[0])}</p>
 <h3>気をつけたい点</h3><p>${describe(good.at(-1))}</p><p>${note}</p>
 <small>地価・料金・災害・医療・通勤の9項目から、8市町内で相対的に上位と下位の例を表示。医療と地元就業率は大きい順、ほかは小さい順です。</small>
 <blockquote>${quote}<cite>大石浩之　${link(url,article+"の記事から")}</cite></blockquote>
 <div class="paths">${link("/school/?cities="+I[i],"通学区域と朝の通勤") + link("/search/?cities="+I[i]+"&view=land&tool=geo","町名別の地図") + link("/search/?cities="+I[i]+"&tool=cost","資金計画") + link("/search/?cities="+I[i]+"&tool=sale","物件と相談")}</div></section>`;
}
const tips = [
  "中央区の駅周辺と天竜区の山間部では通勤条件が変わります。候補地の住所から経路を調べましょう。",
  "天竜川を渡る通勤なら、朝の橋の混み具合を確かめましょう。",
  "新幹線を使う場合は、駅の南北で送迎や駐車のしやすさを比べましょう。",
  "袋井駅と愛野駅の両方を起点に、買い物を済ませて帰る道を歩いてみましょう。",
  "豊橋方面に通うなら、鉄道の乗車時間と駅までの移動を合わせて考えましょう。",
  "海岸からの距離に加え、標高と避難先までの上り坂を確認しましょう。",
  "菊川駅周辺と南部で、バスの最終便や通学手段を比べましょう。",
  "少数の取引で中央値が変わります。敷地の広さや前面道路をそろえて比べましょう。",
];
const money=(i,n=50)=>Math.round(A[1].raw[i]*n/3025).toLocaleString('ja-JP')+'万円'

function landBox(indices=E,photos=false){
 const a=A[1]
 return `<section class="plot" ${photos?'id="land-cost"':''}>
 <div><h2>住宅地の坪単価と土地代</h2>
 <div class="meter"><label for="space">土地の広さ</label>
 <div class="units"><button type="button" data-step="-5" aria-label="5坪減らす">−</button>
 <output for="space"><b>50</b> 坪 <span>約165㎡</span></output>
 <button type="button" data-step="5" aria-label="5坪増やす">＋</button></div>
 <input id="space" type="range" min="20" max="200" step="5" value="50" data-area>
 <div class="limits"><span>20坪</span><span>200坪</span></div></div></div>
 <div class="ledger">
 <div><span>市町</span><span>平均坪単価</span><span><b data-size>50坪</b>の目安</span></div>
 ${join(indices,i=>link(city(i),`<span>${photos?'<img src="/images/cities/'+I[i]+'.webp" alt="">':''}${T[i]}</span><span>${a.v[i].toFixed(1)}万円</span><strong data-yen="${a.raw[i]}" style="--fraction:${a.raw[i]/Math.max(...a.raw)}">${money(i)}</strong>`))}
 </div>
 <div class="basis">静岡県の2026年7月の住宅地平均地価をもとに、丸める前の単価で試算。建物・造成費・諸費用は含みません。実際の価格は地区や接道条件によって変わります。<br>${link(path(a),'坪単価の一覧')}　${link(a.url,'県の地価調査')}</div>
 <div id="featured-homes" data-listings="${indices.map(i=>I[i]).join(',')}" hidden></div>
 <a id="browse-homes" class="homes-link" href="${tateuriUrl(photos ? "home_plot" : "land_plot")}">
  <span><strong>静岡県西部の新築建売住宅</strong>今の家賃と月々の返済額を比べながら、物件の写真や間取りを見られます。</span>
  <b>TATEURIで物件を見る <span aria-hidden="true">↗</span></b>
 </a>
 </section><script src="/area.js?v=2" defer></script><script src="/listings.js?v=2" defer></script>`
}
const spotlight = [1, 16, 44, 89, 155, 550];
const topics = ['住宅地の坪単価は？','土地と建物を合わせた取引額は？','水道を月20㎥使うといくら？','震度7の想定地域はどのくらい？','15歳未満1万人あたりの小児科の数は？','役所から浜松駅まで車で何キロ？'];
const guidance = [
  "",
  "土地の広さや接道、建物の築年をそろえて近隣の取引を見ましょう。",
  "同じ世帯でも使用量や転入時期で負担は変わります。申請期限は契約前に確認しましょう。",
  "家から避難先までの道に、川や崖がないかも確認しましょう。",
  "平日の通勤時間帯に、候補の家から勤務先までの経路をたどってみましょう。",
  "保育園や学童の利用条件を、希望する施設ごとに確かめましょう。",
  "学区を調べ、通学路を子どもの歩く速さで歩いてみましょう。",
  "通院したい診療科と交通手段をセットで調べましょう。",
  "店の数に加え、家からの距離と帰宅時の営業時間も確認しましょう。",
  "勤務先を変えた場合に通える範囲も考えてみましょう。",
  "駅周辺と郊外では傾向が違うため、候補の町名でも確かめましょう。",
  "建て替えの条件は敷地ごとに異なります。前面道路と用途地域を確認しましょう。",
  "歩いて行ける公園や散歩道を地図で探してみましょう。",
];
const price =
  "森町・御前崎市は取引件数が少ないため参考値です。建物付き取引には店舗・工場・倉庫も含みます。";

page(
  "/",
  "遠州8市町の土地と暮らしを比べる",
  `<div class="wrap">
<div class="cover">
 <div class="headline"><h1><span>遠州の土地と</span><br><span>暮らしを比べる</span></h1>
 <p>静岡県西部の8市町。土地の値段から通勤、子育てまで、${total}項目を見比べられます。</p>
 </div>
 <figure><img src="/images/tea.webp" alt="茶畑の向こうを走る東海道新幹線" fetchpriority="high"><figcaption>菊川市　茶畑と東海道新幹線</figcaption></figure>
</div>
<div class="tools">${findBox("",true)}
${pick.replace('VS','と').replace('比較する　→','比べる')}

</div>
<div class="paths"><a href="/school/">通学区域と朝の通勤時間</a><a href="/school/#drive">物件から通勤・通学を比べる</a><a href="/search/?view=land&tool=geo">住宅地と防災の地図</a><a href="/search/?tool=cost">総予算と月々の返済</a><a href="/search/?tool=sale">市町別の販売物件</a></div>
<div class="quick-index" aria-label="ページ内の目次">
 <a href="#towns">8市町</a><a href="#land-cost">土地代</a><a href="#browse-homes" data-homes-update>建売住宅を探す</a><a href="#weekend-events" data-events-update>週末イベント</a><a href="#local-column">大石のひとこと</a>
</div>
<a class="reading-entry" href="${eveningPath}">
<svg aria-hidden="true" viewBox="0 0 88 88" width="82" height="82"><circle cx="44" cy="44" r="43" fill="#ffda83"/><g stroke="#673f27" stroke-width="2" stroke-linecap="round" fill="none"><path d="M42 71C16 70 12 44 32 34Q44 28 41 14L47 22L53 17Q46 29 58 36C78 52 66 72 42 71Z" fill="#efa340"/><path d="M40 33C29 45 24 58 39 68M47 35Q60 53 49 68M42 72L39 76M46 72L47 76"/><path stroke="#fff4ce" stroke-width="4" d="M31 41Q25 47 26 53"/></g></svg>
<span><small>比較ブログ　第1回　｜　磐田市と袋井市</small><strong>夕方5時半、子どものお迎えと買い物。何時に家に帰れるだろう？</strong></span>
<b>記事を読む →</b></a>
<section class="town-index" id="towns">
 <h2>市町カルテ</h2>
 <div class="town-photos">${join(E,i=>link(city(i),`<img src="/images/cities/${I[i]}.webp" alt="" width="720" height="480"><span>${T[i]}</span>`))}</div>
</section>
${landBox(E,true)}
<details class="fold"><summary>家を買う前の6つの疑問</summary><section class="stories"><figure><img src="/images/cities/omaezaki.webp" alt="御前崎市の風景"><figcaption>御前崎市</figcaption></figure>
<div><h2>家を買う前に知りたいこと</h2>${join(spotlight,(id,i)=>link(path(A[id]),topics[i]))}</div></section></details>
<details class="fold"><summary>12分野の比較と住まい選びの手引き</summary><section class="directory"><h2>分野別の比較</h2>${groups.replaceAll("観点","項目")}</section>
<section class="directory guides"><h2>住まい選びの手引き</h2>${themesGrid}${link(contact,"土地・家の購入を相談する","inquiry")}</section></details>
<div class="local-head"><h2>遠州で過ごす週末</h2><a href="/weekend-events/">市町別の催し</a><a href="#albums">写真館と季節の特集</a></div>
<section id="weekend-events" data-weekend-events="enshu" data-planner>
<h2>遠州の週末イベント</h2><p class="scene-note">写真は過去の催しや会場の様子です。開催内容はイベント名から主催者の案内をご確認ください。</p><div data-weekend-list></div>
<p data-weekend-status></p>${link("/weekend-events/", "市町別の週末イベント一覧")}</section>
<section class="editor" id="local-column">
 <img src="/images/oishi-portrait.jpg" width="444" height="444" loading="lazy" alt="大石浩之">
 <div><p class="column-byline">地元の不動産屋・大石のひとこと</p><h2>書類には載らない「土地の記憶」</h2>
 編集・運営　<strong>大石浩之</strong>　磐田市の宅地建物取引士
 <blockquote cite="https://oishi-hiroyuki.org/profile"><p>不動産や介護の仕事では、家の来歴、地名の由来、地域の祭りや寺社とのつながりなど、書類には載らない「土地の記憶」に何度も出会います。入居者の方から昔の磐田の話を聞くこともあります。</p><p>そうした情報は、誰かが書き留めなければ消えていきます。調べられる公開資料と、現地で確かめたことを合わせて、後から誰でも読める形で残しておきたい。それが地域を記録している理由です。</p></blockquote>
 <a href="https://oishi-hiroyuki.org/profile">大石浩之の公式プロフィール「なぜ地域を記録しているのか」より ↗</a></div></section>
<section id="albums" class="stories"><figure><img src="/images/cities/morimachi.webp" alt="森町の風景"><figcaption>森町</figcaption></figure>
<div><h2>冬の遠州</h2>${link("/seasonal/2026-winter/hatsumode-hatsuuri-2027/", "初詣・初売り 2027") + link("/seasonal/2026-winter/waste-calendar/", "年末年始のごみ収集") + link("/seasonal/2026-winter/", "冬のお出かけ特集") + link("/photos/enshu-stations/", "遠州8市町の鉄道アルバム")}
<h3>懐かし写真館</h3><div class="places">${join(E, i=>link("https://" + I[i] + "alb.atawi.link/" + (i ? "" : "features/"), T[i]))}</div></div></section>
<section id="support-title" class="directory">${h("実家・空き家・介護の相談")}${grid(link("https://fudosan.atawi.link/?utm_source=enshu_lifehack&utm_medium=referral&utm_campaign=support_section#apply", "実家カルテを申し込む") + link("https://kaigo.atawi.link/visit/", "介護・住まいの見学相談") + link("https://shinchikubukken.atawi.link/", "新築分譲住宅を探す"))}</section>
<h3>市町別の暮らしナビ</h3><div class="places towns">${join(E, (i) => link("https://" + I[i] + ".enshu-lifehack.com/", '<span aria-hidden="true">' + emoji[i] + "</span>" + T[i]))}</div></div>`,
);
const scores = cats.map((k) => {
  const a = M.filter((m) => m.k === k && m.d !== "並");
  return E.map((i) => a.reduce((s, m) => s + m.s[i], 0) / a.length);
});
const bar = (n) =>
  '<div class="rail"><div style="width:' + n + '%"></div></div>';
const round = (n) => Number(n.toFixed(1));
function chart(v, format, dir = "高", raw = null, id = null) {
  const valid = v.filter(Number.isFinite), order = E.slice().sort(
      (a, b) => (v[a]===null)-(v[b]===null) || (v[b] - v[a]) * (dir === "低" ? -1 : 1),
    ),
    max = Math.max(...valid.map(Math.abs)),
    min = Math.min(...valid);
  const gap = Math.max(...valid) - min;
  return (
    (gap === 0
      ? tag("比較対象は同じ値")
      : gap <= max * 0.05
        ? tag("ほぼ横並び")
        : "") +
    join(
      order,
      (i) =>
        `<a class="row" href="${city(i)}"><b>${dir === "並" ? "" : order.findIndex((j) => v[j] === v[i]) + 1 + "位"}</b>${T[i]}${v[i]===null ? "<div></div>" : bar(gap && max ? (min < 0 ? (v[i] - min) / (gap || 1) : v[i] / max) * 100 : max ? 100 : 0)}<strong>${format(i)}${raw ? "<small>" + (id===197 ? "定員 " : [1,2,3,7,268].includes(id) ? "" : "元の値 ") + raw[i].toLocaleString("ja-JP") + ([1,2,3,7].includes(id) ? "円/㎡" : [197,268].includes(id) ? "人" : "") + "</small>" : ""}</strong></a>`,
    )
  );
}
const board = (m) => m.i === 65 ?
  panel(h("太陽光発電") + tag("2026年度　既存住宅・蓄電池と同時設置") +
    chart(m.v, i => m.v[i] === null ? "対象外" : m.v[i]+"万円", "並")) +
  panel(h("家庭用蓄電池") + tag("2026年度　既存住宅・太陽光と同時設置") +
    chart(m.battery, i => m.battery[i] === null ? "対象外" : m.battery[i]+"万円", "並")) :
  panel(
    tag(
      (m.d === "並" ? "参考・大きい順" : m.d === "低" ? "低い順" : "高い順") +
        "　／　" +
        m.year +
        "　" +
        (m.u === "—" ? "" : m.u),
    ) + chart(m.v, (i) => val(m, i), m.d, m.raw, m.i),
  );
const source = (m) => (m.url ? link(m.url, m.src) : m.src) + "　" + m.year;
const hazard =
  "<p>市町の数値だけで個別の土地の安全性は判断できません。" +
  link("https://disaportal.gsi.go.jp/", "国のハザードマップで住所を確認 →") +
  "</p>";
const back = panel(cta + "　" + link("/compare/", "2市町を比べる →"));
page("/ranking/", "12分野のランキング", findBox()+groups + back);
for (const k of cats) {
  let a = M.filter((m) => m.k === k),
    v = scores[k - 1],
    r = a.filter((m) => m.d !== "並");
  page(
    field(k),
    F[k] + "の比較",
    findBox()+panel(
      tag("分野別スコア・100点満点") + chart(v, (i) => round(v[i]) + "点"),
    ) +
      "<p>順位のある" +
      r.length +
      "観点を同じ重みで平均。" +
      link("/data/", "計算方法") +
      "</p>" +
      h("観点ごとの実数") +
      list(
        join(a, (m) =>
          link(path(m), m.t + tag(m.d === "並" ? "参考" : "順位")),
        ),
      ) +
      back,
    link("/ranking/", "分野一覧"),
  );
  for (const m of a) {
    const values=m.v.filter(Number.isFinite), range = Math.max(...values) - Math.min(...values);
    page(
      path(m),
      m.t,
      board(m) + ([1,11].includes(m.i)?landBox():"") +
        panel(
          ([51,65,67,140,274,276,325,363,378].includes(m.i)
            ? ""
            : "<b>最大と最小の差　" +
              Number(range.toFixed(2)).toLocaleString("ja-JP") +
              (m.u === "%"
                ? "ポイント"
                : m.u === "—" || m.u === "震度" || m.u === "歳年度末"
                  ? ""
                  : m.u) +
              "</b>") +
            "<p>" +
            m.note +
            "</p>" +
            (m.details ? h("市町別の条件と出典") + join(E,i=>"<p><b>"+link(m.refs[i],T[i]+" ↗")+"　"+val(m,i)+"</b><br>"+m.details[i]+"</p>") : "") +
            (m.links ? join(m.links, ([name,url])=>link(url,name)+"　") : "") +
            (k === 3 ? hazard : "") +
            "<p>住まい選びのポイント　" +
            guidance[k] +
            "</p><p>出典　" +
            source(m) +
            (m.i === 268 ? "<br>日本医師会 地域医療情報システム（社人研推計）<br>" + join([1,2,3,4,5,6,7], i => link("https://jmap.jp/cities/detail/city/" + [0,22211,22213,22216,22221,22223,22224,22461][i] + (i===5 ? "" : "?pref_id=22"), T[i]) + "　") : "") +
            (m.i === 137 ? "<br>" + link("https://www.city.hamamatsu.shizuoka.jp/documents/176577/93shingi123656marked.pdf", "浜松市の保育所数（5頁）") + " ／ " + link("https://www.e-stat.go.jp/stat-search/file-download?statInfId=000032148557&fileKind=0","年齢別人口") : "") +
            (m.i === 209 ? "<br>" + link("https://www.e-stat.go.jp/stat-search/file-download?statInfId=000040032864&fileKind=0", "森町の小売業計（表2）") : "") +
            (m.i === 524 ? "<br>" + link("https://www.e-stat.go.jp/stat-search/file-download?statInfId=000031865669&fileKind=0", "2018年の空き家数") : "") +
            (m.i === 188 ? "<br>" + link("https://www.pref.shizuoka.jp/_res/projects/default_project/_page_/001/023/838/0102-01.pdf", "保健所別の病床数") : "") +
            "</p>" +
            link("/data/", "集計条件・更新記録 →"),
        ) +
        h("同じ分野で比べる") +
        grid(
          join(
            a.filter((x) => x !== m),
            (x) => metric(x.i),
          ),
        ) +
        back,
      link(field(k), F[k]),
    );
  }
}
for (const [slug, t, tip, arr] of themes)
  page(
    "/theme/" + slug + "/",
    t,
    h(A[arr[0]].t) +
      board(A[arr[0]]) + (slug==="land"?landBox():"") +
      "<p>" +
      tip +
      "</p>" +
      (slug === "tsunami" ? hazard : "") +
      list(join(arr, metric)) +
      back,
    link("/theme/", "目的別"),
  );
page("/theme/", "目的別の選び方", themesGrid + back);
function facts(i, j) {
  return (
    h("分野別の実数") +
    join(
      cats,
      (k) =>
        "<details><summary>" +
        F[k] +
        "</summary>" +
        list(
          join(
            M.filter((m) => m.k === k),
            (m) =>
              link(
                path(m),
                m.t +
                  tag(
                    T[i] +
                      " " +
                      val(m, i) +
                      (j == null ? "" : " ／ " + T[j] + " " + val(m, j)) +
                      "　(" +
                      m.year +
                      ")",
                  ),
              ),
          ),
        ) +
        "</details>",
    )
  );
}
const allPairs = [];
const ranked = M.filter((m) => m.d !== "並");
for (const i of E) {
  const a = ranked.slice().sort((a, b) => b.s[i] - a.s[i]);
  const show = (l) =>
    list(
      join(l, (m) =>
        link(
          path(m),
          m.t +
            tag(
              val(m, i) +
                "　" +
                (1 + m.s.filter((v) => v > m.s[i]).length) +
                "位",
            ),
        ),
      ),
    );
  page(
    city(i),
    T[i] + "の市町カルテ",
    localView(i)+findBox(I[i])+panel(
      '<div class="profile"><img src="/images/cities/' +
        I[i] +
        '.webp" alt="' +
        T[i] +
        'の風景"><div>' +
        tag("12分野のスコア　／　100点満点") +
        join(cats, (k) =>
          link(
            field(k),
            F[k] +
              bar(scores[k - 1][i]) +
              "<b>" +
              round(scores[k - 1][i]) +
              "</b>",
            "axis",
          ),
        ) +
        "</div></div>",
    ) +
      panel(
        h("住まい選びのポイント") +
          "<p>" +
          tips[i] +
          "</p>" +
          (!i
            ? "<p>参考・2024年住民基本台帳人口　中央区604,410人、浜名区154,669人、天竜区24,845人。" +
              link(excel(463584), "総務省 市区町村のすがた A") +
              "</p>"
            : "") +
          link(
            "https://" + I[i] + ".enshu-lifehack.com/",
            "暮らしの手続きはこちら →",
          ),
      ) +
      landBox([i]) + h("スコアが高い10項目") +
      show(a.slice(0, 10)) +
      h("スコアが低い10項目") +
      show(a.slice(-10).reverse()) +
      facts(i) +
      h("ほかの市町と比較") +
      grid(
        join(
          E.filter((j) => i !== j),
          (j) => link(pair(i, j), T[j] + "と比べる"),
        ),
      ) +
      panel(consult) +
      read("credits.html"),
    "市町カルテ",
  );
  for (const j of E.filter((j) => j > i)) {
    const title = T[i] + " vs " + T[j],
      delta = (m) => Math.abs(m.s[i] - m.s[j]);
    allPairs.push(link(pair(i, j), title));
    page(
      pair(i, j),
      title,
      `<div class="paths">${link("/school/?cities="+I[i]+","+I[j],"通学区域と朝の通勤") + link("/search/?cities="+I[i]+","+I[j]+"&view=land&tool=geo","2市町の地図") + link("/search/?cities="+I[i]+","+I[j]+"&tool=cost","総額を比較") + link("/search/?cities="+I[i]+","+I[j]+"&tool=sale","物件と相談")}</div>` +findBox(I[i]+","+I[j])+panel(
        '<div class="duo">' +
          link(city(i), T[i]) +
          tag("分野別スコア") +
          link(city(j), T[j]) +
          "</div>" +
          join(cats, (k) => {
            let x = round(scores[k - 1][i]),
              y = round(scores[k - 1][j]);
            return link(
              field(k),
              '<b class="' +
                (x > y ? "win" : "") +
                '">' +
                x +
                "</b>" +
                bar(x) +
                "<span>" +
                F[k] +
                "</span>" +
                bar(y) +
                '<b class="' +
                (y > x ? "win" : "") +
                '">' +
                y +
                "</b>",
              "battle",
            );
          }),
      ) +
        "<p>各分野100点満点。点数の背景が薄緑の側が優位です。" +
        link("/data/", "計算方法") +
        "</p>" +
        landBox([i,j]) + h("差が大きい観点") +
        list(
          join(
            ranked
              .slice()
              .sort((a, b) => delta(b) - delta(a))
              .slice(0, 10),
            (m) =>
              link(
                path(m),
                m.t +
                  tag(T[i] + " " + val(m, i) + " ／ " + T[j] + " " + val(m, j)),
              ),
          ),
        ) +
        facts(i, j) +
        pick +
        panel(consult),
      link("/compare/", "2市町比較"),
    );
  }
}
function excel(n) {
  return (
    "https://www.e-stat.go.jp/stat-search/file-download?statInfId=000040" +
    n +
    "&fileKind=0"
  );
}
page("/compare/", "2市町を比較", findBox()+pick + grid(allPairs.join("")));
page(
  "/shindan/",
  "遠州8市町の相性診断",
  '<section id="quiz" class="panel" aria-live="polite"><noscript>診断にはJavaScriptを有効にしてください。</noscript></section><p>登録不要。回答は端末内で計算し、サイトには保存しません。' +
    link("/data/", "診断の仕組み") +
    "</p>",
);
save(
  "/quiz.json",
  JSON.stringify({
    M: M.map(({ i, k, t, v, d, u }) => ({ i, k, t, v, d, u })),
    Q,
    contact,
  }),
);
const rules = [
  "土地は住宅地の平均坪単価×6、戸建ては建物付き取引総額×6。土地のみ加入金と新築補助、戸建てのみ中古補助を各×6。賃貸用は平均坪単価×2、人口に2加算。",
  "価格の重みは9・3・0。",
  "税・料金・補助は3・1・0。人口あたりの税収は採点対象外。",
  "津波・揺れ・ライフラインは災害7。津波を選んだ場合は沿岸6市のみ津波高×20（菊川市・森町は他の災害指標で計算）、揺れは震度7面積・液状化×12と全壊・死者×6、ライフラインは断水・停電・避難×6。がけと指定なしは0。区域数に優劣を付けず、がけは参考情報を表示。",
  "子育て0・6・7・6・0、教育0・1・1・3・1。予定・未就学は保育料2項目×6、小中学生は小児科×6。",
  "医療・介護9・3・0。",
  "暮らし5・5・1・2。買い物は小売2分類・飲食店×6、安全は人身事故×6。公園選択時のみ自然6、面積×4。",
  "人口2・1・3、行政1・2・1。",
  "気にする場合のみ築年・太陽光・窓を使用。戸建ては築年×3。",
  "目的地ありは通勤8、指定先×16と最寄り新幹線駅・ICを使用。磐田は磐田駅を代表点とする。ほかは通勤0。仕事は市町内で探す場合4、ほか1。",
];
page(
  "/data/",
  "出典と計算方法",
  findBox()+h("比較検索の追加資料")+`<p>基本${M.length}項目に、統計表の年齢・家族構成・業種・通勤先などの内訳${details.rows.length}項目を加え、計${total}項目。内訳には総数とその一部が含まれます。足し合わせることはできません。追加分は診断と順位の計算には含めません。</p>
  <p>国勢調査（2020年）と経済センサス（2021年）の8市町分を抽出。人数・世帯数・事業所数の「−」は該当なしとして0件に換算。秘匿値を含む行、値の並びが同じ行、正の数が5市町未満の行は追加していません。地価は国土交通省の国土数値情報を加工し、調査ごとに掲載しています。</p>
  <ul>${join(Object.values(details.sources),([title,url])=>'<li>'+link(url,title+'（Excel）')+'</li>')}</ul>` +
  panel(
    h("2027年1月2日　比較データ更新") +
      "<p>8市町 × " +
      M.length +
      "基本項目。順位を付けるのは" +
      ranked.length +
      "観点です。公的統計の原表と、遠州ライフハックの調査集計を使用。「集計」は2027年1月2日版の調査資料からの転記値で、原表の再確認が済んでいないものを含みます。料金・補助は契約前に自治体の最新条件をご確認ください。</p><p>" +
      price +
      "</p><p>高いほどよい場合は（値−最小）÷（最大−最小）×100。低いほどよい場合は100から引きます。全て同値なら50点。同値は同順位、差が最大絶対値の5%以内なら「ほぼ横並び」。負数を含む棒は最小を起点に表示。分野別は各観点の単純平均。カードの上位・下位と対決の差は0〜100点に換算した後で判定します。参考値は対象外です。</p><p>診断は下表の倍率で分野内の加重平均を取り、さらに分野ごとの重みで加重平均します。倍率の指定がない項目は1倍。使用項目が3未満の分野の重みは上限5。例外として、通勤の選択先は短い順、津波を選んだ場合の沿岸6市の津波高は低い順に得点化します。対象外は0として扱わず、差の計算からも除きます。全体の固定順位は設けません。</p>",
  ) +
    h("更新記録")+panel("2027年1月2日　100観点で公開後、住宅地の平均坪単価と広さ別の試算を追加。土地の取引総額は参考表示に変更。<br>同日　着工戸数、用途地域、下水道、人口、医療など27観点を追加（133観点）。<br>同日　持ち家の広さ、税率、通勤先、居住期間など20観点を追加（153観点）。<br>同日　駅数、学童、介護、犯罪認知件数など16観点を追加（169観点）。<br>同日　保育施設、病床、持ち家率、立地適正化計画、フラット35を追加（174観点）。<br>同日　土地取引、農地転用、自然公園、防災区域、高齢世帯の9観点を追加（183観点）。<br>同日　地籍調査の進捗率、2050年の推計人口を追加（185観点）。<br>同日　津波到達時間・将来負担比率を追加（187観点）。対象外の市町を明記。<br>同日　浄化槽、太陽光・蓄電池、空き家の解体補助、老健の入所定員を追加（191観点）。")+h("診断の重み") +
    panel(
      join(
        Q,
        ([q, o], i) =>
          "<p><b>" +
          (i + 1) +
          "　" +
          q +
          "</b><br>" +
          o +
          "<br>" +
          rules[i] +
          "</p>",
      ),
    ) +
    h("年度と出典") +
    join(
      cats,
      (k) =>
        "<details><summary>" +
        F[k] +
        "</summary>" +
        join(
          M.filter((m) => m.k === k),
          (m) => "<p>" + metric(m.i) + "<br>" + source(m) + "</p>",
        ) +
        "</details>",
    ) +
    h("未掲載のデータ") +
    "<p>車の所要時間、洪水の浸水想定、コンビニ・大型店、気候、中学校給食費、学童利用料などは統一条件での比較を見送っています。</p>" + (pending.length ? "<details><summary>8市町の照合待ち（" +
    pending.length +
    "観点）</summary>" +
    pending.map((m) => m.t).join("、") +
    "</details>" : ""),
);

page("/search/","条件で探す・市町を比べる",
 `<link rel="stylesheet" href="/search/search.css">
 <div id="finder"><p>比較${total}項目と住宅地の地価${details.land.length}件を読み込んでいます。</p></div>
 <noscript>この検索にはJavaScriptが必要です。${link("/ranking/","分野別の一覧を見る")}</noscript>
 <link rel="stylesheet" href="/search/leaflet.css"><script defer src="/search/leaflet.js"></script><script type="module" src="/search/search.js?v=3"></script>`,
 "遠州8市町","市町・予算・敷地面積・駅名で住宅地を検索。"+total+"項目を横断し、通勤・子育て・住宅事情を表で比べられます。");
page(eveningPath, "磐田市と袋井市、夕方5時半に仕事を終えて、子どものお迎えと買い物を済ませたら、何時に家に帰れるだろう？",
  `<article class="evening-story">${read("iwata-fukuroi-evening.html")}</article>`,
  "比較ブログ　第1回", "夕飯はカレーにしよう。磐田市と袋井市の放課後児童クラブを手がかりに、火曜日の帰り道を考えます。");
const places=load(pub+'/search/places');
places.schools=load(pub+'/school/areas').schools.filter(x=>x[4]).map(([i,k,n,a,xy])=>[...xy,n,k,i]);
save('/search/places.json',JSON.stringify(places));
page('/school/', '通学区域と朝の通勤時間を比べる', read('school.html'), '学校と通勤');
let xml = read(pub + "/sitemap.xml")
  .split("<!-- comparison -->")[0]
  .split("</urlset>")[0]
  .trimEnd();
save(
  "/sitemap.xml",
  xml +
    "\n<!-- comparison -->\n" +
    join(
      pages.slice(1).sort(),
      (u) => "<url><loc>" + site + u + "</loc></url>\n",
    ) +
    "</urlset>\n",
);
console.log(M.length, ranked.length, pages.length);
