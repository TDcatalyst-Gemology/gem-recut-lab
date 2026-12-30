'use strict'
const Ideal=(()=>{
 let current=null
 const searches=Study.cache(8),posters=Study.cache(2)
 const bookmarks=new WeakMap()
 // Only scalar settings are saved, never rendered frames or another stone's data.
 function bookmark(a){
  const q=current
  if(q?.started&&q.a===a&&!q.other){
   return {signature:q.signature,pick:q.pick,flip:q.flip,p:q.p.slice(),mode:q.mode,angle:q.view.angle,spin:q.spin,
    index:q.index,paused:!q.play,source:q.source}
  }
  const b=bookmarks.get(a)||a.look
  if(!b||a.field?.phenomenon)return
  const src=!a.demo&&a.simEdit&&a.original&&!a.sweepUse?a.original:a
  if(!['Opal','Lab opal'].includes(src.mat)&&validLook(b,a,Study.signature(params(src))))return b
 }
 function validLook(b,a,key){
  const pt=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1.1)
  return b&&b.signature===key&&b.pick===a.pick&&b.flip===!!a.flip&&pt(b.p)&&
   ['models','photo','exits'].includes(b.mode)&&Number.isInteger(b.spin)&&b.spin>=0&&b.spin<360&&
   Number.isInteger(b.angle)&&Math.abs(b.angle)<=12&&Number.isInteger(b.index)&&b.index>=0&&b.index<12&&
   (!b.source||pt(b.source))&&typeof b.paused==='boolean'
 }
 const controls=['idealPlay','idealZero','idealScrub','idealLight','anotherRay','idealReset','idealSave','findContrast','photoPin','idealNext','rayPartner','rayReplay','restoreIdeal']
 const home=[.32,-.07],sides=['left','right']
 const garnetSpot=[.09,.34]
 function basis(a){return !a.demo&&a.simEdit&&a.original&&!a.sweepUse?a.original:a}
 function allowed(a){return !a.field?.phenomenon&&!['Opal','Lab opal'].includes(basis(a).mat)}
 function partners(q){
  const list=$('rayPartner'),group=mk('optgroup')
  list.replaceChildren(new Option('Ideal model',''))
  group.label='From your tray'
  tray.forEach((a,i)=>{
   if(a!==q.a&&allowed(a))group.append(new Option(a.title||a.mat,String(i)))
  })
  list.hidden=!group.children.length
  if(!list.hidden)list.append(group)
  list.value=q.other?String(tray.indexOf(q.other)):''
  $('rightName').hidden=!list.hidden
  txt('rightName',q.other?q.titles[1]:'Ideal model')
  txt('pairTitle',q.other?'Two models':'Light in motion')
  $('idealCard').hidden=!!q.other
  $('pathsCard').hidden=!q.other
  txt('firstStrip',q.other?'Left':'Start')
  txt('nextStrip',q.other?'Right':'Ideal')
 }
 function leave(){
  if(!current)return
  cancelReplay(current)
  if(current.started){
   if(!current.other)bookmarks.set(current.a,bookmark(current.a))
   const q=current
   posters.put(q.signature+'|'+q.w+'|'+q.view.angle+'|'+q.lastSpin,q.frames)
  }
  clearTimeout(current.timer);current.cache.clear();current=null
 }
 function ready(ok){
  for(const id of controls)$(id).disabled=!ok
  for(const el of $$('#idealModes button'))el.disabled=!ok
 }
 function instructions(q){
  const real=q.mode==='photo',map=q.mode==='exits',moving=q.photos.length>1
  activate('idealModes','pair',q.mode)
  $('idealLegend').hidden=real
  $('spotBand').hidden=real
  ButtonGuide.cue(real?'Your recorded view is on the left. Tap a spot to mark it on the ideal model.':'Both gems are simulated. Tap either gem to follow the same spot.')
  txt('playBehavior',real?'Play tilts only the ideal model. Your image stays fixed. Both rays are simulated.':map?'These colors mark ray exits. They do not show the color of the gem.':'Play tilts both models. Flashes change as facets catch the light. Each gem keeps its original tint.')
  $('idealPlay').title=real?'Play or pause the ideal model only':'Play or pause both models'
  $('idealScrub').setAttribute('aria-label',real?'Tilt only the ideal model':'Tilt both models')
  $('photoSteps').hidden=!q.photos.length
  txt('photoPin',real?'Pin on photo':'Pin on reference photo')
  $('idealScrub').setAttribute('aria-describedby',real?'idealHint':'tiltCounts idealHint')
  $('idealNext').hidden=!(real&&moving)
  $('idealLight').hidden=map
  txt('leftName',q.other?q.titles[0]:real?(Number.isFinite(q.photos[q.index]?.f.time)?'Video frame':'Your photo'):q.base)
  txt('leftRayLabel',q.other?'Left model':real?(q.depthOK?'Estimate at 0°':'Assumed at 0°'):'Starting model')
  txt('rightRayLabel',q.other?'Right model':'Ideal model')
  q.hint=(real?(moving?'Next recorded view advances the clip manually. ':'')+'Choose Models to tilt both cuts together.':map?'Coral can reveal the backing. Look for a broad patch near face up.':'A top path can flash when it lines up with a light. Tap a tilt column to pause.')+' Tap either stone to move the spot.'
  hint(q)
 }
 function hint(q){
  let line=q.hint
  if(q.band&&q.view)$('findContrast').hidden=q.band.contrast===null||!q.play&&q.band.contrast===q.view.angle
  if(!q.play&&q.view&&q.band&&q.mode!=='photo'){
   const [a,b]=q.band.rows.map(row=>row[q.view.angle+12])
   if(a===3||b===3)line='One or both rays could not be traced to an exit. Try a nearby spot.'
   else if(a===0&&b===0)line='Both paths can catch light from above. '+(q.mode==='exits'?'Switch to Models to compare the flashes.':'Change the light to see which facets flash.')
   else if(a===1&&b===1)line='Both paths can show the backing here. Check Exit maps for a broad coral patch near face up before suspecting a window.'
   else if(a===0||b===0)line='Only the '+(q.other?(a===0?'left':'right'):(a===0?'starting':'reference'))+' ray exits the top here. It can catch light from above, while the other path '+(a===1||b===1?'can reveal the backing.':'leads to the rim.')
   else line='Neither path reaches overhead light here. Try a nearby tilt to see whether that changes.'
  }
  if(line&&$('idealHint').textContent!==line)txt('idealHint',line)
 }
 function readSpot(q){
  $('idealReset').hidden=q.p.every((v,i)=>Math.abs(v-q.origin[i])<.0001)
  const a=q.band=Twin.sweep(q.meshes,q.p)
  for(const [i,id] of ['startTilt','bestTilt'].entries()){
   const box=$(id)
   box.replaceChildren(...a.rows[i].map((v,j)=>{
    const b=mk('i');b.style.backgroundColor='rgb('+O.palette[v]+')'
    b.title=(j-12)+'° · '+['Top','Bottom','Rim','Unresolved'][v]
    return b
   }))
  }
  $('findContrast').hidden=a.contrast===null
  txt('findContrast','See difference at '+(a.contrast>0?'+':'')+a.contrast+'°')
  let message=q.other?'Bottom exits at '+a.count[0]+' of 25 tilts on the left and '+a.count[1]+' on the right.':'Bottom exits at '+a.count[0]+' of 25 tilts in the starting model and '+a.count[1]+' in the reference.'
  if(a.gaps[0]+a.gaps[1])message+=' Unresolved paths total '+a.gaps[0]+' and '+a.gaps[1]+'.'
  else if(a.contrast===null)message+=' Both paths leave through the same surfaces at each tilt.'
  txt('tiltCounts',message)
 }
 function table(rows){
  return '<table><thead><tr><th>Model</th><th>Start</th><th>Ideal</th></tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 }
 function compareHits(q){
  const f=q.hits.map((h,i)=>Twin.firstFacet(q.meshes[i],h))
  const describe=fn=>f.map((v,i)=>v?fn(v,i):'—')
  const angle=n=>fmt(n,1)+'°'
  const rows=[['Model',...q.titles],['Cut',...q.models.map(s=>s.shape==='Emerald'?'Emerald cut':s.shape)],
   ['Index',...q.models.map(s=>fmt(s.ri,3))],['First facet',...describe(t=>t.name)],
   ['Inside angle',...describe(t=>angle(t.inc))],['Critical angle',...describe(t=>angle(t.critical))],
   ['First event',...describe(t=>t.reflect?'Reflects':'Transmits')]]
  $('angleFacts').innerHTML='<table><thead><tr>'+rows.shift().map(s=>'<th scope="col">'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(s=>'<td>'+esc(s)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
  const [a,b]=f
  let msg='Try a point nearer the center of both models.'
  if(a&&b){
   if(a.reflect!==b.reflect)msg='The '+(a.reflect?'left':'right')+' ray meets its first facet above the critical angle and reflects. The other ray can pass through.'
   else if(a.reflect)msg='Both rays reflect at the first facet. Follow them to see where they leave.'
   else msg='Both rays can cross their first inside facet here. Try a small tilt or tap another spot.'
   if(f.some(t=>Math.abs(t.inc-t.critical)<.15))msg+=' A very small angle change could affect this result.'
  }
  txt('pairLesson',msg)
 }
 // Project the two actual mesh envelopes down the long axis. Use the same
 // scale and lower girdle line even when one profile is much deeper.
 function showChange(q,ref){
  const {start,best,equal,count}=ref,a=start.s,b=best.s
  const outlines=q.meshes.map(m=>V.hull(m.p.map(p=>[p[1],p[2]])))
  const highest=Math.max(...outlines.flat().map(t=>t[1]))
  const lowest=Math.min(...outlines.flat().map(t=>t[1]))
  const u=Math.min(69,106/(highest-lowest)),base=9+highest*u
  const shape=(k,x)=>outlines[k].map(([y,z])=>fmt(x+y*u,1)+','+fmt(base-z*u,1)).join(' ')
  const svg=(i,x,color)=>'<polygon points="'+shape(i,x)+'" stroke="'+color+'" stroke-width="2" fill="'+color+'" fill-opacity=".12"/>'
  const y=base-lowest*u+18
  $('cutProfile').innerHTML='<svg aria-hidden="true" viewBox="0 0 340 '+(y+5)+'"><path d="M8 '+base+' h154 M178 '+base+' h154" stroke="#9ab5b9" stroke-dasharray="3 4"/>'+svg(0,85,'#53687e')+svg(1,255,'#007965')+
   (equal?'':'<polygon points="'+shape(0,255)+'" stroke="#53687e" stroke-width="1.6" stroke-dasharray="4 3" fill="none"/>')+
   '<g text-anchor="middle" font-size="13" font-weight="600"><text x="85" y="'+y+'" fill="#40566d">Start model</text><text x="255" y="'+y+'" fill="#076453">Ideal model</text></g></svg>'
  const changes=[['Pavilion',a.depth,b.depth],['Crown',a.crown,b.crown],['Table',a.table,b.table]].filter(([,x,y])=>Math.abs(x-y)>.0001)
  const val=x=>pct(x,Math.abs(100*x-Math.round(100*x))<.00001?0:1)
  txt('cutChange',equal?'Same proportions. No alternative scored higher.':changes.map(([k,x,y])=>k+' '+val(x)+' → '+val(y)).join(' · '))
  const change=best.stats.center-start.stats.center
  const effect=Math.abs(change)<.01?'Center losses change by less than one percentage point.':'Bottom exits near the center '+(change<0?'fall':'rise')+' from '+pct(start.stats.center,0)+' to '+pct(best.stats.center,0)+'.'
  txt('cutImpact',equal?'The starting model was best among '+count+' tested designs.':effect+' The dashed outline marks the starting model. All dimensions are percentages of width.')
  $('cutDelta').hidden=false
 }
 function opalView(a){
  const opal=['Opal','Lab opal'].includes(a.mat),root=$('opalStudy')
  root.replaceChildren();root.hidden=!opal;$('otherStudy').hidden=opal
  txt('idealViews',!a.frames.length?'Add a photo':a.frames.length===1?'Examine photo':'Compare views')
  if(!opal)return
  if(!a.frames.length){
   root.innerHTML='<h2>Study a recorded opal</h2><p>Choose the green oval from the tray or open a close-up to study the color pattern.</p>'
   return
  }
  const crop=a.frames[a.pick],second=a.frames.filter(f=>f!==crop&&f.src!==crop?.src).sort((x,y)=>y.V*y.focus-x.V*x.focus)[0]
  root.innerHTML='<div class=tag>Opal study · recorded views</div><h2>Follow the play-of-color</h2><p>Look at the background color first. Then compare where the bright flecks appear and how much of the oval they cover.</p><div class=opalFrames></div>'
  const box=root.querySelector('.opalFrames')
  ;[crop,second].filter(Boolean).forEach((f,i)=>{
   const figure=mk('figure'),img=mk('img'),label=mk('figcaption')
   img.src=f.src;img.alt='Recorded opal, view '+(i+1)
   label.textContent='View '+(i+1)+' · '+(Number.isFinite(f.time)?fmt(f.time)+' s':Math.round(f.V)+' px across')
   figure.append(img,label);box.append(figure)
  })
  const note=mk('p'),source=mk('a')
  note.textContent=(second?'Compare the same area in both views. ':'Take a second view at a slight tilt. ')+'A transparent facet model cannot reproduce this effect. '+(a.mat==='Lab opal'?'“Lab opal” is the supplied label. Photos cannot verify how it grew. ':'')
  source.href='https://www.gia.edu/opal-quality-factor';source.textContent='GIA opal guide';source.target='_blank';source.rel='noopener'
  note.append(source);root.append(note)
 }
 function report(q,ref){
  showChange(q,ref)
  const {start,best,equal,count}=ref,a=start.s,b=best.s,A=start.stats,B=best.stats
  let delta=A.center-B.center,advice
  if(equal||best.score-start.score<.007)advice='The starting proportions are close to the strongest tested result. Look at how the flashes move before drawing a conclusion.'
  else if(delta>.06)advice='Watch the center near face up. The reference has fewer paths out the bottom there. Try Exit maps and see where coral gives way to mint.'
  else if(delta<-.04)advice='There is a trade-off. The reference loses more paths through the center. Compare it with the outer facets in Exit maps.'
  else if(B.worst>A.worst+.02)advice='Rock past face up. The reference keeps more paths open to overhead light at the weakest of five views. Watch which facets light up in turn.'
  else advice='Watch the outer facets in Models. A flash depends on the direction of a light, even when both paths exit the top.'
  txt('idealAdvice',advice)
  $('idealMetrics').innerHTML=table([['Upward paths',pct(A.sky,0),pct(B.sky,0)],['Weakest view',pct(A.worst,0),pct(B.worst,0)],['Center to bottom',pct(A.center,0),pct(B.center,0)]])
  txt('idealScope','Five test views, independent of the slider. More upward paths and fewer center losses favor this comparison.')
  const total=s=>s.depth+s.g+s.crown
  const dim=n=>q.width?fmt(n*q.width)+' mm':pct(n)
  $('idealParams').innerHTML=table([['Table span',pct(a.table,0),pct(b.table,0)],['Crown height',dim(a.crown),dim(b.crown)],['Girdle',dim(a.g),dim(b.g)],['Pavilion depth',dim(a.depth),dim(b.depth)],['Total depth',dim(total(a)),dim(total(b))]])
  const fit=q.depthOK?O.fit(...q.meshes):null
  txt('idealFit','Percentages are relative to width. '+(total(b)>total(a)+.001?'The reference needs more depth at this width. ':'')+'Matching the outline does not preserve carat weight. '+(fit&&!equal?'In the starting model, the reference fits at up to '+pct(fit.scale)+' of the width before polishing. This is a geometric limit. ':q.a.ring?'The mount hides the underside. Fit is unknown. ':!q.depthOK&&!q.a.demo?'Check two profiles or a calibrated scan before estimating fit. ':'')+'Recut options use a separate search.')
  txt('idealRules','Tested '+count+' proportion sets, including the starting design. The finalists were traced again on a finer grid. The score gives 50% to average upward paths, 30% to the weakest view and 20% to avoiding bottom exits in the central 40% of each axis. Upward paths leave through the top toward the space above the stone. Views are straight on and 8° each way on both axes. Other goals, including color and weight, can favor a different cut.')
  $('idealFindings').hidden=false
 }
 function context(q){
  const {a,s,mat,width}=q
  txt('idealTag',width?'Same face-up dimensions':'Same relative size')
  txt('idealTitle',(mat==='Unknown'?'Unconfirmed material':mat)+' · '+s.shape.toLowerCase()+(s.shape==='Emerald'?' cut':''))
  txt('idealLock',(width?fmt(width*s.k)+' × '+fmt(width)+' mm':'Length / width '+fmt(s.k)+' · no scale')+' · '+s.style.toLowerCase()+' facets · RI '+fmt(s.ri,3)+'. The ideal is the highest-scoring design tested with this outline, tint and material index.')
  let caveat=a.demo?'Practice stone. Both views are simulations.':a.ring?'The setting hides the pavilion. Both models assume a loose stone.':q.depthOK?(a.sweepUse?'Scan-based':'Profile-based')+' depth. Individual facets are assumed.':'Depth and facet angles are assumed. A face-up image cannot establish the actual light path.'
  if(mat==='Unknown')caveat+=' Set a material in Stone details to replace the generic index.'
  if(q.original)caveat+=' Using the original stone before trial edits.'
  if(!a.demo&&capture()&&(Math.abs(s.k*capture().V/capture().L-1)>.12||capture().V<25))caveat+=' Check the outline. The spot match is approximate.'
  txt('idealCaution',caveat)
  $('idealRecut').hidden=!!(a.ring||a.checked&&!a.checked.ok)
 }
 function timeLabel(q){
  const f=q.photos[q.index]?.f
  return Number.isFinite(f?.time)?fmt(f.time)+' s · recorded':'Still photo'
 }
 function paint(q){
  const {frames,view}=q
  if(!frames)return
  const at=(view.angle>0?'+':'')+view.angle+'°'
  const caption=at+' · simulated'
  q.rayViews=[q.mode==='photo'?q.fixedView:view,view]
  q.hits=q.meshes.map((m,i)=>Twin.hit(m,q.rayViews[i],q.p))
  for(let i=0;i<2;i++){
   const side=sides[i],c=$(side+'Gem'),m=q.meshes[i],photo=!i&&q.mode==='photo'
   const hit=q.hits[i]
   if(photo){
    const {f,img}=q.photos[q.index]
    Twin.photo(c,img,f,m,view,q.a.flip)
    if(hit)hit.px=Twin.photoX(m,view,q.p,f)
   }else Twin.model(c,q.temp,view,frames[i],q.mode==='exits')
   Twin.marker(c,hit,photo)
   Twin.ray($(side+'Ray'),m,q.rayViews[i],hit,photo?0:(q.tick%16)/16)
   txt(side+'Result',Twin.description(hit))
   $(side+'Result').style.color=Twin.inks[hit?.r.how??3]
   txt(side+'Pose',photo?timeLabel(q):caption)
  }
  $('angleMark').style.left=100*(view.angle+12.5)/25+'%'
  $('idealScrub').value=view.angle
  $('idealScrub').setAttribute('aria-valuetext',at+' tilt')
  if(q.other)compareHits(q)
  $('rayReplay').disabled=q.hits.every(h=>!h||h.r.how===3)
  if(!q.play)hint(q)
 }
 function drawPaths(q,phase,replay){
  for(let i=0;i<2;i++)Twin.ray($(sides[i]+'Ray'),q.meshes[i],q.rayViews[i],q.hits[i],phase,replay)
 }
 function cancelReplay(q){
  if(!q.replay)return
  cancelAnimationFrame(q.replay);q.replay=0
  drawPaths(q,0,false)
  txt('rayReplay','Follow light');$('rayReplay').setAttribute('aria-pressed','false')
  hint(q)
 }
 $('rayReplay').onclick=()=>{
  const q=current
  if(!q?.started)return
  if(q.replay)return cancelReplay(q)
  stop(q)
  const begin=performance.now()
  txt('rayReplay','Stop replay');$('rayReplay').setAttribute('aria-pressed','true')
  txt('idealHint','Watch the bright dot move toward your eye. Light can arrive from above, from the rim or from the backing.')
  function step(t){
   if(q!==current)return
   if(document.hidden||$('manual').open||$('modal').open||$('controlGuide').open||t-begin>=3650)return cancelReplay(q)
   drawPaths(q,clamp((t-begin-160)/3000),true)
   q.replay=requestAnimationFrame(step)
  }
  q.replay=requestAnimationFrame(step)
 }
 function stop(q){
  cancelReplay(q)
  clearTimeout(q.timer);q.play=false
  if(q.view&&q.busy)q.desired=q.view.angle
  hint(q)
  txt('idealPlay','Play')
 }
 function fail(q,e){
  if(current!==q)return
  stop(q);ready(false)
  $('idealWaiting').hidden=false;$('idealProgress').hidden=true
  txt('idealWaitText','Could not render this comparison. Check the outline and reopen Ideal cut.')
  console.warn('Reference view',e.message)
 }
 function schedule(q,ms){
  clearTimeout(q.timer)
  if(!q.play||q!==current)return
  q.timer=setTimeout(()=>{
   if(document.hidden||$('manual').open||$('modal').open||$('controlGuide').open){stop(q);return}
   if(Math.abs(q.view.angle)===12)q.dir=-Math.sign(q.view.angle)
   q.tick++
   request(q,q.view.angle+q.dir)
  },ms)
 }
 function nextPhoto(q){q.index=(q.index+1)%q.photos.length}
 // Coalesce fast slider gestures. At most one pair can be in flight and
 // only two stills survive navigation. Keys include the exact light and inputs.
 async function request(q,angle){
  if(current!==q||!q.meshes)return
  q.desired=angle
  if(q.busy)return
  q.busy=true
  try{
   while(current===q){
    let t=performance.now(),target=q.desired
    const view=Twin.pairedScene(q.meshes,q.w,q.h,target),spin=q.spin
    let frames=q.cache.get(target)
    if(!frames){
     const res=await runOptics({op:'twins',...view,models:q.models,spin})
     if(q!==current)return
     if(spin!==q.spin)continue
     frames=res.frames;q.cache.set(target,frames)
    }
    if(q.desired!==target)continue
    q.view=view;q.frames=frames;q.lastSpin=spin
    paint(q)
    if(!q.started){
     q.started=true;ready(true);$('idealWaiting').hidden=true
     $('rayReplay').disabled=q.hits.every(h=>!h||h.r.how===3)
     txt('idealPlay','Play')
     if(!q.pauseOnLoad&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&!document.hidden){
      q.play=true;txt('idealPlay','Pause');hint(q)
     }
     schedule(q,670)
    }else schedule(q,Math.max(6,89-(performance.now()-t)))
    break
   }
  }catch(e){fail(q,e)}finally{q.busy=false}
 }
 async function start(area,other=null,hold=null){
  leave()
  const a=active,src=basis(a),original=a!==src,mat=src.mat,s=params(src)
  if(area?.garnetLesson&&a===examples[0]&&tray===examples){
   other=examples[1];hold={p:garnetSpot,angle:5,spin:27,mode:'models'};area=null
  }
  if(other&&(!tray.includes(other)||other===a||!allowed(other)))other=null
  const second=other?params(basis(other)):null
  const blocked=!allowed(a)
  $('idealBlocked').hidden=!blocked;$('idealGrid').hidden=blocked
  if(blocked){opalView(a);return}
  $('cutDelta').hidden=true
  const depthOK=!!(!a.demo&&!a.ring&&(a.sweepUse||a.checked?.ok))
  const narrow=window.matchMedia?.('(max-width: 560px)').matches
  const w=s.shape==='Heart'||second?.shape==='Heart'?168:s.ri>2||second?.ri>2?268:narrow?340:400
  const signature=Study.signature(s)+(other?'|'+Study.signature(second):''),saved=other?null:bookmark(a)
  const q=current={a,s,other,original,mat,depthOK,signature,pick:a.pick,flip:!!a.flip,width:Estimate.calculate(a,s).width,
   titles:other?[a.title||a.mat,other.title||other.mat]:null,
   base:a.demo?'Practice model':depthOK?'Estimated model':'Assumed model',
   play:false,dir:1,tick:0,w,h:w*.75,spin:27,photos:[],index:0,p:home,
   cache:new Map(),temp:canvas(w,w*.75),started:false}
  partners(q);ready(false)
  $('spotBand').hidden=true;$('photoSteps').hidden=true;
  $('idealPhoto').hidden=a.demo;$('idealNext').hidden=true;$('idealLegend').hidden=true
  $('idealFindings').hidden=true;$('idealGeometry').open=false
  $('idealWaiting').hidden=false;$('idealProgress').hidden=!!other;$('idealProgress').value=0
  txt('idealWaitText',other?'Tracing the two stones…':'Testing matched proportions…')
  txt('idealHint','')
  if(!other)context(q)
  else{
   txt('angleFacts','');txt('pairLesson','')
   txt('pairScope','Equal modeled width, independent of actual size. '+[a,other].map(x=>{
    const s=basis(x)
    return (x.title||x.mat)+' uses '+(s.mat==='Unknown'?'a generic index':s.mat)+' with '+s.style.toLowerCase()+' facets and '+(!x.demo&&!x.ring&&(x.sweepUse||x.checked?.ok)?'estimated':'assumed')+' depth.'
   }).join(' '))
  }
  for(const c of $$('#idealStage canvas'))c.getContext('2d').clearRect(0,0,c.width,c.height)
  try{
   const source=capture()
   const captures=a.demo||other?[]:Twin.samples(a)
   const shots=Promise.all(captures.map(async f=>{
    try{return {f,img:await loading(f.src)}}catch{return null}
   }))
   await new Promise(ok=>setTimeout(ok,0))
   if(current!==q)return
   const {reference}=other?{}:await searches.get(signature,()=>runOptics({op:'reference',s},progress=>{
    if(current===q)$('idealProgress').value=progress
   }))
   if(current!==q)return
   q.photos=(await shots).filter(Boolean)
   if(current!==q)return
   q.index=Math.max(0,q.photos.findIndex(x=>x.f===source))
   q.mode=q.photos.length?'photo':'models';q.pauseOnLoad=!!q.photos.length
   $('idealPhoto').hidden=!q.photos.length
   if(!other&&!a.demo&&!q.photos.length)txt('idealCaution',$('idealCaution').textContent+' Photo unavailable. Showing models only.')
   q.models=[s,second||reference.best.s];q.meshes=q.models.map(v=>O.mesh(v))
   q.fixedView=Twin.pairedScene(q.meshes,q.w,q.h,0)
   const sign=a.flip&&!a.demo&&(!projection?.modelView||area?.tag===4)?-1:1
   q.source=area&&Number.isFinite(area.u)&&Number.isFinite(area.v)?[area.u*sign,-area.v*sign]:null
   let p=q.source||home,angle=0
   if(area?.amethystLesson&&a===examples[6])hold={p:[.24,.11],angle:0,spin:27,mode:'models'}
   if(validLook(saved,a,signature)&&(!q.source||saved.source&&q.source.every((x,i)=>Math.abs(saved.source[i]-x)<.0001))){
    angle=saved.angle;q.spin=saved.spin;q.pauseOnLoad=saved.paused
    q.index=Math.min(Math.max(0,q.photos.length-1),saved.index)
    q.mode=saved.mode==='photo'&&!q.photos.length?'models':saved.mode
    p=saved.p;q.source=saved.source
   }
   if(hold){
    p=hold.p;angle=hold.angle;q.spin=hold.spin;q.pauseOnLoad=true
    q.mode=!other&&q.photos.length?'photo':hold.mode==='exits'?'exits':'models'
   }
   if(!hold&&!saved&&!q.source&&!other&&!reference.equal){
    // Offer a real contrasting path when one exists, without changing the scores.
    const diff=p=>q.meshes.every((m,i)=>Twin.hit(m,q.fixedView,p)?.r.how===(i?0:1))
    if(!diff(p)){
     const spots=Array.from({length:75},(_,i)=>[Math.cos(i*2.4),Math.sin(i*2.4)].map(x=>x*(.13+.66*Math.sqrt(i/75))))
     p=spots.find(diff)||p
    }
   }
   q.p=q.meshes.every(m=>Twin.surface(m,p))?p:home
   if(q.p!==p)toast('That point is outside one outline. Showing a shared point.')
   q.origin=other&&q.meshes.every(m=>Twin.surface(m,garnetSpot))?garnetSpot:q.p;q.trail=[]
   instructions(q);readSpot(q);if(!other){
    report(q,reference)
    if(!hold&&!saved&&!q.source&&!reference.equal)txt('idealCaution',$('idealCaution').textContent+' The opening spot favors a visible difference between the models. It does not mark a confirmed flaw.')
   }
   txt('idealWaitText','Tracing the two paths…')
   const key=q.signature+'|'+q.w+'|'+angle+'|'+q.spin
   const poster=posters.peek(key)
   if(poster)q.cache.set(angle,poster)
   await request(q,angle)
  }catch(e){fail(q,e)}
 }
 function switchPartner(other){
  const q=current
  if(!q?.started)return
  const hold={p:q.p,angle:q.view.angle,spin:q.spin,mode:q.mode}
  start(null,other,hold)
 }
 $('rayPartner').onchange=e=>switchPartner(e.target.value===''?null:tray[Number(e.target.value)])
 $('restoreIdeal').onclick=()=>switchPartner(null)
 $('idealViews').onclick=()=>active.frames.length?go('learn',true,'pair'):newStone()
 $('idealLegend').innerHTML=mapKeys
 for(const el of $$('#idealModes button'))el.onclick=()=>{
  const q=current
  if(!q?.started)return
  cancelReplay(q);q.mode=el.dataset.pair;instructions(q);paint(q)
 }
 $('idealPlay').onclick=()=>{
  const q=current
  if(!q?.started)return
  if(q.play)return stop(q)
  cancelReplay(q)
  q.play=true;txt('idealPlay','Pause');hint(q);schedule(q,0)
 }
 $('idealNext').onclick=()=>{let q=current;if(!q?.started)return;stop(q);nextPhoto(q);paint(q)}
 function setAngle(a){const q=current;if(!q?.started)return;stop(q);request(q,a)}
 $('tiltPlot').onclick=e=>{
  const rect=$('tiltPlot').getBoundingClientRect()
  if(rect.width)setAngle(clamp(Math.floor((e.clientX-rect.left)/rect.width*25),0,24)-12)
 }
 $('findContrast').onclick=()=>{if(current?.band?.contrast!=null)setAngle(current.band.contrast)}
 $('photoPin').onclick=()=>{
  const q=current
  if(!q?.started||!q.photos.length)return
  stop(q)
  const photo=q.mode==='photo'?q.photos[q.index].f:capture()
  const index=q.a.frames.findIndex(f=>f===photo||(f.src===photo.src&&f.time===photo.time))
  if(index<0)return
  const f=q.a.frames[index],sign=q.flip?-1:1
  const pixel=V.local(photo,sign*q.p[0],-sign*q.p[1])
  if(!V.contains(f.poly,...pixel)){toast('Outside the recorded outline. Try a point closer to the center.');return}
  const [u,v]=V.normalized(f,...pixel)
  if(Math.abs(u)>1.1||Math.abs(v)>1.1){toast('Check the alignment of this view.');return}
  useFrame(index);Study.pin(q.a,u,v)
  spot=10;layer='flags';go('inspect')
  toast('Pinned on this frame. Save the stone in Notebook to keep it.')
 }
 $('idealScrub').oninput=e=>setAngle(+e.target.value)
 $('idealZero').onclick=()=>{
  const q=current
  if(q?.view?.angle===0&&!q.play&&!q.busy)toast('Face up at 0°. Drag the slider to see how a tilt changes the path.')
  setAngle(0)
 }
 $('idealReset').onclick=()=>{let q=current;if(!q?.started)return;stop(q);q.p=q.origin;q.trail=[];readSpot(q);paint(q)}
 $('anotherRay').onclick=()=>{
  const q=current
  if(!q?.started)return
  stop(q)
  const p=Twin.alternate(q.meshes,q.view,q.p,q.trail)||Twin.alternate(q.meshes,q.view,q.p)
  if(!p)return toast('Tap inside both outlines to pick a new path.')
  const was=q.hits[0]?.r.how
  q.trail=[...q.trail.slice(-6),q.p];q.p=p;readSpot(q);paint(q)
  const now=q.hits[0]?.r.how,name=['top','bottom','rim','unresolved']
  toast((now!==was&&name[was]?'Left ray changed from '+name[was]+' to '+name[now]+'.':'Both markers moved.')+' Same tilt and light.')
 }
 $('idealLight').onclick=()=>{
  let q=current;stop(q);q.spin=(q.spin+60)%360;q.cache.clear();request(q,q.view.angle)
  toast(q.mode==='photo'?'Studio light moved 60° on the reference.':'Studio light moved 60° on both models.')
 }
 for(let i=0;i<2;i++){
  let c=$(sides[i]+'Gem')
  c.onclick=e=>{
   const q=current
   if(!q?.started)return
   const [x,y]=pos(e,c)
   const p=Twin.pick(q.meshes[i],q.view,x/c.width,y/c.height,i===0&&q.mode==='photo'?q.photos[q.index].f:null)
   if(!p||!q.meshes.every(m=>Twin.surface(m,p))){toast('Choose a spot inside both outlines.');return}
   stop(q);q.p=p;readSpot(q);paint(q)
  }
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&current)stop(current)})
 $('idealSave').onclick=()=>{
  let q=current;stop(q)
  const c=canvas(1440,1290),g=c.getContext('2d')
  g.fillStyle='#092334';g.fillRect(0,0,c.width,c.height)
  const text=(x,y,s,font,color='#ecfafc',width=1340)=>{
   g.font=font;g.textAlign='center';g.fillStyle=color;g.fillText(s,x,y,width)
  }
  text(720,64,q.other?q.titles.join('   /   '):q.a.title+'   /   '+q.s.shape+'   /   RI '+fmt(q.s.ri,3),'44px Georgia')
  for(let i=0;i<2;i++){
   let id=sides[i],x=360+720*i
   text(x,129,$(id+'Name').textContent+'   ·   '+$(id+'Pose').textContent,'bold 29px system-ui','#91e5ce',672)
   g.drawImage($(id+'Gem'),x-360,127)
   g.drawImage($(id+'Ray'),x-360,659)
   text(x,1084,$(id+'Result').textContent,'bold 34px system-ui',$(id+'Result').style.color)
  }
  g.translate(0,100)
  text(720,1050,q.mode==='exits'?'Mint = top     Coral = bottom     Lilac = rim     Slate = unresolved':q.mode==='photo'?'Recorded crop at left. Camera angle unknown. Both paths are simulated.':q.other?'Same relative spot and tilt. Both models use assumed facets.':'Matched models under the same light. Both paths are simulated.','27px system-ui')
  text(720,1104,q.other?q.models.map(s=>s.shape+' · RI '+fmt(s.ri,3)).join('     /     '):q.base+'   /   '+q.mat+'   /   '+(q.width?fmt(q.width)+' mm width':'Relative scale')+'   /   '+(q.depthOK?'Estimated depth':'Assumed geometry'),'26px system-ui','#b2cbda')
  text(720,1150,'Gem Recut Lab    ·    Reference only. Actual flashes and recut feasibility are unverified.','24px system-ui','#b2cbda')
  png(c,'Gem-light-in-motion')
 }
 return {start,leave,bookmark,validLook}
})()
