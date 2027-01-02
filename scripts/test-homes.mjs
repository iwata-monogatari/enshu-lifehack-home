import {selectHomes, homesResponse, monthlyPayment} from '../src/homes.mjs';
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
assert.equal(monthlyPayment(25500000),78077);
assert.equal(monthlyPayment(20500000),62768);
assert.equal(monthlyPayment(24990000),76515);
const [full]=selectHomes([{...p,parking:2,companyListingDate:now,nearbyPrimary:{name:'テスト小学校',distance:'771ｍ（10分）'},rooms:[{kind:'室内',label:'居間',url:'/api/media/'+id+'/gallery-123'}]}],now).iwata;
assert.equal(full.parking,2);
assert.equal(full.school,'テスト小学校 771m');
assert.equal(full.room.label,'居間');
assert.equal(full.listed,now);
const [bare]=selectHomes([{...p,companyListingDate:'2099-01-01',rooms:[{kind:'室内',url:'https://example.org/'}]}],now).iwata;
assert.equal(bare.listed,null);
assert.equal(bare.room,null);
assert.equal(bare.parking,null);
assert.equal(bare.school,null);
const request=new Request('https://enshu-lifehack.com/api/enshu-homes');
globalThis.fetch=async()=>Response.json({properties:[]});
const result=await homesResponse(request);
assert.equal(result.status,200);
assert.equal(result.headers.get("Cache-Control"),"no-store");
globalThis.fetch=async()=>new Response('',{status:500});
assert.equal((await homesResponse(request)).status,503);
console.log('PASS catalogue filters, duplicate, expiry and upstream failure');
