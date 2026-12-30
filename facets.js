'use strict'
const FacetApp=(()=>{
 const S=Stereo,labels=['Left','Right','Third'],letters='ABC',pane=$('paneF'),lens=$('lensF')
 const gold='#ffd67d',mint='#68efc5',red='#ff9381',copy=o=>JSON.parse(JSON.stringify(o))
 const blank=()=>({views:[null,null],points:[[],[]],saved:[]})
 let trial=null,usePractice=false,session=null,subject=null,ix=0,calMode=false,source=[],cameras=[],dots=[],transform=null,analysis=null,bad='',token=0,zoom=true,pan=null,pose=[-.28,.83],tap=null,request=0,showHint=true
 const isDemo=()=>!!session&&session===trial
 const material=()=>isDemo()?trial:active
 const present=()=>session.views[ix],current=()=>session.points[ix]
 function reset(){
  leave();subject=null;usePractice=false;session=trial=null;resetUI()
 }
 function resetUI(){
  ix=0;calMode=false;zoom=true;source=[];cameras=[];analysis=null;bad='';dots=[];pose=[-.28,.83];tap=null;transform=null;showHint=true
 }
 function leave(){token++;tap=null;lens.hidden=true}
 function synthetic(i){
  let pic=canvas(1),ref=Reference.draw(pic,i),info=S.findDots(pixels(pic),pic.width,pic.height)
  return {src:pic.toDataURL(),w:pic.width,h:pic.height,...info,ref:ref.pts}
 }
 function practice(){
  let s={...blank(),mat:'Aquamarine',ri:materials.Aquamarine}
  for(let i=0;i<2;i++){s.views[i]=synthetic(i);s.points[i]=copy(s.views[i].ref)}
  return s
 }
 function calibrate(i){
  let v=session.views[i];cameras[i]=null
  if(!v||v.dots.length!==9)return ''
  try{cameras[i]=S.calibrate(v);return ''}catch(e){return e.message}
 }
 async function start(){
  if(subject!==active||active.ring&&!usePractice){resetUI();subject=active;trial=null;usePractice=active.demo||active.ring}
  let next=usePractice?(trial||(trial=practice())):(active.facetSession||(active.facetSession=blank()))
  if(session!==next){resetUI();session=next;$('howF').open=false}
  let job=++token
  let pics=await Promise.all(session.views.map(v=>v?loading(v.src).catch(()=>null):null))
  if(job!==token||screen!=='facets')return
  source=pics
  session.views.forEach((v,i)=>calibrate(i))
  if(!calMode&&!cameras[ix]&&present()){dots=copy(present().dots);calMode=true}
  refresh()
 }
 function solve(){
  analysis=null;bad=''
  if(session.points.some(a=>a.length!==3)||session.views.some((v,i)=>!v||!cameras[i]||!source[i])||calMode)return
  try{analysis=S.evaluate(session.views,session.points)}catch(e){bad=e.message}
 }
 function choose(i,force=false){
  if(!force&&i===ix)return
  if(!force&&calMode&&JSON.stringify(dots)!==JSON.stringify(present()?.dots)&&!confirm('Leave these unsaved dot changes?'))return
  ix=i;tap=null;calMode=!!present()&&!cameras[i];dots=copy(present()?.dots||[]);zoom=true;refresh()
 }
 function angleClass(a){
  let critical=Math.asin(1/material().ri)/D
  let mode=material().mat==='Unknown'?'unknown':a.lo>critical?'reflect':a.hi<critical?'exit':'border'
  return {critical,mode,color:mode==='unknown'?'#bed1e9':mode==='reflect'?mint:mode==='exit'?red:gold}
 }
 function refresh(){
  if(screen!=='facets'||!session)return
  solve()
  let demo=isDemo(),v=present(),pts=current(),camera=cameras[ix],name=labels[ix]
  txt('caseF',demo?(active.ring?'Practice only · ring selected':'Practice · Synthetic views'):'Your photos · '+active.title)
  txt('introF',demo?(active.ring?'Use Inspect for the visible parts of a ring. ':'')+'Practice on a known 42° facet. The solver reads nine dots and three corner pairs in the rendered views. Move a corner to test the fit.':'Keep the stone still, table down. The lab finds the card, then you match three corners of the same exposed facet in each view.')
  txt('practiceF',demo?'Reset example':'Try example')
  txt('addF',demo?(active.demo||active.ring?'Start a loose stone':'Back to my stone'):(v?'Replace ':'Add ')+name.toLowerCase()+' view')
  $('addF').hidden=!demo&&session.saved.length>0
  let row=$('pickF');row.replaceChildren()
  session.views.forEach((v,i)=>row.append(button((cameras[i]&&session.points[i].length===3?'✓ ':'')+labels[i],()=>choose(i),i===ix?'on':'')))
  let actions=$('actionsF'),tools=$('toolsF')
  actions.replaceChildren();tools.replaceChildren()
  let message='',caption=''
  if(!v||!source[ix]){
   message=v?'Image unavailable. Replace this view.':'Choose a '+name.toLowerCase()+' photo or clip with the full square of black dots visible.'
   caption='All nine dot centers must be visible. The gem stays fixed while the phone moves.'
   actions.append(button('Choose photo or video',pick,'primary'))
   if(!session.views.some(Boolean))$('howF').open=true
  }else if(calMode){
   let reason=''
   if(dots.length===9)try{S.calibrate({...v,dots})}catch(e){reason=e.message}
   message=reason||(dots.length===9?'Check the numbers and confirm.':'Tap dot '+(dots.length+1)+' of 9. Start at the upper-left corner, continue clockwise, then finish with the extra dot.')
   caption='<div class="thumbHelp">'+diagram()+'<span>The ninth dot is the extra one near the top left. Tap near a dot to snap to its center. Use Undo to correct a point.</span></div>'
   if(dots.length===9&&!reason)actions.append(button('Confirm card',()=>{v.dots=copy(dots);v.manual=true;calibrate(ix);calMode=false;zoom=true;refresh()},'primary'))
   if(dots.length)actions.append(button('Undo',()=>{dots.pop();refresh()}),button('Clear dots',()=>{dots=[];refresh()}))
   if(camera)actions.append(button('Cancel edits',()=>{calMode=false;refresh()}))
  }else{
   let missing=session.views.findIndex((x,i)=>!cameras[i]||session.points[i].length<3)
   message=pts.length<3?'Mark '+letters[pts.length]+' on the '+name.toLowerCase()+' view. '+(ix===0?'Choose a junction on one exposed, flat facet.':'Match the same physical corner as in the first view.'):
   bad||(analysis?'Drag A, B or C to refine the match. The angle updates when you lift your finger.':'This view is marked. Continue with the '+(labels[missing]||'other').toLowerCase()+' view.')
   if(pts.length===3&&missing!==-1&&missing!==ix)actions.append(button('Continue to '+labels[missing].toLowerCase(),()=>{choose(missing);if(!session.views[missing])pick()},'primary'))
   if(analysis)actions.append(button('See angle',()=>$('fitF').scrollIntoView({block:'center'}),'primary'))
   if(pts.length)actions.append(button('Undo point',()=>{pts.pop();refresh()}),button('Clear this view',()=>{session.points[ix]=[];refresh()}))
   caption='<b>'+name+' view</b> · '+deg(camera.tilt)+' off vertical · '+fmt(camera.error)+' px reference error. '+(ix?'The dashed line guides the next match. Tap the real junction, even if the guide falls a little off.':'Tap or press and drag for the magnifier. Check the letters in the other views before saving.')
   tools.append(button(zoom?'Show full card':'Zoom to stone',()=>{zoom=!zoom;draw();txtSwitch()}))
   function txtSwitch(){tools.firstChild.textContent=zoom?'Show full card':'Zoom to stone'}
   if(!session.saved.length)tools.append(button('Check dots',()=>{calMode=true;dots=copy(v.dots);refresh()}))
   if(demo)tools.append(button(showHint?'Hide targets':'Show targets',()=>{showHint=!showHint;refresh()}))
  }
  if(!demo&&session.views.some(Boolean))tools.append(button('Clear pair',()=>{
   if(confirm('Clear these photos and patches? Notebook copies change only when you save again.')){active.facetSession=blank();start()}
  },'link'))
  if(!demo&&session.views.length===3&&!session.saved.length)tools.append(button('Remove third view',()=>{
   session.views.pop();session.points.pop();source.pop();cameras.pop();choose(0,true)
  },'link'))
  txt('messageF',message);$('captionF').innerHTML=caption
  tools.hidden=!tools.children.length
  $('thirdF').hidden=session.views.length>2||session.saved.length>0||!session.views.every((v,i)=>v&&cameras[i])||calMode
  $('reviewF').hidden=!session.views.some(Boolean)
  $('stampF').hidden=!v;txt('stampF',calMode?'Reference dots':demo?'Synthetic · '+name:name+' · '+pts.length+' of 3 marked')
  renderResult();draw()
 }
 function diagram(){
  return '<svg viewBox="0 0 188 175" width="180" role="img" aria-label="Reference dot order"><rect width="188" height="175" rx="10" fill="#ecf2f3"/>'+S.board.map(([x,y],i)=>'<g transform="translate('+(94+x*4.9)+' '+(88-y*4.8)+')"><circle r="11" fill="'+(i===8?'#ad631c':'#0b3843')+'"/><text font-size="14" fill="white" y="5" text-anchor="middle">'+(i+1)+'</text></g>').join('')+'</svg>'
 }
 function drawPane(c,i,mini=false){
  let v=session.views[i],camera=cameras[i],img=source[i],{g,w,h,px}=bounds(c,mini?360:1050)
  if(!img||!v){
   g.fillStyle='#122b3b';g.fillRect(0,0,w,h)
   let size=Math.min(w,h)*.65
   for(let [x,y] of S.board)circle(g,w/2+x/28*size,h/2-y/28*size,size*.035,'#e2f6f6')
   if(!mini){
    line(g,[[0,-34],[48,0],[20,20],[-20,20],[-48,0]].map(([x,y])=>[w/2+x*px,h/2+y*px]),'#77e4cd',2*px,true,'#124f5e')
    g.fillStyle='#fff';g.font='bold '+14*px+'px system-ui';g.textAlign='center';g.fillText('Place the gem here',w/2,h/2+45*px)
   }
   return
  }
  let mid=[v.w/2,v.h/2],s=Math.min(w/v.w,h/v.h)
  if(camera&&(mini||zoom&&!calMode)){
   mid=S.project(camera,[0,0,3]);s=Math.max(s,Math.min(w,h)*1.52/camera.span)
  }
  const map=p=>[w/2+(p[0]-mid[0])*s,h/2+(p[1]-mid[1])*s],offset=map([0,0])
  g.drawImage(img,...offset,v.w*s,v.h*s)
  if(!mini)transform={s,map,offset}
  if(!mini&&(calMode||!zoom)){
   ;(calMode?dots:v.dots).forEach((p,j)=>{
    let [x,y]=map(p)
    circle(g,x,y,6*px,null,mint,2*px)
    label(g,clamp(x,12*px,w-12*px),clamp(y+(y<h/2?19:-19)*px,12*px,h-12*px),j+1,mint,10*px)
   })
   if(calMode)return
  }
  let p=session.points[i]
  if(!mini&&i>0&&camera&&cameras[0]){
   let first=session.points[0][tap?.key??p.length]
   if(first){
    let a=S.planeAt(cameras[0],first,0),b=S.planeAt(cameras[0],first,14)
    g.save();g.setLineDash([px*6,px*3])
    line(g,[a,b].map(x=>map(S.project(camera,x))),gold,px*2);g.restore()
   }
  }
  for(let entry of session.saved){
   let col=angleClass(entry.fit).color
   line(g,entry.points[i].map(map),col,px*1.4,true,col+'45')
  }
  if(v.ref&&showHint&&!mini)v.ref.forEach((q,j)=>{
   if(j<p.length)return
   let [x,y]=map(q);circle(g,x,y,10*px,'#13384855',gold,px*2)
   g.fillStyle='#112835';g.font='bold '+15*px+'px system-ui';g.fillText(letters[j],x-6*px,y-16*px)
  })
  let color=tap?gold:analysis?angleClass(analysis).color:bad?red:gold
  if(p.length>1)line(g,p.map(map),color,2*px,p.length===3,p.length===3?color+'37':'')
  p.forEach((point,j)=>{
   let [x,y]=map(point),y2=clamp(y+(j===2?-25:24)*px,12*px,h-15*px)
   line(g,[[x,y],[x,y2]],'#183347',px*2)
   circle(g,x,y,4*px,color,'#0b2431',1.45*px)
   label(g,x,y2,letters[j],j===tap?.key?mint:gold,(mini?8:11)*px)
  })
 }
 function draw(){
  if(!session||screen!=='facets')return
  drawPane(pane,ix)
  let container=$('thumbsF');container.replaceChildren()
  session.views.forEach((v,i)=>{
   let b=button('',()=>{choose(i);$('messageF').scrollIntoView({block:'start'})},ix===i?'on':''),c=canvas(260,190)
   b.append(c,labels[i]+' · '+session.points[i].length+'/3')
   container.append(b);drawPane(c,i,true)
  })
  drawPatches()
 }
 function pointer(e){
  let [x,y]=pos(e,pane),v=present(),{s,offset}=transform
  return [clamp((x-offset[0])/s,0,v.w-1),clamp((y-offset[1])/s,0,v.h-1)]
 }
 function loupe(p){
  let g=lens.getContext('2d'),z=clamp(5*transform.s,2,14),img=source[ix]
  lens.hidden=false;lens.style.left=transform.map(p)[0]>pane.width/2?'9px':'auto';lens.style.right=lens.style.left==='auto'?'9px':'auto'
  g.fillStyle='#102839';g.fillRect(0,0,200,200)
  g.drawImage(img,100-p[0]*z,100-p[1]*z,img.width*z,img.height*z)
  for(let [color,w] of [['#132b3c',5],['#ffdf7a',2]]){line(g,[[60,100],[140,100]],color,w);line(g,[[100,60],[100,140]],color,w)}
 }
 pane.onpointerdown=e=>{
  if(tap||!session||!present()||!source[ix]||!transform)return
  let p=pointer(e),points=calMode?dots:current(),k=points.length,r=pane.width/pane.clientWidth*(calMode?11:17)
  points.forEach((q,j)=>{let d=S.dist(p,q)*transform.s;if(d<r){r=d;k=j}})
  if(k>=(calMode?9:3))return
  e.preventDefault();pane.setPointerCapture(e.pointerId)
  tap={id:e.pointerId,key:k,prev:points[k]?.slice()};points[k]=p
  loupe(p);drawPane(pane,ix)
 }
 pane.onpointermove=e=>{
  if(!tap||tap.id!==e.pointerId)return
  let p=pointer(e);(calMode?dots:current())[tap.key]=p
  loupe(p);drawPane(pane,ix)
 }
 function endTap(cancel){
  if(!tap)return
  let points=calMode?dots:current()
  if(cancel){if(tap.prev)points[tap.key]=tap.prev;else points.pop()}
  else if(calMode){
   let v=present(),p=dots[tap.key],best
   for(let d of v.candidates||[]){
    let diff=S.dist([d.x,d.y],p)
    if(diff<Math.max(7,d.r*1.6)&&(!best||diff<best.diff))best={diff,pt:[d.x,d.y]}
   }
   if(best)dots[tap.key]=best.pt
  }
  tap=null;lens.hidden=true;refresh()
 }
 pane.onpointerup=()=>endTap(false);pane.onpointercancel=()=>endTap(true)
 function resultMarkup(a){
  let {mode,critical,color}=angleClass(a),ic=clamp(critical/90*100,0,100)
  let note={unknown:'Set the material to check a vertical ray at this facet.',exit:'Below critical across the sensitivity band. A vertical ray arriving here can transmit through this face.',reflect:'Above critical across the sensitivity band. A vertical ray reaching this face reflects internally.',border:'The sensitivity band crosses the critical angle. This test cannot decide between reflection and transmission.'}[mode]
  return '<div class=bar><div class=slope>'+deg(a.angle)+'</div><span class=gradeF>'+(isDemo()?'Target 42.0°':'Estimated slope')+'</span></div>'+
  '<p><b>'+deg(a.lo)+' – '+deg(a.hi)+'</b> · tap sensitivity</p>'+
  '<div class=limits><div style="left:'+a.lo/90*100+'%;width:'+Math.max(1,(a.hi-a.lo)/90*100)+'%;background:'+color+'"></div><span style="left:'+a.angle/90*100+'%"></span>'+(mode==='unknown'?'':'<i style="left:'+ic+'%"></i>')+'</div>'+
  '<div class="bar small"><span>0°</span><b>'+(mode==='unknown'?'Material unknown':deg(critical)+' critical · '+esc(material().mat))+'</b><span>90°</span></div>'+
  '<p class=call>'+note+' This describes one hit in air.</p>'+
  stats([['View separation',deg(a.sep)],['Match error',fmt(a.rms,1)+' px'],['Trials',a.trials]])+
  '<p class=small>Angle from the table plane. The band covers the central 90% of perturbed fits. It cannot catch every camera or placement error.</p>'
 }
 function clearMarks(){
  session.points=session.views.map(()=>[]);choose(0,true)
 }
 const overlap=(a,b)=>a.vertices.every(p=>b.vertices.some(q=>S.dist(p,q)<.035))
 function keep(){
  if(!analysis)return
  if(session.saved.length>=80){toast('Export these patches before starting another session.');return}
  if(session.saved.some(o=>overlap(o.fit,analysis))){toast('This triangle is already in the set.');return}
  session.saved.push({points:copy(session.points),fit:analysis})
  clearMarks();toast('Facet kept. Mark the next one on this pair.')
 }
 function renderResult(){
  let box=$('fitF'),rec=$('recordF')
  rec.replaceChildren()
  if(analysis){
   box.innerHTML=resultMarkup(analysis)
   rec.append(button('Keep facet',keep,'primary'),button('Clear corners',clearMarks))
   if(isDemo())rec.append(button('Test a mismatch',()=>{session.points[1][1][1]-=45;choose(1,true)}))
  }else if(bad){
   box.innerHTML='<p class="call warn"><b>Angle withheld</b><br>'+esc(bad)+'</p>'
  }else{
   box.innerHTML='<p>Choose one face on the pointed underside. The lab estimates its slope from three matched junctions.</p>'
   session.views.forEach((v,i)=>{
    let row=mk('div','statLine bar');row.append(labels[i]+' view',cameras[i]?session.points[i].length+' / 3 corners':v?'Check dots':'Missing');box.append(row)
   })
   box.insertAdjacentHTML('beforeend','<p class=small>Choose actual edge intersections that stay fixed as the light moves.</p>')
  }
  if(!analysis&&isDemo())rec.append(button('Restore matches',()=>{session.points=session.views.map(t=>copy(t.ref));choose(0,true)},'primary'))
  let list=$('logF');list.replaceChildren()
  session.saved.forEach((e,i)=>{
   let a=mk('div','bar saved')
   a.append(button('Facet '+(i+1)+' · '+deg(e.fit.angle),()=>{session.points=copy(e.points);calMode=false;refresh()}),button('Remove',()=>{session.saved.splice(i,1);refresh()},'link'))
   list.append(a)
  })
  $('saveF').hidden=isDemo()
  $('pieceF').hidden=!analysis&&!session.saved.length
  txt('explainF','Drag to rotate. '+session.saved.length+' kept · '+(analysis?'current patch outlined. ':'')+'Only the measured triangles are drawn. '+(isDemo()?'Practice marks stay in this example.':'Keep each one, then save the stone.'))
 }
 function all(){
  let items=session.saved.map(s=>s.fit)
  if(analysis&&!items.some(f=>overlap(f,analysis)))items.push(analysis)
  return items
 }
 const mean3=a=>a.reduce((sum,p)=>S.plus(sum,p,1/a.length),[0,0,0])
 function drawPatches(){
  if($('pieceF').hidden||!session)return
  let c=$('patchF'),{g,w,h,px}=bounds(c,700),[yaw,pitch]=pose,cy=Math.cos(yaw),sy=Math.sin(yaw),si=Math.sin(pitch),co=Math.cos(pitch)
  let items=all(),pts=items.flatMap(f=>f.vertices)
  if(!pts.length)return
  let center=mean3(pts),radius=Math.max(.3,...pts.map(p=>S.dist(p,center))),scale=Math.min(w,h)*.39/radius
  function proj(p){
   let [x,y,z]=S.sub(p,center),u=x*sy+y*cy
   return [w/2+(x*cy-y*sy)*scale,h/2-(z*co+u*si)*scale,z*si-u*co]
  }
  g.lineJoin='round'
  for(let i=-4;i<=4;i++)for(let j=0;j<2;j++){
   line(g,[-1,1].map(t=>proj(S.plus(center,S.mul(j?[i/4,t,-.52]:[t,i/4,-.52],radius)))), '#5370805e',px*.8)
  }
  for(let item of items.map(a=>({a,center:mean3(a.vertices)})).sort((a,b)=>proj(a.center)[2]-proj(b.center)[2])){
   let a=item.a,p=a.vertices.map(proj),color=angleClass(a).color,sel=analysis&&overlap(a,analysis)
   line(g,p,sel?'#fff':color,px*(sel?1.9:1.2),true,color+'92')
   if(sel){
    let n=proj(S.plus(item.center,a.normal,radius*.59))
    line(g,[proj(item.center),n],gold,2*px);circle(g,n[0],n[1],3*px,gold)
    p.forEach(([x,y],j)=>label(g,x,y,letters[j],gold,9*px))
   }
  }
 }
 $('patchF').onpointerdown=e=>{pan=[e.clientX,e.clientY,...pose];e.target.setPointerCapture(e.pointerId)}
 $('patchF').onpointermove=e=>{if(!pan)return;pose=[pan[2]+(e.clientX-pan[0])*.015,pan[3]+(e.clientY-pan[1])*.015];drawPatches()}
 $('patchF').onlostpointercapture=()=>pan=null
 $('resetPoseF').onclick=()=>{pose=[-.28,.83];drawPatches()}
 $('exportF').onclick=()=>{
  let obj=['# Isolated facet patches. Units match nominal printed card mm. Table rests on XY.']
  all().forEach((a,i)=>{
   obj.push('g patch_'+(i+1))
   for(let p of a.vertices)obj.push('v '+p.map(x=>fmt(x,5)).join(' '))
   let j=3*i+1,sign=S.cross(S.sub(a.vertices[1],a.vertices[0]),S.sub(a.vertices[2],a.vertices[0]))[2]
   obj.push('f '+(sign>=0?[j,j+1,j+2]:[j+1,j,j+2]).join(' '))
  })
  saveAs(new Blob([obj.join('\n')],{type:'text/plain'}),isDemo()?'practice-patches.obj':'facet-patches.obj')
 }
 $('csvF').onclick=()=>saveAs(new Blob([['source,facet,slope_deg,low_deg,high_deg,match_px,separation_deg,index,air_test',...all().map((a,i)=>[isDemo()?'practice':'photos',i+1,fmt(a.angle,2),fmt(a.lo,2),fmt(a.hi,2),fmt(a.rms,3),fmt(a.sep,1),material().mat==='Unknown'?'':fmt(material().ri,3),angleClass(a).mode].join(','))].join('\n')],{type:'text/csv'}),'facet-angles.csv')
 $('saveF').onclick=()=>saveStone()
 $('materialF').onclick=()=>{
  show('Assume a material','<p>Choose a working refractive index for the critical-angle test. Coordinates stay the same.</p><label>Material<select id=whatF>'+opts(Object.keys(materials).filter(k=>k!=='Custom'||material().mat==='Custom'),material().mat)+'</select></label><button class=primary id=applyF>Apply</button>')
  $('applyF').onclick=()=>{
   let a=material(),mat=$('whatF').value
   if(mat!=='Custom'){a.mat=mat;a.ri=materials[mat]}
   if(!isDemo()){a.field={...a.field,phenomenon:['Opal','Lab opal'].includes(mat)||!!a.field?.otherOptics};if(a.original){a.original.mat=mat;a.original.ri=a.ri}resetSearch()}
   closeBox();header();refresh()
  }
 }
 $('practiceF').onclick=()=>{trial=null;usePractice=true;start()}
 $('addF').onclick=()=>{
  if(!session||isDemo()&&(active.demo||active.ring)){
   show('Start with the face','<p>First add a face-up photo of a loose stone. Then open Facets again and take the two table-down photos on the printed sheet.</p><div class=actions><button id=newFaceF class=primary>Choose face photo</button><button id=loadFaceF>Open scanbook</button></div>')
   $('newFaceF').onclick=()=>{mount=false;srcMode='auto';pendingProfile=0;$('sourceFile').click()}
   $('loadFaceF').onclick=()=>$('importFile').click()
  }else if(isDemo()){usePractice=false;start()}else pick()
 }
 $('thirdF').onclick=async()=>{
  if(isDemo()){
   let v=synthetic(2),old=session,pic=await loading(v.src)
   if(old!==session||screen!=='facets')return
   session.views[2]=v;session.points[2]=copy(v.ref);source[2]=pic;calibrate(2);choose(2);return
  }
  session.views.push(null);session.points.push([]);choose(2);pick()
 }
 function pick(){
  if(session.saved.length){toast('These photos anchor saved facets. Export before clearing the pair.');return}
  if(present()&&current().length&&!confirm('Replace this view and its marks? The other views will stay.'))return
  $('cameraF').click()
 }
 function readImage(pic){
  let c=resized(pic,1800),data=pixels(c),result=S.findDots(data,c.width,c.height)
  let v={w:c.width,h:c.height,...result,manual:false},cam=null
  try{cam=S.calibrate(v)}catch{}
  return {c,v,cam,data}
 }
 function assign(c,v,tag){
  if(tag!==request||screen!=='facets')return
  v.src=c.toDataURL('image/jpeg',.92)
  if(v.src.length>=4000000)v.src=c.toDataURL('image/jpeg',.8)
  if(!validImage(v.src))throw Error('Try a smaller image.')
  session.views[ix]=v;session.points[ix]=[];source[ix]=c
  let reason=calibrate(ix)
  calMode=!cameras[ix];dots=copy(v.dots);zoom=true;$('howF').open=false;closeBox();refresh()
  $('messageF').scrollIntoView({block:'start'})
  if(reason)toast(reason)
  if(!calMode)toast('Nine dots aligned. Check the corner labels.')
 }
 async function videoFrames(vid,tag){
  let end=vid.duration-.06
  if(!Number.isFinite(end)||end<.25)throw Error('Choose a paused frame.')
  vid.controls=false;vid.pause()
  let best=null,passing=0
  for(let i=0;i<12;i++){
   if(tag!==request)return
   txt('mediaInfoF','Looking for crisp reference dots · '+(i+1)+' / 12')
   let t=(i+.4)*end/12
   await seek(vid,t)
   if(tag!==request)return
   let {v,cam,data}=readImage(vid)
   if(!cam)continue
   let center=S.project(cam,[0,0,3]),span=cam.span*.27
   let f=V.ellipse(center[0],center[1],span,span),q=V.quality(data,v.w,v.h,f)
   let score=q.score/(1+cam.error*.4)
   passing++
   if(!best||score>best.score)best={score,t}
  }
  if(!best)throw Error('No frame calibrated automatically. Pause on a full, tilted view and mark the dots manually.')
  await seek(vid,best.t);if(tag!==request)return
  txt('mediaInfoF',passing+' calibrated frames. Selected '+fmt(best.t)+' s by center detail and card fit. Check the photo before continuing.')
 }
 $('cameraF').onchange=()=>{
  let input=$('cameraF'),file=input.files[0];input.value=''
  if(!file)return
  let video=file.type.startsWith('video/')||/\.(mov|mp4|m4v|webm)$/i.test(file.name),obj=video?mk('video'):new Image(),url=URL.createObjectURL(file),tag=++request
  show(labels[ix]+' view','<p id=mediaInfoF role=status>Opening media…</p><div id=mediaObjF></div><div id=mediaButtonsF class=actions></div>')
  let live=true,opened=false
  function fail(text){if(live&&tag===request)txt('mediaInfoF',text)}
  let timer=setTimeout(()=>fail('Try Play or use a still JPEG photo.'),9000)
  $('modal').addEventListener('close',()=>{
   live=false;request++;clearTimeout(timer);if(video){obj.pause();obj.removeAttribute('src');obj.load()}URL.revokeObjectURL(url)
  },{once:true})
  obj.onerror=()=>{clearTimeout(timer);fail('Unable to decode the file. Try a JPEG photo or a short MP4.')}
  function accept(){
   if(!live)return
   if(video)obj.pause()
   try{let {c,v}=readImage(obj);assign(c,v,tag)}catch(e){fail('No usable frame. Try another photo.')}
  }
  if(!video){obj.onload=accept;obj.src=url;return}
  obj.muted=true;obj.playsInline=true;obj.preload='auto';obj.controls=true
  $('mediaObjF').append(obj)
  obj.onloadeddata=obj.oncanplay=obj.onplaying=async()=>{
   if(!live||opened||obj.readyState<2)return
   opened=true;clearTimeout(timer);obj.pause()
   let b=button('Use this frame',accept,'primary')
   $('mediaButtonsF').append(b);b.disabled=true
   try{await videoFrames(obj,tag)}catch(e){fail(e.message)}
   finally{obj.controls=true;b.disabled=false}
  }
  obj.src=url;obj.load();obj.play()?.catch(()=>{})
 }
 function validate(s){
  function check(ok){if(!ok)throw Error('Invalid facet record. Import the original exported file.')}
  check(Array.isArray(s.views)&&[2,3].includes(s.views.length)&&Array.isArray(s.saved)&&s.saved.length<=80)
  function ptsOk(a,v,n){return Array.isArray(a)&&a.length<=n&&a.every(p=>Array.isArray(p)&&p.length===2&&p.every((t,i)=>Number.isFinite(t)&&t>=0&&t<(i?v.h:v.w)))}
  function pointSet(o,n=0){return Array.isArray(o)&&o.length===s.views.length&&o.every((p,i)=>Array.isArray(p)&&(s.views[i]?ptsOk(p,s.views[i],3):!p.length)&&p.length>=n)}
  s.views.forEach(v=>{
   if(v===null)return
   check(v&&validImage(v.src)&&[v.w,v.h].every(x=>Number.isInteger(x)&&x>0&&x<=1800)&&ptsOk(v.dots,v,9))
   v.candidates=[];delete v.ref
  })
  check(pointSet(s.points))
  for(let item of s.saved){check(pointSet(item.points,3));item.fit=S.evaluate(s.views,item.points)}
 }
 return {start,leave,reset,draw,validate}
})()
