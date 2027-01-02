import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import worker from "../src/weekend-worker.mjs";
const p=JSON.parse(await readFile(new URL("../public/weekend-events-data.json",import.meta.url)));
const japan=n=>{const t=new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Tokyo"});return new Date(Date.parse(t+"T00:00:00Z")+86400000*n).toISOString().slice(0,10)};
const stamp=new Date().toISOString();
for(const r of Object.values(p.regions)){r.checkedAt=stamp;r.events=[];}
const dow=new Date(japan(0)+"T00:00:00Z").getUTCDay(), n=dow===0?0:6-dow;
p.regions.iwata.events=[{title:"安全 <script>",start:japan(n),end:japan(n),url:"https://example.org/event",checkedAt:stamp,status:"scheduled"},{title:"CANCELLED-ID",start:japan(n),end:japan(n),url:"https://example.org/event",checkedAt:stamp,status:"cancelled"},{title:"ELAPSED-ID",start:japan(n),end:japan(n),url:"https://example.org/event",checkedAt:stamp,status:"scheduled",endsAt:new Date(Date.now()-10000).toISOString()},{title:"STALE-ID",start:japan(n),end:japan(n),url:"https://example.org/event",checkedAt:"2000-01-01T00:00:00Z",status:"scheduled"}];
const env={ASSETS:{fetch:async r=>new URL(r.url).pathname==="/weekend-events-data.json"?Response.json(p):new Response("unrelated")}};
globalThis.fetch=async()=>Response.json(p); // mocked fixed public source, no outbound calls
const req=(p,m="GET")=>new Request("https://enshu-lifehack.com"+p,{method:m});
let result=await worker.fetch(req("/weekend-events/"),env);
assert.equal(result.headers.get("X-Weekend-Source"),"repository");
const body=await result.text();
const tracker="<script defer src=\"https://fujigaoka-analytics-worker.hiroyukio0122.workers.dev/tracker.js\" data-site=\"enshu-lifehack\" data-fujigaoka-analytics=\"true\"></script>";
const aiseoBlock="<!-- AISEO:START --><script type=\"application/ld+json\">{\"@context\":\"https://schema.org\",\"@graph\":[{\"@type\":\"WebPage\",\"@id\":\"https://enshu-lifehack.com/weekend-events/#webpage\",\"url\":\"https://enshu-lifehack.com/weekend-events/\",\"name\":\"遠州の今週末のイベント｜8市町の公式情報\",\"inLanguage\":\"ja\",\"isPartOf\":{\"@type\":\"WebSite\",\"@id\":\"https://enshu-lifehack.com/#website\",\"url\":\"https://enshu-lifehack.com/\",\"name\":\"遠州ライフハック\"},\"description\":\"森町・磐田・袋井・掛川・浜松・菊川・御前崎・湖西の週末イベント。日程・会場と主催者の公式情報を確認できます。\",\"publisher\":{\"@type\":\"Organization\",\"@id\":\"https://enshu-lifehack.com/#organization\",\"name\":\"富士ヶ丘サービス株式会社\"}}]}</script><!-- AISEO:END -->";
const checkMetadata=html=>{
  assert.equal(html.split(aiseoBlock).length-1,1,"Preserve exact AISEO block on every HTML route");
  assert.equal((html.match(/<!-- AISEO:START -->/g)||[]).length,1);
  const payload=JSON.parse(aiseoBlock.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(payload['@graph'].filter(x=>x['@type']==='WebPage').length,1);
  assert.equal(payload['@graph'][0].url,'https://enshu-lifehack.com/weekend-events/');
};
const checkTracker=html=>assert.equal(html.split(tracker).length-1,1);
checkTracker(body);checkMetadata(body);
const generatedHTML=await readFile(new URL("../public/weekend-events/index.html",import.meta.url),"utf8");
checkTracker(generatedHTML);checkMetadata(generatedHTML);
assert.equal((body.match(/data-weekend-events=/g)||[]).length,8);
assert.match(body,/安全 &lt;script&gt;/);assert.doesNotMatch(body,/CANCELLED-ID|ELAPSED-ID|STALE-ID/);
result=await worker.fetch(req("/weekend-events-data.json"),env);assert.equal(result.headers.get("Access-Control-Allow-Origin"),"*");
assert.equal((await worker.fetch(req("/weekend-events/","HEAD"),env)).body,null);
assert.equal(await (await worker.fetch(req("/existing"),env)).text(),"unrelated");
const earlier=structuredClone(p);
earlier.regions.enshu.checkedAt=new Date(Date.parse(p.regions.enshu.checkedAt)-60000).toISOString();
globalThis.fetch=async()=>Response.json(earlier);
const refreshed=await worker.fetch(req("/weekend-events-data.json"),env);
assert.equal((await refreshed.json()).regions.enshu.checkedAt,p.regions.enshu.checkedAt);
assert.equal(refreshed.headers.get("X-Weekend-Upstream"),"older-repository");
globalThis.fetch=async()=>new Response("bad",{status:500});
result=await worker.fetch(req("/weekend-events/"),env);assert.equal(result.headers.get("X-Weekend-Source"),"backup");{const output=await result.text();checkTracker(output);checkMetadata(output);}
p.regions.enshu.checkedAt="2000-01-01T00:00:00Z";
assert.equal((await worker.fetch(req("/weekend-events-data.json"),env)).status,503);
result=await worker.fetch(req("/weekend-events/"),env);assert.equal(result.headers.get("X-Weekend-Source"),"browser");{const output=await result.text();checkTracker(output);checkMetadata(output);}
console.log("PASS eight regions, HTML escaping, cancelled/elapsed/stale exclusions, JSON CORS, HEAD, unrelated, backup, expiry");


// Fixed-date regression fixtures independent of the daily event file.
// Keeping the specific historical closure case stable avoids breaking the next daily update.
const freshSource={schema:1,regions:Object.fromEntries(Object.keys(p.regions).map(k=>[k,{checkedAt:stamp,events:[]}]))};
const fixtures=[
  ["iwata","花房さくら木彫ねこ展","磐田市香りの博物館","2026-10-10","2027-01-11"],
  ["iwata","2027新春展","磐田市新造形創造館","2026-12-05","2027-01-31"],
  ["fukuroi","浅羽中学校2年生 絵本作品展","浅羽図書館 展示コーナー前","2026-12-24","2027-02-11"],
  ["kakegawa","日本三大古布「葛布」展","掛川市立中央図書館","2026-12-17","2027-01-13"],
  ["hamamatsu","触感ラボ","浜松科学館 ギャラリースペース","2026-12-19","2027-01-06"],
  ["hamamatsu","UNRELATED-OPEN","別会場","2027-01-02","2027-01-03"]
];
for(const [region,title,venue,start,end] of fixtures){
  const record={title,venue,start,end,url:"https://example.org/verified-fixture",checkedAt:stamp,status:"scheduled"};
  freshSource.regions[region].events.push(record);
  freshSource.regions.enshu.events.push(record);
}
const workerCode=await readFile(new URL("../src/weekend-worker.mjs",import.meta.url),"utf8");
const clientCode=await readFile(new URL("../public/weekend-events.js",import.meta.url),"utf8");
const closureBlock=code=>code.match(/const closedVenueDates = new Map\([\s\S]+?return \{days, excluded\};\n\}/)?.[0];
assert.ok(closureBlock(workerCode));
assert.equal(closureBlock(clientCode),closureBlock(workerCode),"Server/client closure rule must remain identical");
const previousDate=globalThis.Date;
const fixedClock=value=>{
  const t=previousDate.parse(value);
  globalThis.Date=class extends previousDate {
    constructor(...args){super(...(args.length?args:[t]));}
    static now(){return t;}
  };
};
async function renderAt(when) {
  fixedClock(when);
  const data=structuredClone(freshSource);
  for(const region of Object.values(data.regions)){
    region.checkedAt=new Date().toISOString();
    for(const event of region.events)event.checkedAt=region.checkedAt;
  }
  globalThis.fetch=async()=>Response.json(data);
  return (await worker.fetch(req("/weekend-events/"),env)).text();
}
const sections=html=>Object.fromEntries([...html.matchAll(/<section id="([^"]+)"[\s\S]*?<\/section>/g)].map(m=>[m[1],m[0]]));
const nextPart=html=>html.split("<strong>次の週末")[1]??"";
const currentPart=html=>html.split("<strong>次の週末")[0];
try {
  let byArea=sections(await renderAt("2026-12-27T12:00:00+09:00"));
  assert.match(currentPart(byArea.iwata),/2027新春展/);
  assert.doesNotMatch(nextPart(byArea.iwata),/2027新春展/);
  assert.match(nextPart(byArea.iwata),/花房さくら木彫ねこ展[\s\S]*?この週末の開催日：1月3日/);
  assert.match(currentPart(byArea.fukuroi),/浅羽中学校2年生 絵本作品展/);
  assert.doesNotMatch(nextPart(byArea.fukuroi),/浅羽中学校2年生 絵本作品展/);
  assert.match(currentPart(byArea.kakegawa),/日本三大古布「葛布」展/);
  assert.doesNotMatch(nextPart(byArea.kakegawa),/日本三大古布「葛布」展/);
  assert.match(currentPart(byArea.hamamatsu),/触感ラボ/);
  assert.doesNotMatch(nextPart(byArea.hamamatsu),/触感ラボ/);
  byArea=sections(await renderAt("2027-01-02T09:00:00+09:00"));
  assert.match(currentPart(byArea.iwata),/この週末の開催日：1月3日/);
  assert.doesNotMatch(currentPart(byArea.iwata),/2027新春展/);
  assert.doesNotMatch(currentPart(byArea.fukuroi),/浅羽中学校2年生 絵本作品展/);
  assert.doesNotMatch(currentPart(byArea.kakegawa),/日本三大古布「葛布」展/);
  assert.doesNotMatch(currentPart(byArea.hamamatsu),/触感ラボ/);
  assert.match(currentPart(byArea.hamamatsu),/UNRELATED-OPEN/);
  byArea=sections(await renderAt("2027-01-09T09:00:00+09:00"));
  assert.match(currentPart(byArea.iwata),/2027新春展/);
  assert.match(currentPart(byArea.fukuroi),/浅羽中学校2年生 絵本作品展/);
  assert.match(currentPart(byArea.kakegawa),/日本三大古布「葛布」展/);
  assert.doesNotMatch(currentPart(byArea.hamamatsu),/触感ラボ/); // event ended Jan 6
} finally {globalThis.Date=previousDate;}
const staticFallback=await readFile(new URL("../public/weekend-events/index.html",import.meta.url),"utf8");
assert.equal((staticFallback.match(/<ul data-weekend-list><\/ul>/g)||[]).length,8);
assert.doesNotMatch(staticFallback,/11月28日|12月5日|この週末の開催日/);
assert.match(staticFallback,/最新の開催日は確認中です/);
console.log("PASS December 27 / January 2 / January 9 fixed date fixtures; five closure checks, reopening, client-server parity and neutral fallback");

console.log("PASS exact AISEO JSON-LD in static, repository, backup and browser-fallback HTML; tracker preserved");
