import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=f=>readFileSync(new URL("../../public/"+f,import.meta.url),"utf8");
const {main,rows,sources,land}=JSON.parse(read("search/data.json"));
assert.equal(main.length,191);
assert.ok(rows.length+main.length>=1910);
const ids=new Set(), vectors=new Set(main.map(m=>JSON.stringify(m.v)));
for(const [id,tag,title,unit,v] of rows){
 assert.ok(!ids.has(id)&&tag&&title&&unit,id);
 assert.ok(sources[id.split("-")[0]][1].startsWith("https://www.e-stat.go.jp/"));
 assert.ok(v.length===8&&v.every(x=>Number.isInteger(x)&&x>=0),id);
 assert.ok(!vectors.has(JSON.stringify(v)),title);
 ids.add(id);vectors.add(JSON.stringify(v));
}
for(const [city,month,addr,station,distance,area,width,desc,history] of land){
 assert.ok(city>=0&&city<8&&[1,7].includes(month)&&addr&&station&&area>0&&distance>0);
 assert.ok(history.length===11&&history[0]>0&&history.every(Number.isFinite));
}
for(let i=0;i<8;i++)for(const m of [1,7])assert.ok(land.some(p=>p[0]===i&&p[1]===m));
assert.deepEqual(rows.find(r=>r[0]==="32222185-22211")[4],[19702,45978,3067,7940,220,145,462,1197]);
assert.ok(read("index.html").includes('action="/search/"'));
assert.ok(read("sitemap.xml").includes("enshu-lifehack.com/search/"));
console.log({basic:main.length,added:rows.length,total:main.length+rows.length,land:land.length});
const {coords,schools}=JSON.parse(read("search/places.json"));
assert.equal(coords.length,land.length);
for (const [y,x] of [...coords,...schools]){
 assert.ok(y>34&&y<36&&x>137&&x<139);
}
const area=JSON.parse(read('school/areas.json'));
assert.equal(area.schools.filter(x=>x[1].endsWith('学校')).length,273);
assert.deepEqual(schools,area.schools.filter(x=>x[4]).map(([i,k,n,a,xy])=>[...xy,n,k,i]));
assert.ok(schools.length>=476);
assert.deepEqual(area.zones.map(a=>a.length),[633,30,21,16,6,7,13,5]);
area.zones.forEach((rows,i)=>rows.forEach(([areaName,b,c])=>{
 assert.ok(areaName && (b||c));
 for(const n of [b,c])if(n)assert.ok(area.schools.some(x=>x[0]===i&&x[2].endsWith('立'+n)),n);
}));
const {interpret}=await import("../../public/search/planner.js");
assert.ok(interpret("子育て 通勤").focus.includes("155"));
assert.deepEqual(interpret("夫は浜松駅勤務、妻は磐田市勤務").work,[0,1]);
assert.equal(interpret("津波").wave,true);
