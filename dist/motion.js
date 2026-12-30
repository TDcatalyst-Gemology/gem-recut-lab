'use strict'
const Motion=(()=>{
 const T=Tracker,N=V.N,view=$('movPic'),colors=['','#ffbe54','#bd99ff','','#6ad8ee']
 let drift,split=null,rows=[],index=0,region=[],startArea=[],kind=1,roll=null,summary=null,transform=null,timer=null,job=0,ref=null,synthetic=false,layerType='mark'
 function stop(){clearInterval(timer);timer=null;txt('movPlay','Play');job++}
 function practice(){
  let ls=[],m=O.mesh(params()),w=302,h=250
  for(let i=0;i<6;i++){
   let cam=O.camera((i-2.5)*2.6,Math.sin(i)*5),k=Math.max(m.k/127,1/103),im=O.render(m,cam,w,h,k,'gem',25+i*27)
   let c=canvas(w,h),g=c.getContext('2d');g.putImageData(new ImageData(im.bytes,w,h),0,0)
   g.globalCompositeOperation='destination-over';g.fillStyle='#172f40';g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over'
   let poly=V.hull(m.p.map(p=>{let [x,y]=O.project(p,cam);return [x/k+w/2,h/2-y/k]}))
   let f={...V.box(poly),poly,time:i,focus:1,glare:0,fill:.76}
   ls.push({f,c,p:pixels(c)})
  }
  return ls
 }
 function register(o,reverse=false){
  let fit=T.align(ref,o.f,reverse)
  if(!fit||fit.fitError>.115)return null
  return {...o,fit,reverse,map:T.map(fit,o.p,o.c.width,o.c.height)}
 }
 async function open(restore=null){
  if(patchTarget)resetSearch()
  if(restore?.version!==1)restore=null
  let selection=areas[spot],observed=layer==='flags'&&!active.demo,stone0=active
  if(layer==='change'||layer==='predict')selection=null
  go('motion');stop()
  let task=job
  synthetic=!!active.demo;rows=[];index=0;roll=null;layerType='mark'
  $('movPanels').hidden=true;txt('movMsg','Aligning outlines and measuring changes…');txt('movCase',synthetic?'Practice · simulated light sweep':active.title+' · video observations')
  await new Promise(ok=>setTimeout(ok,15))
  try{
   if(task!==job)return
   let list=synthetic?practice():await Promise.all(active.frames.map(async(f,i)=>{
    if(!Number.isFinite(f.time))return null
    let c=block(await loading(f.src));return {f,c,p:pixels(c),i}
   }))
   if(task!==job||stone0!==active)return
   list=list.filter(Boolean).sort((a,b)=>a.f.time-b.f.time)
   ref=synthetic?list[0].f:capture()
   rows=list.map((o,i)=>register(o,!!restore?.flipped[i])).filter(Boolean)
   if(rows.length<3||!rows.some(o=>o.f===ref))throw Error('Too few comparable views. Choose a sharper reference frame or film a steadier sweep with the face nearly level.')
   index=rows.findIndex(o=>o.f===ref)
   kind=observed&&selection?.tag===2?2:1
   startArea=observed&&[1,2].includes(selection?.tag)?selection.q.slice():T.around(selection?.u||0,selection?.v||0,.21)
   if(restore){
    startArea=restore.area;kind=restore.kind
    index=clamp(restore.index,0,rows.length-1);layerType=restore.layer
   }
   region=startArea
   if(synthetic){
    let areas=V.regions([rows[0].map],ref),a=areas.find(t=>t.tag===1&&Math.hypot(t.u,t.v)<.65)||areas.find(t=>t.tag===2)
    if(a){startArea=region=a.q;kind=a.tag}
   }
   $('movPanels').hidden=false
   $('movSeek').max=rows.length-1
   txt('movMsg',(synthetic?'Simulated images. ':'')+rows.length+' of '+list.length+' views aligned by the outer edge. Tap the stone to follow another spot.')
   $('movMatch').hidden=synthetic||!!active.field?.phenomenon
   $('movPortable').hidden=$('movUse').hidden=$('movTest').hidden=synthetic
   $('movTest').hidden=synthetic||!!active.ring||!!active.field?.phenomenon
   $('movRecut').hidden=!!(active.ring||active.field?.phenomenon||active.checked&&!active.checked.ok);txt('movRecut',synthetic?'Explore recuts':'Test this area in Recut')
   $('movTimeline').replaceChildren()
   rows.forEach((row,j)=>{
    let b=button('',()=>select(j)),c=canvas(112,96)
    b.setAttribute('aria-label',stamp(row));b.append(c);$('movTimeline').append(b)
   })
   update()
  }catch(e){if(task===job)txt('movMsg',e.message)}
 }
 const stamp=r=>synthetic?'View '+(r.f.time+1):fmt(r.f.time)+' s'
 function update(){
  let ri=rows.findIndex(r=>r.f===ref)
  roll=T.assess(rows,region,kind,ri)
  let others=rows.filter(r=>r.f!==ref)
  summary=T.summary(others.length>=3?others:rows)
  drift=T.sensitivity(rows,region,kind,ri)
  split=T.halves(rows,region,kind,ri)
  $('movSplit').innerHTML=split?'<b>Do both sides behave alike?</b>'+stats([['Left half',pct(split.left,0)],['Right half',pct(split.right,0)]])+'<p class=small>Average '+(kind===1?'pale':'dark')+' coverage over '+split.n+' comparison views. The selected area is split down its middle as shown on screen.</p>':''
  $('movRobust').hidden=roll.n<3
  const range=drift.lo===drift.hi?String(drift.lo):drift.lo+'–'+drift.hi
  txt('movDrift',roll.n<3?'':'With a small shift in alignment, '+range+' of '+drift.n+' comparison views meet the 40% test.')
  $('movSense').innerHTML=stats([30,40,50,60].map((t,i)=>['At least '+t+'%',roll.counts[i]+' / '+roll.n]))+'<p class=small>Higher cutoffs require more of the area to match. These cutoffs are for comparing images and have no grading significance.</p>'
  $('movSense').innerHTML+='<b>Alignment check</b><p class=small>For each comparison, shift the tracked area one cell on a 52 × 52 grid in eight directions. The range shows how much that view changes. Glare and unreadable positions are skipped.</p><table><tr><th>View</th><th>Coverage range</th><th>40% test</th></tr>'+drift.frames.map((a,i)=>a?'<tr><td>'+stamp(rows[i])+'</td><td>'+pct(a.lo,0)+'–'+pct(a.hi,0)+'</td><td>'+(a.lo>=.4?'Stays above':a.hi<.4?'Stays below':'Crosses')+'</td></tr>':'').join('')+'</table>'
  $('movLayers').querySelector('[data-track=repeat]').disabled=others.length<3
  if(others.length<3&&layerType==='repeat')layerType='mark'
  activate('movKinds','kind',String(kind))
  let title={insufficient:'Too few clear views',repeats:'The pattern repeats',changes:'The pattern shifts',weak:'Little overlap'}[roll.status]
  $('movFinding').innerHTML='<div class=movStat><strong>'+roll.repeat+' / '+roll.n+'</strong><b>'+title+'</b></div><p>'+ (roll.n?'In '+roll.repeat+' of '+roll.n+' other usable views, at least 40% of this area looks '+(kind===1?'pale':'dark')+' relative to the rest of the stone. The reference is excluded.':'Try an area nearer the center.')+'</p>'
  let advice=roll.status==='insufficient'?'Film closer with diffuse light.':kind===2?'Move the phone and the lamp separately. A dark band that follows the phone can be obstruction.':roll.status==='repeats'?'Worth a window test. Look straight down and slide a thin dark line under the stone. Can you see the line move through this patch?':'A changing patch can reflect a moving light. Repeat with the phone still and move only the lamp.'
  if(active.ring)advice='A setting can obstruct the view. Leave the stone mounted and repeat under soft light.'
  if(synthetic)advice='These are simulated light changes on one fixed design. A repeating color pattern alone cannot establish a window.'
  txt('movNext',advice)
  let bars=$('movBars');bars.replaceChildren()
  rows.forEach((r,j)=>{
   let b=button('',()=>select(j)),f=roll.frames[j]
   b.innerHTML='<span>'+stamp(r)+(r.f===ref?' <small>Ref</small>':'')+'</span><span class=movBar><i style="width:'+100*f.share+'%;background:'+colors[kind]+'"></i></span><b>'+(f.ok?pct(f.share,0):'—')+'</b>'
   bars.append(b)
   paint($('movTimeline').children[j].firstChild,r,'photo',true)
  })
  draw()
 }
 function paint(c,row,type,thumb=false,fixed=false){
  let {w,h,g,px}=thumb||fixed?{w:c.width,h:c.height,g:c.getContext('2d'),px:fixed?2:1}:bounds(c,980)
  let f=row.fit,k=ref.L/ref.V
  let scale=Math.min(w*.82/k,h*.77)/2,cos=Math.cos(f.angle),sin=Math.sin(f.angle)
  let pt=(x,y)=>[w/2+scale*k*x,h/2+scale*y]
  g.save();g.fillStyle='#0e2636';g.fillRect(0,0,w,h)
  g.translate(w/2,h/2);g.scale(2*k*scale/f.L,2*scale/f.V);g.rotate(-f.angle);g.drawImage(thumb||type==='photo'?row.c:Detail.enhance(row.c),-f.x,-f.y,row.c.width,row.c.height);g.restore()
  if(thumb)return
  if(!fixed)transform={scale,k,w,h}
  if(type==='photo')return
  g.save()
  let set=new Set(region)
  for(let i=0;i<N*N;i++){
   let x=i%N,y=i/N|0,[a,b]=pt(2*x/N-1,2*y/N-1),dx=2*k*scale/N,dy=2*scale/N
   let tag=type==='repeat'?summary.mask[i]:set.has(i)&&row.map.mask[i]===kind?kind:0
   if(tag){g.fillStyle=colors[tag]+(tag===4?'70':'a3');g.fillRect(a,b,dx+.4,dy+.4)}
  }
  g.beginPath()
  for(let j of region){
   let x=j%N,y=j/N|0
   for(let [dx,dy,u,v,off] of [[0,0,1,0,-N],[0,1,1,1,N],[0,0,0,1,-1],[1,0,1,1,1]]){
    if(set.has(j+off))continue
    g.moveTo(...pt(2*(x+dx)/N-1,2*(y+dy)/N-1));g.lineTo(...pt(2*(x+u)/N-1,2*(y+v)/N-1))
   }
  }
  for(let [color,z] of [['#0a2130',3.5],['#f7ffff',1.65]]){g.lineWidth=px*z;g.strokeStyle=color;g.stroke()}
  if(split&&type==='repeat'){
   let x=pt(2*split.split/N-1,0)[0]
   g.setLineDash([4*px,4*px])
   line(g,[[x,h*.14],[x,h*.86]],'#ffffffa8',1.3*px)
  }
  g.restore()
 }
 function draw(){
  if(screen!=='motion'||!roll)return
  let r=rows[index],f=roll.frames[index]
  paint(view,r,layerType)
  activate('movLayers','track',layerType)
  txt('movStamp',stamp(r)+(r.f===ref?' · reference':'')+' · '+(layerType==='repeat'?'across views':synthetic?'simulation':'aligned'))
  txt('movTime',synthetic?'Simulation':'Recorded view')
  $('movSeek').value=index
  $('movFlip').disabled=r.f===ref
  txt('movFlip',r.reverse?'Undo flip':'Flip view')
  txt('movPoint',(f.ok?pct(f.share,0)+' of the tracked area is '+(kind===1?'pale':'dark')+' in this view.':'Not enough clear pixels in this view.')+(synthetic?'':' Short span '+Math.round(r.f.sourceV||r.f.V)+' px.'))
  $('movLegend').innerHTML=layerType==='repeat'?swatch(colors[1],'Often pale')+swatch(colors[2],'Often dark')+swatch(colors[4],'Variable'):layerType==='mark'?swatch('#fff','Tracked boundary')+swatch(colors[kind],kind===1?'Pale now':'Dark now'):'Aligned view · no marks'
  for(let el of [$('movBars'),$('movTimeline')])[...el.children].forEach((b,i)=>{b.classList.toggle('on',i===index);b.setAttribute('aria-pressed',i===index?'true':'false')})
 }
 function select(i){stop();index=i;draw()}
 $('movPlay').onclick=()=>{if(timer){stop();return}txt('movPlay','Pause');timer=setInterval(()=>{index=(index+1)%rows.length;draw()},850)}
 $('movSeek').oninput=e=>select(+e.target.value)
 $('movLayers').onclick=e=>{if(e.target.dataset.track){layerType=e.target.dataset.track;draw()}}
 $('movKinds').onclick=e=>{if(e.target.dataset.kind){kind=+e.target.dataset.kind;update()}}
 $('movReset').onclick=()=>{stop();region=startArea;index=rows.findIndex(t=>t.f===ref);layerType='mark';update()}
 $('movFlip').onclick=()=>{
  stop();let t=rows[index],r=register(t,!t.reverse)
  if(r){rows[index]=r;update()}else toast('Reversed outline does not match closely enough.')
 }
 view.onclick=e=>{
  if(!transform)return
  stop()
  let [x,y]=pos(e,view),{w,h,scale,k}=transform,u=(x-w/2)/scale/k,v=(y-h/2)/scale
  let q=T.around(u,v)
  if(q.filter(i=>summary.cells[i].good).length<10){toast('Choose an area inside the stone.');return}
  region=q;layerType='mark';update()
 }
 $('movUse').onclick=()=>{
  let row=rows[index],a=region.reduce((p,j)=>[p[0]+2*(j%N+.5)/N-1,p[1]+2*((j/N|0)+.5)/N-1],[0,0])
  let [u,v]=V.normalized(row.f,...V.local(row.fit,a[0]/region.length,a[1]/region.length))
  useFrame(row.i)
  Study.pin(active,u,v)
  spot=10;layer='flags';resetSearch();go('inspect')
 }
 $('movMatch').onclick=()=>{
  if(!region.length||synthetic)return
  let u=0,v=0
  for(const j of region){u+=2*(j%N+.5)/N-1;v+=2*((j/N|0)+.5)/N-1}
  stop();go('ideal',true,'pair',{u:u/region.length,v:v/region.length,tag:4})
 }
 $('movTest').onclick=()=>{stop();go('learn',true,'test')}
 $('movRecut').onclick=()=>{
  resetSearch()
  if(!synthetic)patchTarget={cells:region.slice(),row:rows.find(r=>r.f===ref),kind}
  go('cut')
  if(!$('runCut').disabled)$('runCut').click()
 }
 $('movExport').onclick=()=>report(false)
 $('movSave').onclick=()=>report(true)
 function report(replay){
  stop()
  let addMap=rows.length>=4
  let c=canvas(1120,191+Math.ceil((rows.length+Number(addMap))/2)*413+205+(replay?48:0)),g=c.getContext('2d')
  const label=(s,x,y,color='#e6f1f6',font='24px system-ui',width=1020)=>{
   g.fillStyle=color;g.font=font;g.fillText(s,x,y,width)
  }
  g.fillStyle='#0a2030';g.fillRect(0,0,c.width,c.height)
  label((synthetic?'Simulation':active.title)+'   /   Motion study',36,62,'#ffffff','bold 43px Georgia')
  let tone=kind===1?'pale':'dark',other=roll.repeat+' of '+roll.n+' other views'
  label(other+' show at least 40% '+tone+' coverage.',36,114,'#99efde','bold 30px system-ui')
  label('White outlines the reference area. '+(kind===1?'Gold':'Purple')+' marks where it looks '+tone+' in each frame.',36,157,'#c5dbe7')
  function panel(row,i,type){
   let c0=canvas(510,331),x=36+i%2*537,y=191+Math.floor(i/2)*413
   paint(c0,row,type,false,true)
   g.save();g.beginPath();g.roundRect(x,y,510,331,15);g.clip();g.drawImage(c0,x,y);g.restore()
   if(type==='repeat'){
    label('Repeat map',x,y+367,'#a4efdf','bold 24px system-ui')
    label('Pale',x+288,y+367,colors[1]);label('Dark',x+357,y+367,colors[2]);label('Varies',x+430,y+367,colors[4])
    return
   }
   let isRef=row.f===ref
   label(stamp(row)+(isRef?'    Reference':''),x,y+367,isRef?'#99efde':'#e6f1f6','bold 25px system-ui')
   let f=roll.frames[i]
   if(f.ok){
    g.fillStyle='#2b4a5d';g.fillRect(x+298,y+349,133,14)
    g.fillStyle=colors[kind];g.fillRect(x+298,y+349,133*f.share,14)
    g.fillStyle='#fff';g.fillRect(x+298+133*.4,y+345,2,22)
   }
   label(f.ok?pct(f.share,0):'—',x+446,y+366,colors[kind],'bold 24px system-ui',67)
  }
  rows.forEach((row,i)=>panel(row,i,'mark'))
  if(addMap)panel(rows.find(r=>r.f===ref),rows.length,'repeat')
  let y=c.height-203-(replay?48:0)
  g.fillStyle='#224053';g.fillRect(36,y,1048,2)
  let extra=split?'Mean '+tone+' coverage     /     Left half '+pct(split.left,0)+'     ·     Right half '+pct(split.right,0)+'     ·     '+split.n+' paired views':'Reference frame excluded from the total.'
  label(extra,36,y+46,'#a4efdf','bold 25px system-ui')
  label(addMap?'The map shows color repeated in at least 67% of readable comparisons.':'Move the light while keeping the camera still. Film more angles.',36,y+91,'#c5dbe7')
  let sensitivity=drift.lo===drift.hi?String(drift.lo):drift.lo+'–'+drift.hi
  label('Shift the area by one grid cell and '+sensitivity+' of '+drift.n+' comparisons meet the 40% test.',36,y+129,'#c5dbe7')
  label('Aligned by outline. Color alone cannot confirm a window or justify a recut.',36,y+167,'#c5dbe7')
  if(!replay){png(c,'gem-motion');return}
  label('Open this PNG in Gem Recut with Open scanbook to replay the embedded crops.',36,y+208,'#a4efdf','bold 23px system-ui')
  let frames=rows.map(({f})=>{
   let fields=['x','y','L','V','angle','poly','fill','focus','glare','score','rgb','time','src','sourceV','label','rank','detailRatio','coherence','contrast','manual']
   return Object.fromEntries(fields.map(k=>[k,f[k]]))
  })
  let stone={...snapshot(active.original||active),title:active.title,demo:false,ring:!!active.ring,
   flip:!!active.flip,pick:rows.findIndex(r=>r.f===ref),frames,observed:active.observed}
  let bundle={gemrecut:1,stones:[stone],replay:{version:1,area:[...region],kind,index,layer:layerType,flipped:rows.map(t=>!!t.reverse)}}
  c.toBlob(async blob=>{
   try{
    let out=Portable.pack(new Uint8Array(await blob.arrayBuffer()),bundle)
    saveAs(new Blob([out],{type:'image/png'}),'gem-motion-replay.png')
   }catch(e){toast(e.message)}
  },'image/png')
 }
 return {open,draw,stop}
})()
