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
for (const box of document.querySelectorAll('.plot')) {
  const control = box.querySelector('[data-area]')
  const buttons = box.querySelectorAll('[data-step]')
  function update() {
    const n = Number(control.value)
    const metric = '約' + Math.round(n * 400 / 121) + '㎡'
    control.setAttribute('aria-valuetext', n + '坪、' + metric)
    box.querySelector('output b').textContent = n
    box.querySelector('output span').textContent = metric
    box.querySelector('[data-size]').textContent = n + '坪'
    for (const el of box.querySelectorAll('[data-yen]')) {
      el.textContent = Math.round(Number(el.dataset.yen) * n / 3025).toLocaleString('ja-JP') + '万円'
    }
    buttons[0].disabled = n <= Number(control.min)
    buttons[1].disabled = n >= Number(control.max)
  }
  for (const button of buttons) button.onclick = () => {
    control.value = Number(control.value) + Number(button.dataset.step)
    update()
  }
  control.addEventListener('input', update)
  window.addEventListener('pageshow', update)
  update()
}
document.querySelectorAll('.menu a').forEach(link => {
  link.addEventListener('click', () => { link.closest('details').open = false })
})
