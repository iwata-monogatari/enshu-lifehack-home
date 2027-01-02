import {selectHomes, homesResponse} from '../src/homes.mjs';
import assert from 'node:assert/strict';
const now='2027-01-02';
const id='u-'+'a'.repeat(24);
const p={id,city:'磐田市',town:'見付',unit:'1',priceYen:30000000,plan:'4LDK',bookable:true,
  saleConfirmedAt:now,checkedAt:now,validUntil:now,propertyType:'new_house',saleStatus:'selling',
  images:[{kind:'外観写真',url:'/api/media/'+id+'/official-image'}]};
for(const patch of [{bookable:false},{saleStatus:"sold"},{propertyType:"unused_house"},{city:"静岡市"},{priceYen:0},{validUntil:"2000-01-01"},{saleConfirmedAt:"2099-01-01"},{images:[{kind:"外観",url:"https://example.com/"}]},{images:[]},{images:[{...p.images[0],kind:'完成予想パース'}]},{checkedAt:'invalid'}]){
 assert.equal(selectHomes([{...p,...patch}],now).iwata.length,0);
}
assert.equal(selectHomes([p,p],now).iwata.length,1);
const request=new Request('https://enshu-lifehack.com/api/enshu-homes');
globalThis.fetch=async()=>Response.json({properties:[]});
const result=await homesResponse(request);
assert.equal(result.status,200);
assert.equal(result.headers.get("Cache-Control"),"no-store");
globalThis.fetch=async()=>new Response('',{status:500});
assert.equal((await homesResponse(request)).status,503);
console.log('PASS catalogue filters, duplicate, expiry and upstream failure');
