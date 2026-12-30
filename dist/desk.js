'use strict'
const Desk=(()=>{
 const compact=window.matchMedia?.('(max-width: 615px)')
 function layout(){
  const image=screen==='inspect'&&!active.demo,comparison=screen==='ideal'
  const small=compact?.matches&&(comparison||image)
  const guide=$('buttonGuide'),row=small?document.querySelector('.headline .tools'):$('coach')
  if(guide.parentNode!==row)row.append(guide)
  $('coach').hidden=!!small
  txt('buttonGuide',small?'Controls':'Button guide')
  txt('detailsBtn',small?'Details':'Stone details')
  const first=$('firstRead'),mobile=small&&image
  if(mobile&&first.previousElementSibling!==$('stage'))$('stage').after(first)
  if(!mobile&&first.nextElementSibling!==$('inspectFindings'))$('inspectFindings').before(first)
  $('stage').classList.toggle('quickLook',!!mobile)
 }
 compact?.addEventListener?.('change',layout)
 function canTrack(){
  return active.demo||Number.isFinite(capture()?.time)&&active.frames.filter(f=>Number.isFinite(f.time)).length>=3
 }
 function sync(where,lesson){
  layout()
  const special=!!active.field?.phenomenon
  for(const view of ['model','profiles'])document.querySelector('#tabs [data-view='+view+']').hidden=special
  document.querySelector('#inspectTabs [data-sub=ideal]').textContent=special?(['Opal','Lab opal'].includes(active.mat)?'Opal study':'Photo study'):'Ideal cut'
  $('openLab').hidden=special
  const top=['profiles','sweep','facets'].includes(where)?'profiles':['learn','motion','ideal'].includes(where)?'inspect':where
  const topic=({ideal:'ideal',profiles:'measure',sweep:'scan',facets:'facets',motion:'track',model:'light',cut:'recut',book:'save',learn:lesson==='test'?'window':'compare'})[where]||(active.demo?'start':'inspect')
  $('openManual').dataset.topic=topic
  activate('tabs','view',top)
  document.querySelector('.headline').hidden=active.demo&&['sweep','facets'].includes(where)||lesson==='quiz'
  $('inspectRow').hidden=top!=='inspect'||lesson==='quiz'
  $('measureRow').hidden=top!=='profiles'
  activate('inspectTabs','sub',where==='learn'?lesson:where==='motion'?'motion':where==='ideal'?'ideal':'image')
  activate('measureTabs','view',where)
  $('movOpen').hidden=!canTrack()
  const available=tray.length>1&&(where==='inspect'||where==='ideal'||where==='learn'&&lesson==='pair')
  $('trayToggle').hidden=!available
  txt('trayCount','Tray · '+(tray.indexOf(active)+1)+' / '+tray.length)
  setTray(false)
  if(top==='inspect'||top==='profiles'){
   let cue=$(top==='inspect'?'inspectRow':'measureRow').querySelector('[data-guide]')
   cue.dataset.guide=topic
   cue.textContent=({ideal:'Read the rays',start:'First session',inspect:'Read the image',window:'How to test',track:'Read repeats',compare:'Match the views',measure:'How to measure',scan:'Set up the card',facets:'How to match corners'})[topic]
   cue.hidden=topic==='start'
  }
  $('proofOpen').hidden=active.demo||!['inspect','book','cut','learn'].includes(where)
  $('detailsBtn').hidden=where==='motion'
  $('onPhoto').hidden=active.demo||!!active.field?.phenomenon
  if(where!=='inspect')photoGen++
 }
 function imageMode(){
  let practice=active.demo&&layer==='plain'
  txt('idealHere',active.demo?'Compare models':'Photo vs ideal')
  $('idealHere').hidden=!!active.field?.phenomenon||layer==='change'
  $('firstLook').hidden=!practice;placeResume();$('inspectFindings').hidden=practice
  txt('tryLight',active===examples[6]?'Compare amethyst paths':'Watch the ideal cut')
  $('tryGarnet').hidden=active!==examples[0]||tray!==examples||examples[1].mat!=='Garnet'
  $('movOpen').hidden=!canTrack();$('hold').hidden=practice
  $('layers').querySelector('[data-layer=flags]').textContent=active.demo?'Exits':'Highlights'
  $('layers').querySelector('[data-layer=predict]').hidden=active.demo||!!active.field?.phenomenon
  if((active.demo||active.field?.phenomenon)&&layer==='predict')layer='flags'
 }
 function profileGraphic(long){
  const dx=long?114:78,m=145,x=m-dx,r=m+dx
  return '<svg role=img aria-label="Tap both ends of the lower rim, then the tip." viewBox="0 0 290 118">'+
   '<rect width="290" height="118" rx="12" fill="#102d3d"/><path d="M'+x+' 43 L'+(m-dx*.56)+' 19 H'+(m+dx*.56)+' L'+r+' 43 V50 L145 90 L'+x+' 50Z" fill="#226478" stroke="#8cdeeb" stroke-width="1.6"/>'+
   '<path d="M'+x+' 43H'+r+'V50H'+x+'Z" fill="#60dbc0"/><path d="M'+(m-dx*.56)+' 19 L'+(m-.3*dx)+' 43V50 L145 90 L'+(m+.3*dx)+' 50V43 L'+(m+.56*dx)+' 19" stroke="#84d3ce" fill="none"/>'+
   [[x,50],[r,50],[145,90]].map(([a,b],i)=>'<circle fill="#ffda85" cx="'+a+'" cy="'+b+'" r="10"/><text x="'+a+'" y="'+(b+4)+'" fill="#173343" font-size="12" font-weight="700" text-anchor="middle">'+(i+1)+'</text>').join('')+'</svg>'
 }
 function profiles(){
  let a=active,v=a.views||{},check=a.checked,blocked=a.ring||a.field?.phenomenon,real=!a.demo&&!blocked
  txt('profileStatus',blocked?'Face only':a.demo?'Setup preview':a.sweepUse?'Card fit active':check?.ok?'Profiles agree':check?'Check the marks':'Two side views')
  txt('profileIntro',a.ring?'The mount hides the underside. Leave the stone in place and use Inspect for the visible face.':blocked?'This method assumes a faceted, transparent stone with a visible bottom tip.':(a.demo?'Start with a face-up photo of a loose stone. ':'')+'Keep the top flat facet facing up. Mark both ends of the lower rim, then the tip underneath. Turn the stone a quarter turn for the second view.')
  $('reviewModel').hidden=!!blocked;$('calibrate').hidden=!real||!!a.sweepUse
  txt('calibrate',a.width?'Change scale':'Set scale')
  const row=$('checks');row.replaceChildren()
  if(!blocked)for(let [i,title,copy] of [[1,'Short width','Point the long axis toward the camera.'],[2,'Full length','Turn until the long axis spans the image.']]){
   let b=mk(real?'button':'div','profileChoice')
   b.innerHTML=profileGraphic(i===2)+'<b>'+title+'</b><span>'+copy+'</span>'
   if(real){
    let status=mk('strong');status.textContent=v[i]?'Retake · '+pct(v[i].r)+' depth':'Add side view';b.append(status)
    if(v[i]?.thumb){let im=mk('img');im.src=v[i].thumb;im.alt='Your marked profile';b.firstChild.replaceWith(im)}
    b.onclick=()=>{pendingProfile=i;$('sourceFile').click()}
   }
   row.append(b)
  }
  row.hidden=!!blocked
  let width=modelWidth(a)
  let msg=blocked?'A guessed pavilion could give a misleading result.':a.demo?'The numbers show the tap order. Select Add stone to start, or use the examples under 3D scan and Facet angle.':check?.ok?'Profiles agree within '+pct(check.gap)+'. Estimated pavilion depth is '+pct(check.ratio)+' of width'+(width&&!a.sweepUse?' (about '+fmt(width*check.ratio)+' mm)':'')+'.':check?.outside?'The estimate is outside 18–80% of width. Verify both axes and the tip.':check?'Profiles differ by '+pct(check.gap)+'. Recheck the rim and tip. Optical recut fitting waits for agreement within 10%.':!v[1]&&!v[2]?'Both views are needed for a depth estimate.':'Add the '+(!v[1]?'short width':'full length')+' view before using this estimate.'
  if(real&&a.simEdit)msg+=' The current model stays active until you accept a new profile. A new profile replaces your trial design or fitted scan.'
  if(real&&!width)msg+=' To estimate millimeters, mark a reference visible in the face-up image.'
  txt('agree',msg)
 }
 $('reviewModel').onclick=()=>go('model')
 $('calibrate').onclick=calibrate
 $('tryLight').onclick=()=>go('ideal',true,'pair',active===examples[6]?{amethystLesson:true}:null)
 $('tryGarnet').onclick=()=>go('ideal',true,'pair',{garnetLesson:true})
 $('movOpen').onclick=async()=>{
  if(screen==='motion')return
  let prior=active
  if(screen!=='inspect'||!projection){
   await go('inspect')
   if(screen!=='inspect'||prior!==active)return
  }
  Motion.open()
 }
 function windowNotes(){
  let owner=active,previous=owner.observations||{},root=$('visualChecks')
  $('recordVisual').hidden=!!(owner.demo||owner.field?.phenomenon||owner.ring)
  $('recordVisual').open=false;root.replaceChildren()
  for(let [k,t] of [['line','Line visible face up'],['tilt','Line visible only on tilt'],['move','Patch follows light or camera'],['cover','Setting or lid obscures the view']]){
   let label=mk('label'),box=mk('input');box.id='obs'+k;box.type='checkbox';box.checked=!!previous[k]
   label.append(box,t);root.append(label)
  }
  function read(){
   let a={}
   for(let k of ['line','tilt','move','cover'])a[k]=$('obs'+k).checked
   a.text=a.cover||owner.ring?'View obstructed. Withhold judgment.':a.line&&a.tilt?'Conflicting observations. Check again face up.':a.line?'Possible face-up window. Repeat with the lighting changed.':a.tilt?'The opening appeared only on tilt. Recheck face up.':a.move?'The moving patch could be reflection or obstruction.':'Inconclusive. No line result.'
   txt('obsMsg',a.text);return a
  }
  read();root.oninput=()=>{owner.observations=read()}
 }
 function openCollection(key='aquamarine',where='inspect'){
  const i=StudyPhotos.findIndex(a=>a.mat.toLowerCase().replace('lab ','')===key)
  return load(collection[i<0?0:i],collection,where)
 }
 function start(){
  const dest=location.hash.slice(1),route={ideal:'ideal',sweep:'sweep',facets:'facets',measure:'profiles',model:'model',recut:'cut',notebook:'book',learn:'learn',window:'learn',compare:'learn'}
  if(!dest||dest==='inspect')return openCollection()
  if(dest==='ideal')return openCollection('aquamarine','ideal')
  if(dest==='paths/amethyst')return openCollection('amethyst','ideal')
  if(dest.startsWith('stone/'))return openCollection(dest.split('/')[1],'ideal')
  if(dest.startsWith('inspect/'))return openCollection(dest.split('/')[1])
  if(dest==='practice/amethyst'){active=examples[6];return go('ideal',false,'pair',{amethystLesson:true})}
  if(dest==='paths/garnet')return go('ideal',false,'pair',{garnetLesson:true})
  if(dest==='ideal/garnet')return load(examples[1],examples,'ideal')
  go(Object.hasOwn(route,dest)?route[dest]:'inspect',false,dest==='window'?'test':'pair')
  if(dest==='playbook'||dest.startsWith('playbook/'))Playbook.open(dest.split('/')[1]||'start')
 }
 return {sync,imageMode,windowNotes,profiles,start,canTrack,openCollection}
})()
