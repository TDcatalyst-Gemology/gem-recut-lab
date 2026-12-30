'use strict'
const Playbook=(()=>{
 const dialog=$('manual'),menu=$('chapterList'),picker=$('chapterPick'),main=$('chapterBody')
 const groups={0:'Observe',8:'Measure & model',12:'Decide & save'}
 let group
 Lessons.forEach((lesson,i)=>{
  if(groups[i]){
   const label=mk('div','tag');label.textContent=groups[i];menu.append(label)
   group=mk('optgroup');group.label=groups[i];picker.append(group)
  }
  menu.append(button(lesson.label,()=>select(i)))
  let row=mk('option');row.value=i;row.textContent=lesson.label;group.append(row)
 })
 function jump(k){
  dialog.close()
  if(k==='capture'||k==='track'&&!Desk.canTrack()||k==='identity'&&active.demo)return newStone()
  if(k==='identity')return Evidence.open()
  if(k==='track')return $('movOpen').click()
  const route={ideal:'ideal',compare:'learn',window:'learn',measure:'profiles',scan:'sweep',facets:'facets',light:'model',recut:'cut',money:'cut',save:'book'}
  const target=route[k]||'inspect',lesson=k==='window'?'test':'pair'
  if(screen!==target||target==='learn'&&Field.current()!==lesson)go(target,true,lesson)
  else window.scrollTo(0,0)
  if(k==='money'){$('econEdit').open=true;$('econPanel').scrollIntoView({block:'start'})}
 }
 function select(i){
  const c=Lessons[i]
  picker.value=String(i)
  menu.querySelectorAll('button').forEach((b,j)=>{
   b.classList.toggle('on',j===i)
   if(j===i)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
  })
  main.innerHTML='<div class=tag>'+esc(c.path)+'</div><h2>'+esc(c.title)+'</h2><p class=guideIntro>'+esc(c.intro)+'</p><ol>'+c.steps.map(([a,b])=>'<li><b>'+esc(a)+'</b><p>'+esc(b)+'</p></li>').join('')+'</ol><div class=guideTip>'+esc(c.tip)+'</div>'
  const controls=mk('div','actions guideButtons')
  let label=c.key==='identity'&&active.demo?'Add a real stone':c.key==='track'&&!Desk.canTrack()?'Add a video':c.action
  controls.append(button(label,()=>jump(c.key),'primary'))
  if(c.key==='start')controls.append(button('Open scanbook',()=>{dialog.close();$('importFile').click()}))
  if(c.key==='facets'||c.key==='scan'){
   let card=mk('a');card.href='Facet-Card.pdf';card.target='_blank';card.rel='noopener';card.textContent='Print reference card';controls.append(card)
  }
  const pages=mk('div','bar guidePaging')
  const back=button('Previous',()=>select(i-1),'link');back.disabled=!i
  const counter=mk('span','small');counter.textContent=(i+1)+' / '+Lessons.length
  const next=button(i+1===Lessons.length?'First session':'Next topic',()=>select((i+1)%Lessons.length),'link')
  pages.append(back,counter,next);main.append(controls,pages)
  main.scrollTop=0
  if(dialog.open)menu.querySelector('.on').scrollIntoView({block:'nearest'})
 }
 function open(key){
  select(Math.max(0,Lessons.findIndex(c=>c.key===key)))
  if(!dialog.open)dialog.showModal()
  menu.querySelector('.on').scrollIntoView({block:'nearest'})
 }
 $('closeGuide').onclick=()=>dialog.close()
 $('openManual').onclick=()=>open($('openManual').dataset.topic)
 picker.onchange=()=>select(+picker.value)
 document.addEventListener('click',e=>{let b=e.target.closest('[data-guide]');if(b)open(b.dataset.guide)})
 window.addEventListener('hashchange',()=>{if(location.hash==='#playbook'||location.hash.startsWith('#playbook/'))open(location.hash.split('/')[1]||'start')})
 return {open}
})()
