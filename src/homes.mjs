// Read only the public catalogue. Never keep expired or unconfirmed ads as fallback.
const areas = {hamamatsu:'浜松市',iwata:'磐田市',fukuroi:'袋井市',kakegawa:'掛川市',kosai:'湖西市',omaezaki:'御前崎市',kikugawa:'菊川市',morimachi:'森町'};
const iso = d => typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d) &&
  Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
const text = s => typeof s==='string' && s.trim().length && s.length<=60;
export function monthlyPayment(price) {
  const r=0.015/12;
  return Math.round(price*r / -Math.expm1(-420*Math.log1p(r)));
}
function extras(p,today){
  const room=Array.isArray(p.rooms) && p.rooms.find(i=>i?.kind==='室内' && typeof i.url==='string' &&
    i.url.startsWith('/api/media/'+p.id+'/') && /^gallery-[a-zA-Z0-9_-]+$/.test(i.url.split('/').at(-1)) && i.url.split('/').length===5);
  const school=p.nearbyPrimary;
  const meters=typeof school?.distance==='string' && school.distance.normalize('NFKC').match(/^([0-9,]+)\s*m(?:\s*\(|$)/i);
  const parking=Number.isInteger(p.parking)&&p.parking>0&&p.parking<=20?p.parking:null;
  return {
    monthly:monthlyPayment(p.priceYen),
    room:room?{url:room.url,label:text(room.label)?room.label:'室内'}:null,
    listed:iso(p.companyListingDate)&&p.companyListingDate<=today?p.companyListingDate:null,
    school:meters&&text(school.name)?school.name+' '+meters[1]+'m':null,
    parking, parkingNote:parking&&text(p.parkingNote)?p.parkingNote:null
  };
}
export function selectHomes(rows, today) {
  const grouped = Object.fromEntries(Object.keys(areas).map(k=>[k,[]]));
  for(const p of rows) {
    if (!p || p.saleStatus!=='selling' || p.propertyType!=='new_house' || p.bookable!==true ||
        !/^u-[a-f0-9]{24}$/.test(p.id) || !iso(p.saleConfirmedAt) || p.saleConfirmedAt>today ||
        !iso(p.validUntil) || p.validUntil<today || !iso(p.checkedAt) || p.checkedAt>today ||
        !Number.isSafeInteger(p.priceYen) || p.priceYen<=0 || !text(p.plan) ||
        !text(p.town) || !text(p.unit) || !Array.isArray(p.images)) continue;
    const city = Object.keys(areas).find(k=>areas[k]===p.city ||
      (k==='hamamatsu' && /^浜松市(中央|浜名|天竜)区$/.test(p.city)));
    if (!city || grouped[city].some(x=>x.id===p.id)) continue;
    const image=p.images.find(i=>i && ['外観写真','外観'].includes(i.kind) &&
      typeof i.url==='string' && i.url.startsWith('/api/media/'+p.id+'/') && /^[a-zA-Z0-9_-]+$/.test(i.url.split('/').at(-1)) &&
      i.url.split('/').length===5);
    if (!image) continue;
    grouped[city].push({id:p.id,address:p.city+' '+p.town,unit:p.unit,plan:p.plan,
      ...extras(p,today),price:p.priceYen,photo:image.url,confirmed:p.saleConfirmedAt,until:p.validUntil});
  }
  for(const k of Object.keys(grouped)){
    const seen=new Set();
    grouped[k]=grouped[k].sort((a,b)=>b.confirmed.localeCompare(a.confirmed)||Number(!!b.room)-Number(!!a.room)||a.price-b.price)
      .filter(p=>!seen.has(p.address)&&seen.add(p.address)).slice(0,6);
  }
  return grouped;
}
export async function homesResponse(request) {
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  if(request.method!=='GET') return new Response(null,{status:405,headers});
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),8500);
  let stage='fetch';
  try {
    const res=await fetch('https://tateuri.atawi.link/api/properties',{
      headers:{Accept:'application/json','User-Agent':'Enshu-Lifehack-Homes/1.0'},signal:controller.signal});
    stage='upstream-'+res.status;
    if (!res.ok) throw Error('catalogue unavailable');
    stage='json';
    const {properties}=await res.json();
    if (!Array.isArray(properties)) throw Error('invalid catalogue');
    stage='select';
    const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
    return Response.json({today,areas:selectHomes(properties,today)},{headers});
  } catch (error) {
    headers['X-Homes-Status']=stage+'-'+(controller.signal.aborted?'timeout':error instanceof TypeError?'type':'failed');
    return Response.json({areas:{}},{status:503,headers});
  } finally { clearTimeout(timeout); }
}
