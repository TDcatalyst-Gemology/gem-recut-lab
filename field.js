'use strict'
const Field=(()=>{
 let mode='pair',owner=null,request=0,choice=[],views=[],rotation=0,zoom=1,point=[0,0],picked=false,layerName='color'
 let questions=[],step=0,score=0
 function leave(){Stripe.leave();request++}
 function restore(){owner=null;mode='pair';layerName='color'}
 function start(next='pair'){
  if(owner!==active||choice[0]!==active.pick||!active.demo&&!active.frames[choice[1]]){
   owner=active;picked=false;point=[0,0];rotation=0;zoom=1
   let i=active.pick,frames=active.frames
   let other=frames.map((f,j)=>({f,j})).filter(t=>t.j!==i).sort((a,b)=>{
    let quality=t=>t.f.V*t.f.focus*(1-t.f.glare)*(Number.isFinite(t.f.time)===Number.isFinite(frames[i].time)?2:1)
    return quality(b)-quality(a)
   })
   choice=[i,active.demo?1:other[0]?.j??i]
  }
  showLesson(next)
 }
 function showLesson(next){
  leave();mode=next
  $('pairEvidence').hidden=mode!=='pair'
  for(let [name,id] of [['pair','fieldPair'],['quiz','fieldQuiz'],['test','fieldTest']])$(id).hidden=mode!==name
  if(mode==='test'){Desk.windowNotes();Stripe.start(active,active.demo||active.ring||active.field?.phenomenon?'demo':'record');return}
  if(mode==='quiz'){buildQuiz();return}
  pair()
 }
 function stamp(f,j){return f.time==null?f.label||'View '+(j+1):fmt(f.time)+' s'}
 async function sample(a,i){
  let f=a.frames[i],raw,display
  if(a.demo){
   let m=O.mesh(params(a)),cam=O.camera(0,i?11:0),w=342,h=302,u=Math.max(m.k/145,1/124)
   let im=O.render(m,cam,w,h,u,'gem',i?78:27,2)
   raw=display=canvas(w,h)
   let g=raw.getContext('2d');g.putImageData(new ImageData(im.bytes,w,h),0,0)
   let poly=V.hull(m.p.map(p=>{let [x,y]=O.project(p,cam);return [x/u+w/2,h/2-y/u]}))
   f={...V.box(poly),poly,rgb:a.rgb,focus:1,glare:0}
  }else{
   let picture=await loading(f.src)
   raw=block(picture)
   display=(await Detail.prepare(picture,f)).image
  }
  let data=pixels(raw),map=V.evidence(data,raw.width,raw.height,f)
  return {f,raw,display,map,data}
 }
 function draw(view,c,j,mag=false,bare=false){
  let {raw,f,display,map}=view,w=c.width,h=c.height,g=c.getContext('2d')
  let angle=j?rotation*Math.PI/2+(Math.cos(f.angle-views[0].f.angle)<0?Math.PI:0):0
  let k=(mag?2.35:zoom)*Math.min(.81*w,.89*h)/f.L
  let dx=mag||zoom!==1?point[0]:0,dy=mag||zoom!==1?point[1]:0
  let ox=w/2-dx*f.L*k/2,oy=h/2-dy*f.L*k/2
  if(!mag)view.frame={ox,oy,k}
  g.fillStyle='#102736';g.fillRect(0,0,w,h)
  g.save();g.translate(ox,oy);g.scale(k,k);g.rotate(angle-f.angle);g.translate(-f.x,-f.y)
  let pic=bare||layerName==='raw'||(!active.demo&&active.frames.length===1&&j===0)?raw:display
  g.imageSmoothingQuality='high';g.drawImage(pic,0,0,raw.width,raw.height)
  g.restore()
  if(bare)return
  if(layerName==='tone'){
   let im=g.getImageData(0,0,w,h),d=im.data
   for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=(d[i]+2*d[i+1]+d[i+2])>>2
   g.putImageData(im,0,0)
  }
  if(layerName==='flags'){
   let n=V.N
   g.save();g.translate(ox,oy);g.rotate(angle);g.scale(k*f.L/n,k*f.V/n);g.globalAlpha=.58
   for(let i=0;i<map.mask.length;i++){let t=map.mask[i];if(t){g.fillStyle=hue[t];g.fillRect(i%n-n/2,(i/n|0)-n/2,1,1)}}
   g.restore()
  }
  let px=ox+point[0]*k*f.L/2,py=oy+point[1]*k*f.L/2
  circle(g,px,py,mag?14:19,'','#081e2aab',5);circle(g,px,py,mag?14:19,'','#fff9df',2.5)
  let u=point[0],v=point[1],co=Math.cos(angle),si=Math.sin(angle)
  let [x,y]=V.local(f,u*co+v*si,(v*co-u*si)*f.L/f.V)
  let values=[],r=Math.max(1,Math.floor(f.V*.035))
  for(let yy=Math.round(y)-r;yy<=Math.round(y)+r;yy++)for(let xx=Math.round(x)-r;xx<=Math.round(x)+r;xx++){
   if(xx<0||yy<0||xx>=raw.width||yy>=raw.height||!V.contains(f.poly,xx,yy))continue
   let t=4*(yy*raw.width+xx),p=view.data
   values.push((p[t]+2*p[t+1]+p[t+2])/4)
  }
  return values.length?fmt(V.median(values),0)+'/255':'Off stone'
 }
 function paint(){
  if(views.length!==2)return
  activate('pairLayers','layer',layerName)
  $('pairLegend').innerHTML=layerName==='flags'?swatch(hue[1],'Pale')+swatch(hue[2],'Dark')+swatch(hue[3],'Glare'):''
  let light=views.map((v,i)=>{draw(v,v.c,i);return draw(v,v.loupe,i,true)})
  txt('pairRead','Original brightness near the marker · A '+light[0]+' · B '+light[1]+'. Exposure can change between views.')
  const carry=picked&&!active.demo
  txt('pairInspect',carry?'Inspect this spot in A':'Inspect A')
  txt('pairMotion',active.demo?'Practice tracking':carry?'Track this spot':'Track A')
  txt('pairTouch',carry?'The circles share a relative position. Inspect or Track pins this spot in frame A.':active.demo?'Tap either gem to move both magnifiers. Tracking uses a separate practice clip.':'Tap a spot in either image. Match the same detail in both magnifiers before pinning it in A.')
  $('pairClear').disabled=!picked&&rotation===0&&zoom===1
  txt('pairZoom',zoom===1?'Zoom in':'Zoom out')
 }
 function task(){
  let a=active,special=a.field?.phenomenon,one=!a.demo&&a.frames.length===1
  $('pairLayers').querySelector('[data-layer=raw]').hidden=a.demo||one
  $('pairLayers').querySelector('[data-layer=color]').textContent=a.demo||one?'Color':'Clear'
  let [x,y]=views.map(t=>t.f)
  let metrics=a.demo?[['A tilt','0°'],['B tilt','11°'],['Material',a.mat]]:[['A width',fmt(x.V,0)+' px'],['B width',fmt(y.V,0)+' px'],['A glare',pct(x.glare,1)],['B glare',pct(y.glare,1)]]
  $('pairStats').innerHTML=stats(metrics)
  txt('pairType',a.demo?'Practice · rendered':a.shape+' · '+(a.mat==='Unknown'?'Material unknown':a.mat+' assumed'))
  let steps=special&&!['Opal','Lab opal'].includes(a.mat)?['Check the outer surface','Inspect the edges for a seam, then move the light to see where the surface changes. Use a side view for layers.']:special?['Follow the colors','Rock the stone gently. Look for the positions where colored flashes appear and disappear. Judge the pattern separately from facet brightness.']:
   a.ring?['Check the setting','Find each prong first. Does a dark patch mirror one of them? Rotate the whole ring under diffuse light before blaming a facet.']:
   one?['Inspect the edges','Find the sharpest edge inside the gem. Compare the raw and processed versions. A detail seen only in the smoothed view needs another capture.']:
   ['Emerald','Asscher','Baguette'].includes(a.shape)?['Follow a step','Start with a long band near the rim. Follow it toward the center. Does it stay dark, or turn bright as the view changes?']:
   a.shape==='Oval'?['Trace the center','Start in the middle and work toward both ends. Does a pale area stay in place? A moving reflection can resemble an opening. A background change is a stronger test.']:
   ['Compare opposite sides','Find one dark or bright edge. Compare the opposite edge in both views. If the pattern follows the light, change the lighting and try again.']
  txt('pairTask',steps[0]);txt('pairPrompt',steps[1])
  txt('pairLimit',special?'The transparent faceting model does not apply to this study.':a.demo?'Lighting and tilt both change in this example. Try the window test to isolate the background.':(Math.min(x.V,y.V)<90?'Small crop. Use it for broad patterns only. ':'')+(one?'Both images use the same pixels.':'The magnifiers line up relative positions. Check orientation by a distinctive feature.'))
  $('pairRotate').hidden=one
  $('pairMotion').hidden=!a.demo&&(!Number.isFinite(x.time)||a.frames.filter(f=>Number.isFinite(f.time)).length<3)
 }
 async function pair(){
  let id=++request,a=active;views=[]
  for(const id of ['pairInspect','pairMotion','pairZoom','pairRotate','pairClear'])$(id).disabled=true
  $('pairPics').replaceChildren();$('pairLoupes').replaceChildren()
  txt('pairMode','Preparing views…')
  try{
   let data=await Promise.all(choice.map(i=>sample(a,i)))
   if(id!==request)return
   views=data
  let one=!a.demo&&a.frames.length===1;if((one||a.demo)&&layerName==='raw')layerName='color'
   txt('pairMode',a.demo?'Simulation':one?'One crop':'Matched scale')
   views.forEach((v,i)=>{
    let holder=mk('div'),c=v.c=canvas(512,458),lens=v.loupe=canvas(440,196),name=i?'B':'A'
    c.setAttribute('aria-label','View '+name+' · tap to examine a detail')
    let cap=mk('div','pairPicker'),tag=mk('b');tag.textContent=name;cap.append(tag)
    if(a.demo||one)cap.append(a.demo?(i?'Tilted':'Face-up'):(i?'Clear':'Original'))
    else{
     let select=mk('select');select.setAttribute('aria-label','Choose frame '+name)
     a.frames.forEach((f,j)=>{let o=mk('option');o.value=j;o.textContent=stamp(f,j);o.selected=choice[i]===j;select.append(o)})
     select.onchange=()=>{let old=choice[i];choice[i]=+select.value;if(choice[1-i]===choice[i])choice[1-i]=old;rotation=0;pair()}
     cap.append(select)
    }
    holder.append(c,cap);$('pairPics').append(holder);$('pairLoupes').append(lens)
    c.onclick=e=>{
     let [x,y]=pos(e,c),{ox,oy,k}=v.frame
     picked=true;point=[clamp(2*(x-ox)/k/v.f.L,-1,1),clamp(2*(y-oy)/k/v.f.L,-1,1)]
     paint()
    }
   })
   for(const id of ['pairInspect','pairMotion','pairZoom','pairRotate'])$(id).disabled=false
   paint();task()
  }catch(e){if(id===request){txt('pairMode','View unavailable. Try another photo.');console.error(e)}}
 }
 function focusA(){
  if(views.length!==2)return
  if(!active.demo){
   const f=views[0].f,u=point[0],v=point[1]*f.L/f.V
   if(picked&&!V.contains(f.poly,...V.local(f,u,v)))return toast('Choose a spot inside the outline of A, or reset the views.')
   useFrame(choice[0])
   if(picked){Study.pin(active,u,v);spot=10}
  }
  layer='flags';return go('inspect')
 }
 $('pairRotate').onclick=()=>{rotation=(rotation+1)%4;paint()}
 $('pairClear').onclick=()=>{picked=false;point=[0,0];zoom=1;rotation=0;paint()}
 $('pairZoom').onclick=()=>{zoom=zoom===1?1.8:1;paint()}
 $('pairInspect').onclick=focusA
 $('pairMotion').onclick=async()=>{await focusA();if(screen==='inspect')Motion.open()}
 $('pairLayers').onclick=e=>{if(e.target.dataset.layer){layerName=e.target.dataset.layer;paint()}}
 $('compareOpen').onclick=()=>go('learn')
 $('openLab').onclick=()=>go('learn',true,'test')
 function buildQuiz(){
  let a=active,one=!a.demo&&a.frames.length===1
  questions=[]
  let ask=(q,right,other,why)=>questions.push({q,right,other,why})
  if(!a.demo&&!one){
   let [x,y]=choice.map(i=>Math.round(a.frames[i].V))
   ask('Which crop gives you more pixels across the short axis?',x===y?'Equal width':x>y?'A':'B',['A','B','Equal width'],'A spans '+x+' pixels and B spans '+y+'. Compare glare and edge sharpness too. Both images were enlarged for this exercise.')
  }
  if(['Opal','Lab opal'].includes(a.mat))ask('Which observation helps assess play-of-color?','Where color flashes appear through a tilt',['A simulated exit percentage','The exact outline ratio'],'Track pattern coverage as the viewing angle changes.')
  else if(a.field?.phenomenon)ask('Which view is most useful for checking a seam?','A clear side view',['A blurred top view','A simulated map'],'Turn the stone and see whether the boundary continues around the side.')
  else if(a.ring)ask('Which area deserves extra caution on this ring?','The region beside each prong',['Every blue area','Only the center'],'A prong can reflect into the stone or block a facet.')
  else ask('How would you test whether a pale patch is a window?','Hold the stone still and change the backing',['Increase the camera sharpening','Count the visible facets'],'Look for the patch to change with the backing and change back on a repeat. Hold exposure and lighting steady.')
  ask('Which feature can you estimate from a single, level face-up view without a ruler?','The length-to-width ratio',['The exact carat weight','The pavilion angle'],'Both outline spans share the same scale. Depth and weight require additional evidence.')
  ask('What can a dark area tell you on its own?','Where to check again',['The facet angle is too steep','The stone has an inclusion'],'Change the camera position and lighting slightly. Reflections, obstruction and body color can also look dark.')
  ask('What if the simulation shows a large patch of bottom exits?','Test that region on the real stone',['The actual stone must have a window','Recutting will increase its value'],'A modeled ray can leave through the bottom and miss the background strip. The real facet layout may differ too.')
  ask('With 80% weight retained and zero fees, what price increase per carat breaks even?','25%',['20%','80%'],'With 0.8 of the weight left, each carat must fetch 1 ÷ 0.8 = 1.25 times as much. Cutting fees raise this further.')
  step=score=0;quiz()
 }
 async function quiz(){
  let id=++request,body=$('quizBody'),q=questions[step],n=questions.length
  body.replaceChildren();$('quizProgress').max=n;$('quizProgress').value=step
  txt('quizCount',q?'Question '+(step+1)+' of '+n:score+' of '+n+' correct')
  if(!q){
   let done=mk('h2');done.textContent='Try a different stone'
   body.append(done,button('Back to compare',()=>go('learn'),'primary'),button('Try again',buildQuiz));return
  }
  if(step===0){
   let duo=mk('div','duo quizViews');body.append(duo)
   try{
    let data=await Promise.all(choice.map(j=>sample(active,j)))
    if(id!==request)return
    views=data;zoom=1;rotation=0
    data.forEach((v,j)=>{let c=canvas(412,340),box=mk('div');draw(v,c,j,false,true);box.append(c,j?'B':'A');duo.append(box)})
   }catch{duo.replaceChildren('Images unavailable')}
  }
  let head=mk('h2');head.textContent=q.q;body.append(head)
  let group=mk('div','answers'),why=mk('p','call');body.append(group);let options=Array.from(new Set([...q.other,q.right]))
  for(let i=options.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[options[i],options[j]]=[options[j],options[i]]}
  for(let option of options){
   let b=button(option,()=>{
    let ok=option===q.right;if(ok)score++
    for(let el of group.children){el.disabled=true;if(el.textContent===q.right)el.classList.add('correct')}
    if(!ok)b.classList.add('miss')
    why.textContent=(ok?'Correct. ':q.right+'. ')+q.why
    body.append(why,button(step===n-1?'See score':'Next question',()=>{step++;quiz()},'primary'))
   });group.append(b)
  }
 }
 $('quizReview').onclick=()=>go('learn')
 $('startQuiz').onclick=()=>go('learn',true,'quiz')
 return {start,restore,leave,current:()=>mode}
})()
