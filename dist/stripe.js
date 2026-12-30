'use strict'
const Stripe=(()=>{
 const B=Background,sim=$('simPic'),rec=$('recordPic')
 let stone0=null,which='demo',layer='line',scene=null,request=0,play=0,job=0,editing=false
 let frames=[],poly=[],auto=[],index=0,result=null,showing='guide',sourceVideo=false,plot=null,attachment='',playing=null
 const say=s=>txt('recordMsg',s)
 function stop(){cancelAnimationFrame(play);play=0;txt('stripePlay','Move line')}
 function leave(){
  stop();clearTimeout(request);job++
  if(playing){playing.pause();playing.removeAttribute('src');playing.load();playing=null}
  if($('pickStripe').disabled){$('pickStripe').disabled=false;say('Import paused. Choose the clip to try again.')}
 }
 function start(a,mode){
  leave()
  if(a!==stone0){
   frames=[];result=null;scene=null;poly=[];auto=[];editing=false;index=0;attachment=''
   stone0=a
  }
  which=mode||'demo'
  activate('testModes','test',which)
  $('stripeDemo').hidden=which!=='demo';$('stripeReal').hidden=which==='demo'
  let held=a.ring||a.field?.phenomenon===true
  $('pickStripe').disabled=!!held
  $('testStart').hidden=$('testModes').hidden=!!held
  txt('testIntro',which==='demo'?'A window can let you see the background through the stone. Try moving the line, then switch to Response to see the effect of a wider dark band.':held?'Use an unmounted, transparent stone for this test. A setting or a play-of-color surface needs a different check.':'Use a separate recording with a changing background. Previous face-up footage is kept intact.')
  if(which==='demo'){
   reset()
  }else{
   txt('recordLabel',frames.length?'Test · '+a.title:'Recording setup')
   if(!frames.length)say(held?'Choose another stone to run the test.':'Position paper and stone like this. All processing runs on this device.')
   present()
  }
 }
 function settings(){
  let s=stone0.field?.phenomenon?params(examples[0]):params(stone0)
  return {...s,depth:Math.tan(+$('simAngle').value*D)/2}
 }
 function reset(){
  let a=stone0.field?.phenomenon?examples[0]:stone0
  $('simAngle').value=clamp(Math.atan(2*a.depth)/D,25,53)
  $('simTilt').value=0;$('paperAt').value=0
  layer='line';rebuild()
 }
 function rebuild(){
  stop();clearTimeout(request)
  txt('simAngleVal',deg(+$('simAngle').value));txt('simTiltVal',deg(+$('simTilt').value))
  let s=settings()
  txt('simName',s.shape+' · index '+fmt(s.ri,3))
  txt('simStamp','Tracing model…')
  request=setTimeout(()=>{
   let f=scene=B.field(s,+$('simTilt').value,sim.width,sim.height)
   $('simStats').innerHTML=stats([['Bottom exits',pct(f.down,0)],['Reach the band',pct(f.paper,0)]])
   let a=stone0.field?.phenomenon?'The demo uses a transparent oval. This material needs another type of test. ':stone0.mat==='Unknown'?'The refractive index is illustrative. ':''
   txt('simAdvice',a+(f.paper>.3?'Much of the modeled face sees the wide band. Try a steeper pavilion.':f.paper>.075?'Some positions reach the paper. Try tilting to find which ones change.':'Little of the face sees this band. Change the depth or angle and look again.')+' These percentages describe simulated paths.')
   draw()
  },45)
 }
 function draw(){
  if(!scene)return
  let f=scene,p=layer==='line'?B.frame(f,+$('paperAt').value/100,true):f.base.slice()
  if(layer!=='line')for(let i=0;i<f.w*f.h;i++){
   let match=layer==='exit'?f.bottom[i]:f.through[i]===.73||f.through[i]>0&&f.through[i]<1
   if(match&&(layer==='exit'||Math.abs(f.hitX[i])<f.half)){
    let color=layer==='exit'?[249,104,83]:[255,181,36]
    for(let k=0;k<3;k++)p[i*4+k]=p[i*4+k]*.24+color[k]*.76
   }else if(layer==='motion'&&f.through[i]===1&&Math.abs(f.hitX[i])<f.half){
    for(let k=0;k<3;k++)p[i*4+k]*=.33
   }
  }
  sim.getContext('2d').putImageData(new ImageData(p,f.w,f.h),0,0)
  txt('simStamp','Model · '+deg(+$('simAngle').value))
  txt('simLegend',layer==='line'?'Drag across the picture. Look for a dark segment that moves inside the outline.':layer==='exit'?'Coral marks paths leaving through the bottom. Some miss the background strip.':'Gold marks paths reaching the wide dark band under the stone.')
  activate('simLayers','layer',layer);$('lineControls').hidden=layer!=='line'
 }
 function move(e){
  stop();layer='line'
  $('paperAt').value=clamp((pos(e,sim)[0]/sim.width-.5)/.45*100,-100,100);draw()
 }
 sim.onpointerdown=e=>{sim.setPointerCapture(e.pointerId);move(e)}
 sim.onpointermove=e=>{if(sim.hasPointerCapture(e.pointerId))move(e)}
 $('paperAt').oninput=()=>{stop();draw()}
 $('stripeCenter').onclick=()=>{stop();$('paperAt').value=0;draw()}
 $('stripePlay').onclick=()=>{
  if(play){stop();return}
  let first=performance.now(),f=t=>{
   if(which!=='demo'||t-first>=13000){stop();return}
   $('paperAt').value=95*Math.sin((t-first)/995);draw();play=requestAnimationFrame(f)
  }
  txt('stripePlay','Pause');play=requestAnimationFrame(f)
 }
 $('simLayers').onclick=e=>{if(e.target.dataset.layer){stop();layer=e.target.dataset.layer;draw()}}
 $('testModes').onclick=e=>{if(e.target.dataset.test)start(stone0,e.target.dataset.test)}
 $('testStart').onclick=()=>{start(stone0,'record');$('testIntro').scrollIntoView({block:'start'})}
 $('simReset').onclick=reset
 $('simShallow').onclick=()=>{$('simAngle').value=35;rebuild()}
 $('simDeep').onclick=()=>{$('simAngle').value=43;rebuild()}
 $('simAngle').oninput=$('simTilt').oninput=rebuild
 function guide(context,poly,w,h){
  let o=B.guides(poly,w,h)
  for(let [i,[x,y]] of o.points.entries()){
   circle(context,x,y,o.r+1,null,'#0f3242',Math.max(3,o.r*.55))
   circle(context,x,y,o.r+1,null,i<2?'#ffbd43':'#61ffcb',Math.max(1.6,o.r*.26))
  }
 }
 function drawSetup(){
  let w=rec.width=720,h=rec.height=472,g=rec.getContext('2d')
  g.fillStyle='#eff3f4';g.fillRect(0,0,w,h)
  g.fillStyle='#1a3445';g.fillRect(150,0,420,h)
  let s=O.mesh(params(examples[0])),pic=O.render(s,O.camera(),320,224,.0099,'gem',41)
  let c=canvas(320,224);c.getContext('2d').putImageData(new ImageData(pic.bytes,320,224),0,0)
  g.drawImage(c,200,124)
  guide(g,V.ellipse(360,236,288,202).poly,w,h)
  g.font='bold 22px system-ui';g.fillStyle='#fff';g.textAlign='center'
  g.fillText('Sliding black paper',360,46);g.fillText('Keep the phone still',360,440)
  g.fillStyle='#173c47';g.font='bold 19px system-ui'
  for(let x of [75,645]){g.fillText('Fixed',x,182);g.fillText('white',x,206)}
 }
 function paint(){
  if(!frames.length){drawSetup();return}
  let t=frames[index],w=rec.width=t.w,h=rec.height=t.h,g=rec.getContext('2d')
  g.drawImage(t.c,0,0)
  if(showing==='clean')return
  if(result&&showing==='mask'){
   let data=g.getImageData(0,0,w,h),px=data.data
   for(let j=0;j<result.mask.length;j++)if(result.region[j]){
    let color=result.mask[j]?[255,169,29]:!result.ok[j]?[110,122,141]:null
    if(!color)continue
    for(let k=0;k<3;k++)px[4*j+k]=px[4*j+k]*.34+.66*color[k]
   }
   g.putImageData(data,0,0)
  }
  let size=Math.max(1.3,Math.min(w,h)*.004)
  line(g,poly,'#072232',size*2.6,true);line(g,poly,'#7cf9d1',size,true)
  if(editing)poly.forEach(([x,y])=>circle(g,x,y,size*2.4,'#ffb52d','#092127',size))
  else if(poly.length>=3&&showing==='guide')guide(g,poly,w,h)
 }
 function present(){
  $('recordEdit').hidden=!frames.length;$('testResult').hidden=!result
  $('recordLegend').innerHTML=showing==='mask'&&result?swatch('#ffb530','Follows background')+swatch('#7b899e','Excluded'):showing==='clean'?'No overlay':swatch('#ffc453','Moving paper')+swatch('#73e8c0','Fixed white paper')
  if(!frames.length){drawSetup();return}
  let a=$('edgeActions'),r=$('recordStrip')
  a.replaceChildren();r.replaceChildren()
  $('recordSwitch').hidden=!result
  activate('recordSwitch','see',showing)
  if(editing){
   let ready=button('Use outline',()=>{editing=false;poly=V.hull(poly);showing='guide';say('Verify all four reference circles before testing.');present()},'primary')
   ready.disabled=poly.length<5
   a.append(ready);if(poly.length)a.append(button('Undo',()=>{poly.pop();present()}))
   if(auto.length)a.append(button('Auto outline',()=>{editing=false;poly=auto.slice();present()}))
  }else{
   a.append(button(result?'Run again':'Check response',analyze,'primary'),button('Trace edge',()=>{
    index=0;editing=true;poly=[];result=null;showing='guide'
    say('Tap five or more points around the edge of the stone. Leave the paper outside the outline.');present()
   }))
  }
  let indexes=result?result.ids:frames.map((_,i)=>i)
  if(!editing)for(let i of indexes){
   let f=frames[i],b=button('',()=>{index=i;present()},index===i?'on':'')
   let c=canvas(94,76),z=Math.min(c.width/f.w,c.height/f.h)
   c.getContext('2d').drawImage(f.c,(94-z*f.w)/2,(76-z*f.h)/2,f.w*z,f.h*z)
   b.append(c,f.label);r.append(b)
  }
  let on=r.querySelector('.on')
  if(on)r.scrollLeft=on.offsetLeft-r.offsetLeft-r.clientWidth/2
  if(result){
   let t=result,rep=t.rounds===2
   txt('resultTitle',!rep?'One cycle recorded':t.share<.025?'Little repeated change':t.central!=null&&t.central>=.28?'The center follows the paper':'Part of the face responds')
   let note=rep?'Inspect the gold region with a thin dark line. A broad response is a reason to check transmission, not a cut grade.':'Repeat a second cycle. One pass cannot rule out a moving reflection.'
   if(t.share<.025)note='A weak result can come from the geometry, an opaque area, or light missing the band. Try a second orientation.'
   $('resultSummary').innerHTML=stats([['Usable face',pct(t.usable,0)],['Responds',pct(t.share,0)],['Center',t.central==null?'—':pct(t.central,0)]])+'<p>'+note+'</p><p class=small>'+t.rounds+' cycle'+(rep?'s':'')+' · minimum paper change '+fmt(t.swing,0)+' / 255 · median return drift '+fmt(t.drift,0)+' / 255. Percentages use readable pixels only.</p>'
  }
  paint()
 }
 function analyze(){
  result=null;txt('recordProbe','')
  try{
   result=B.trial(frames,poly,sourceVideo)
   index=result.ids[0];showing='mask'
   say('Tap a spot on the stone to see how its brightness changed. Choose Original to verify each selected frame.')
  }catch(e){showing='guide';say(e.message)}
  present()
 }
 rec.onclick=e=>{
  if(!frames.length)return
  let [x,y]=pos(e,rec)
  if(editing){if(poly.length<42)poly.push([x,y]);present();return}
  if(!result)return
  let w=result.w,j=(y|0)*w+(x|0)
  if(!result.ok[j]){txt('recordProbe','Choose a readable spot farther inside the stone.');return}
  let val=result.ids.map(i=>frames[i].y[j])
  txt('recordProbe','Recorded brightness from 0 to 255 · '+result.ids.map((v,i)=>(i%2?'black ':'white ')+val[i]).join(' · ')+'. '+(result.mask[j]?'This area changed with the background.':'This area did not meet the test.'))
 }
 $('recordSwitch').onclick=e=>{if(e.target.dataset.see){showing=e.target.dataset.see;present()}}
 $('toNotes').onclick=()=>{
  if(!result||stone0===null)return
  let t=result,note='Background check · '+t.rounds+' cycle(s) · '+pct(t.share,0)+' of readable pixels responded · '+pct(t.usable,0)+' usable. Check with a line.'
  if(!(stone0.notes||'').includes(note))stone0.notes=((stone0.notes||'')+'\n'+note).trim()
  txt('recordProbe','Result added to '+stone0.title+'. Save the stone in Notebook to keep it.')
 }
 $('saveTest').onclick=()=>{
  let orig=showing;showing='mask';paint()
  let c=canvas(860,145+Math.round(810*rec.height/rec.width)),g=c.getContext('2d')
  g.fillStyle='#112938';g.fillRect(0,0,c.width,c.height)
  g.fillStyle='#fff';g.font='bold 28px Georgia';g.fillText(stone0.title+' · background response',25,43,806)
  g.drawImage(rec,25,63,810,c.height-145);g.fillStyle='#ffcd75';g.font='22px system-ui'
  g.fillText('Gold · '+pct(result.share,0)+' of readable pixels responded over '+result.rounds+' cycle(s)',25,c.height-48,806)
  g.fillStyle='#dce8ec';g.fillText('Gray excludes unreadable pixels. Confirm visually before judging a cut.',25,c.height-17,806)
  showing=orig;paint();png(c,'background-test')
 }
 function sample(media,label){
  let c=resized(media,622),p=pixels(c)
  return {c,w:c.width,h:c.height,y:B.gray(p),label}
 }
 async function record(file,token){
  let url=URL.createObjectURL(file),v=playing=mk('video')
  v.playsInline=true;v.muted=true;v.preload='auto'
  try{
   await new Promise((ok,no)=>{
    let timer=setTimeout(()=>no(Error('Opening took too long. Try three or five photos.')),12000)
    v.onloadeddata=()=>{clearTimeout(timer);v.pause();ok()}
    v.onerror=()=>{clearTimeout(timer);no(Error('This clip did not decode. Try an H.264 MP4 or stills.'))}
    v.src=url;v.load();v.play()?.catch(()=>{})
   })
   if(token!==job)return []
   let end=v.duration-.06
   if(!Number.isFinite(end)||end<2||end>35)throw Error('Choose a clip from 2 to 35 seconds. About 8 seconds works well.')
   let n=clamp(Math.ceil(end*4),15,44),out=[]
   for(let i=0;i<n;i++){
    let t=(i+.35)*end/n
    say('Reading the background · '+(i+1)+' / '+n)
    await seek(v,t);if(token!==job)return []
    out.push(sample(v,fmt(t,1)+' s'))
   }
   return out
  }finally{v.onloadeddata=v.onerror=null;v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(url);if(playing===v)playing=null}
 }
 $('pickStripe').onclick=()=>$('stripeFiles').click()
 $('stripeFiles').onchange=async()=>{
  let files=[...$('stripeFiles').files];$('stripeFiles').value='';if(!files.length)return
  let video=f=>f.type.startsWith('video/')||/\.(mp4|mov|m4v|webm)$/i.test(f.name)
  let clip=files.length===1&&video(files[0])
  if(!clip&&(![3,5].includes(files.length)||files.some(video))){say('Choose one video, or three or five stills in white, black, white order.');return}
  let token=++job
  $('pickStripe').disabled=true
  try{
   let list=[]
   if(clip)list=await record(files[0],token)
   else for(let [i,f] of files.entries()){
    let url=URL.createObjectURL(f)
    try{let im=await loading(url);if(token!==job)return;list.push(sample(im,'View '+(i+1)))}
    finally{images.delete(url);URL.revokeObjectURL(url)}
   }
   if(token!==job)return
   let t=list[0],p=pixels(t.c)
   let choices=['normal','outline'].flatMap(mode=>V.photos(p,t.w,t.h,mode)).filter(f=>f.V>32&&B.guides(f.poly,t.w,t.h).ok)
   let merit=f=>f.L*f.V/(1+30*((f.x/t.w-.5)**2+(f.y/t.h-.5)**2))
   let best=choices.sort((a,b)=>merit(b)-merit(a))[0]
   index=0;frames=list;sourceVideo=clip;result=null;poly=auto=best?.poly||[];showing='guide';editing=!best
   txt('recordLabel','Check the outline · '+stone0.title);txt('recordProbe','')
   say(editing?'Tap at least five points around the stone in the first white view.':'Check the outline and sample circles. Trace the edge if necessary.')
   present()
  }catch(e){if(token===job)say(e.message)}
  finally{if(token===job)$('pickStripe').disabled=false}
 }
 return {start,leave}
})()
