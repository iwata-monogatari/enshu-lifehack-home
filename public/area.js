for(const box of document.querySelectorAll('.parcel')){
 const select=box.querySelector('[data-area]')
 function update(){
 const size=Number(select.value)
 for(const el of box.querySelectorAll('[data-yen]')){
 el.textContent=Math.round(Number(el.dataset.yen)*size/3025).toLocaleString('ja-JP')+'万円'
 el.parentNode.querySelector('i').textContent=size+'坪'
 }
 }
 select.addEventListener('change',update)
 window.addEventListener('pageshow',update)
 update()
}
