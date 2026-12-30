'use strict'
const Sweep=(()=>{
 const S=Stereo,H=Solid
 let study=null,tmp=null,views=[],index=0,job=0,busy=false,subject=null,practice=false,solid=null,fit=null,error='',style='hull'
 let trace=[],tool='',map=null,pose=[-.42,.55],drag=null
 const allowed=()=>!active.demo&&!active.ring
 const base=()=>practice?{...params(),shape:'Emerald',k:1.33,g:.035,table:.55,depth:.41,crown:.15}:params(active.original||active)
 const tell=s=>txt('scanStatus',s)
 const selected=()=>views[index]
 const on=()=>views.filter(t=>t.poly?.length>=3&&!t.off)
 function leave(){job++;busy=false;drag=null;tool='';trace=[]}
 function make(c,manual=false){
  let p=pixels(c),w=c.width,h=c.height,dots=S.findDots(p,w,h).dots
  let cam=S.calibrate({w,h,dots,manual}),poly=H.segment(p,w,h,cam,dots)
  let q=0
  if(poly){
   let f={...V.box(poly),poly,manual:true}
   q=V.quality(p,w,h,f).score/(1+cam.error*.25)
  }
  let src=c.toDataURL('image/jpeg',.96)
  if(!validImage(src))src=c.toDataURL('image/jpeg',.89)
  if(!validImage(src))throw Error('Image too large. Try a smaller version.')
  return {src,w,h,dots,poly:poly||[],q}
 }
 function example(){
  return {views:[0,1,2].map(i=>{
   let c=canvas(1),ref=Reference.draw(c,i),v=make(c)
   v.ref=ref.pts[2]
   return v
  })}
 }
 async function start(demo=!allowed()){
  if(subject!==active){subject=active;tmp=null}
  practice=demo
  let task=++job
  busy=false;views=[];index=0;tool='';trace=[];solid=fit=null;error='';style='hull'
  study=practice?(tmp||(tmp=example())):active.sweep
  txt('scanCase',practice?'Practice · three synthetic views':'Your scan · '+active.title)
  txt('scanIntro',practice?(active.ring?'A setting hides the pavilion. Use Inspect for your ring. ':'')+'This loose practice stone is 12.4 × 9.3 mm. Compare the outer envelope with the fitted shape, then reveal the tip to see what changes.':'Film the stationary loose stone on the printed card. Add a short video or two to six photos. The lab estimates each viewpoint from the dots.')
  txt('scanLoad',practice?(allowed()?'Back to my stone':'Start a loose stone'):study?'Replace scan':'Add sweep or photos')
  $('scanPair').hidden=practice||!active.facetSession?.views?.filter(v=>v?.dots?.length===9).length
  $('scanExample').hidden=practice
  $('scanGuide').open=!study
  $('scanWork').hidden=true
  tell(study?'Aligning outlines…':'')
  if(!study)return
  try{
   let rows=await Promise.all(study.views.map(async(v,i)=>({...v,slot:i,pic:await loading(v.src),cam:S.calibrate(v)})))
   if(task!==job||screen!=='sweep')return
   views=rows;$('scanWork').hidden=false;tell(study.note||'')
   solve()
  }catch(e){if(task===job)tell('These images could not be calibrated. '+e.message)}
 }
 function solve(){
  solid=fit=null;error=''
  try{
   solid=H.hull(on())
   fit=H.infer(base(),solid)
  }catch(e){error=e.message}
  style=fit?style:'hull'
  render()
 }
 function saveChange(i,p){
  Object.assign(views[i],p);Object.assign(study.views[i],p)
  if(!practice&&active.sweepUse){revert(active);header();resetSearch();tell('Scan changed. Reapply the model after checking the fit.')}
 }
 function outline(v){
  let c=canvas(v.w,v.h);c.getContext('2d').drawImage(v.pic,0,0)
  return H.segment(pixels(c),v.w,v.h,v.cam,v.dots)||[]
 }
 function choose(i){tool='';trace=[];index=i;render()}
 function render(){
  if(!views.length)return
  let v=selected(),ed=$('editScan'),strip=$('scanStrip')
  ed.replaceChildren();strip.replaceChildren()
  views.forEach((t,i)=>{
   let b=button('',()=>choose(i),(index===i?'on ':'')+(t.off?'omit':''))
   let c=canvas(135,115);b.append(c,t.time==null?'View '+(i+1):fmt(t.time,1)+' s')
   strip.append(b);paint(c,t,true)
  })
  txt('vCount',on().length+' of '+views.length+' used')
  txt('scanStamp','View '+(index+1)+' · '+deg(v.cam.tilt)+' tilt'+(v.off?' · excluded':''))
  let msg='Mint shows the detected outline. The dashed gold line is the template projection. Check every view.'
  if(tool){
   msg=tool==='tip'?'Tap the tip of the pavilion. For a short ridge, use the same end in every view.':'Tap at least five points around the outside, including both ends and any visible tip.'
   let b=button('Use outline',()=>{saveChange(index,{poly:H.simplify(trace),off:false,manualOutline:true});tool='';trace=[];solve()},'primary')
   b.disabled=trace.length<5||H.area(H.simplify(trace))<240
   if(tool==='edge'){ed.append(b);if(trace.length)ed.append(button('Undo',()=>{trace.pop();render()}))}
   ed.append(button('Cancel',()=>choose(index)))
  }else{
   if(!v.poly.length)msg='Outline unclear. Trace the edge to include this view.'
   if(v.off)msg='This view is excluded from the shape fit.'
   ed.append(button('Trace edge',()=>{tool='edge';trace=[];render()}))
   if(v.poly.length&&!v.off)ed.append(button(v.tip?'Move tip':'Mark tip',()=>{tool='tip';render()},'primary'))
   if(v.tip)ed.append(button('Clear tip',()=>{saveChange(index,{tip:null});solve()}))
   ed.append(button(v.off?'Include':'Exclude',()=>{saveChange(index,{off:!v.off});solve()}))
   if(v.manualOutline)ed.append(button('Auto outline',()=>{saveChange(index,{poly:outline(v),manualOutline:false});solve()}))
   if(practice)ed.append(button(solid?.tip?'Hide known tips':'Reveal known tips',()=>{
    let clear=!!solid?.tip;views.forEach((v,i)=>saveChange(i,{tip:clear?null:v.ref}));solve()
   },'link'))
  }
  txt('scanHint',msg)
  let row=$('scanActions');row.replaceChildren()
  if(!practice)row.append(button('Save stone',()=>saveStone()))
  let f=$('fitScan')
  if(solid){
   let {L,W,top,volume,coverage,sep,tip}=solid
   $('solidNote').innerHTML=stats([['Camera spread',deg(sep)],['Min. overlap',pct(Math.min(...coverage),0)],['Envelope',fmt(volume,0)+' mm³']])+'<p class=small>Drag to rotate. The envelope spans '+fmt(L,1)+' × '+fmt(W,1)+' × '+fmt(top,1)+' mm. Hidden space can inflate its height. The bottom grid is the paper.</p>'
   f.innerHTML='<p>'+(tip?'Tip height '+fmt(tip.height)+' mm above the card. Shifting the marks 2.5 px changed it by up to '+fmt(tip.move)+' mm in the trials.':on().some(t=>t.tip)?'One tip marked. Choose a different view and mark the same point.':'For a tighter height constraint, mark the tip in two separated views.')+'</p>'
   if(fit){
    let {v,depthRange:r,residual,usable,styles}=fit
    let conflict=!practice&&active.checked&&(!active.checked.ok||Math.abs(active.checked.ratio-v[5])>.065)
    let canApply=usable&&solid.distinct>=3&&!conflict
    let note=residual>=.035?'Poor outline fit. Check the stone shape and redraw inaccurate edges.':conflict?'Depth disagrees with your profiles. Check both measurements.':solid.distinct<3?'Add a third distinct view to transfer the fit.':!usable?(tip?'Several depths still fit the views. Add a view from lower down to show more of the pavilion.':'Depth is ambiguous. The tip may be hidden in the outline. Mark it in two separated views or add lower viewpoints.'):'This estimate can seed the recut model. Verify the outlines and print scale before using it.'
    f.innerHTML+=stats([['Fitted length',fmt(v[3]*v[4],1)+' mm'],['Fitted width',fmt(v[3],1)+' mm'],['Pavilion / width',pct(r[0],0)+'–'+pct(r[1],0)],['Fit error',pct(residual,1)]])+
    '<p class="call '+(canApply?'':'warn')+'">'+note+'</p><p class=small>'+esc(base().shape)+' · '+styles.map(s=>s.style+' '+pct(s.residual,1)).join(' · ')+'. Lower fit error means closer outlines. Similar errors leave the facet layout uncertain. '+(canApply?'Fitted depth '+pct(v[5])+', crown '+pct(v[6])+'. ':'')+'No weight is inferred.</p>'
    if(!practice){
     let goFit=button('Use fit in Recut',apply,'primary');goFit.disabled=!canApply;row.prepend(goFit)
    }
   }else f.innerHTML+='<p>Only the outer envelope is available for concave outlines.</p>'
  }else{
   txt('solidNote','Adjust or exclude a view to try again.')
   f.innerHTML='<p class="call warn">'+esc(error)+'</p>'
   txt('scanHint',msg+' '+error)
  }
  $('objScan').disabled=!solid;$('solidModes').lastElementChild.disabled=!fit
  if(!practice)row.append(button('Inspect photos',()=>go('inspect')))
  draw()
 }
 function apply(){
  if(!fit?.usable||practice||solid.distinct<3)return
  let v=fit.v
  revert(active);active.original=snapshot(active)
  Object.assign(active,{k:v[4],depth:v[5],crown:v[6],style:fit.style,simEdit:true,sweepUse:{width:v[3],range:fit.depthRange,style:fit.style,depth:v[5]}})
  resetSearch();go('cut')
  if(!$('runCut').disabled)$('runCut').click()
 }
 function paint(c,t,mini=false){
  let {g,w,h,px}=mini?{g:c.getContext('2d'),w:c.width,h:c.height,px:.65}:bounds(c,920)
  let u=t.poly.length?V.box(t.poly):null
  let span=u?Math.max(u.L*1.32,t.cam.span*.22):t.cam.span*.8,mid=u?[u.x,u.y]:S.project(t.cam,[0,0,3])
  let k=Math.min(w,h)/span,dx=w/2-mid[0]*k,dy=h/2-mid[1]*k
  let pt=([x,y])=>[x*k+dx,y*k+dy]
  if(!mini)map=([x,y])=>[clamp((x-dx)/k,0,t.w-1),clamp((y-dy)/k,0,t.h-1)]
  g.imageSmoothingQuality='high';g.drawImage(t.pic,dx,dy,t.w*k,t.h*k)
  let edge=!mini&&tool==='edge'?trace:t.poly
  line(g,edge.map(pt),'#0c2939',3.4*px,true)
  line(g,edge.map(pt),t.off?'#f89e8e':'#47fad4',1.8*px,true)
  if(!mini&&tool==='edge')trace.forEach(p=>circle(g,...pt(p),4*px,'#ffcc61','#122938',px))
  if(fit&&!mini&&!tool){
   let vertices=H.placed({...base(),style:fit.style},fit.v)
   g.setLineDash([5*px,4*px]);line(g,V.hull(vertices.map(p=>pt(S.project(t.cam,p)))),'#e8a41b',2*px,true);g.setLineDash([])
  }
  if(t.tip)circle(g,...pt(t.tip),6*px,'#ffd583','#0d2739',2*px)
 }
 $('viewScan').onclick=e=>{
  if(!map||!tool)return
  let p=map(pos(e,e.target))
  if(tool==='tip'){saveChange(index,{tip:p});tool='';solve()}
  else if(trace.length<44){trace.push(p);render()}
 }
 function faces(){
  if(style==='hull'||!fit)return solid.fs
  let s={...base(),style:fit.style},vs=H.placed(s,fit.v),m=O.mesh({...s,k:fit.v[4],depth:fit.v[5],crown:fit.v[6]})
  return m.f.map(t=>[vs[t.i],vs[t.j],vs[t.k]])
 }
 function solidDraw(){
  let c=$('solidScan'),{g,w,h,px}=bounds(c,940)
  if(!solid)return
  let fs=faces(),pts=fs.flat(),center=H.avg(pts),[yaw,pitch]=pose
  let radius=Math.max(...pts.map(p=>S.dist(center,p))),scale=Math.min(w,h)*.415/radius
  let cy=Math.cos(yaw),sy=Math.sin(yaw),co=Math.cos(pitch),si=Math.sin(pitch)
  function view(p){
   let [x,y,z]=S.sub(p,center),u=x*sy+y*cy
   return [w/2+(x*cy-y*sy)*scale,h/2-(z*co+u*si)*scale,z*si-u*co]
  }
  for(let i=-5;i<=5;i++)for(let s of [0,1]){
   line(g,[-1.1,1.1].map(j=>view([center[0]+radius*(s?i/5:j),center[1]+radius*(s?j:i/5),0])),'#77bed83a',px)
  }
  let paths=fs.map(p=>p.map(view)).sort((a,b)=>H.avg(a)[2]-H.avg(b)[2])
  for(let p of paths){
   let n=S.unit(S.cross(S.sub(p[1],p[0]),S.sub(p[2],p[0])))
   if(n[2]>=0)continue
   let lum=clamp(.34+n[0]*.25+n[1]*.53-n[2]*.29,.06,.88)
   line(g,p,'#9ae9ec',.9*px,true,'hsl('+(style==='model'?195:178)+' 65% '+(12+lum*69)+'%)')
  }
  if(solid.tip)circle(g,...view(solid.tip.p).slice(0,2),4.6*px,'#ffdc74','#113349',px)
 }
 function draw(){
  if(screen!=='sweep'||!views.length)return
  activate('solidModes','solid',style);paint($('viewScan'),selected());solidDraw()
  txt('solidStamp',!solid?'Waiting for outlines':style==='hull'?'Outer envelope':'Fitted template')
 }
 $('solidModes').onclick=e=>{if(e.target.dataset.solid){style=e.target.dataset.solid;draw()}}
 $('resetScan').onclick=()=>{pose=[-.42,.55];solidDraw()}
 $('solidScan').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,...pose]}
 $('solidScan').onpointermove=e=>{if(!drag)return;pose=[drag[2]+(e.clientX-drag[0])*.014,drag[3]+(e.clientY-drag[1])*.014];solidDraw()}
 $('solidScan').onlostpointercapture=()=>drag=null
 $('objScan').onclick=()=>{
  if(!solid)return
  let out=['# Gem Recut · '+(practice?'synthetic ':'')+style+' · nominal card mm, z up'],n=1
  for(let poly of faces()){
   for(let p of poly)out.push('v '+p.map(x=>fmt(x,5)).join(' '))
   for(let i=1;i<poly.length-1;i++)out.push('f '+[n,n+i,n+i+1].join(' '))
   n+=poly.length
  }
  saveAs(new Blob([out.join('\n')],{type:'text/plain'}),(practice?'practice-':'stone-')+style+'.obj')
 }
 $('scanExample').onclick=()=>start(true)
 $('scanLoad').onclick=()=>{
  if(busy){leave();tell('Scan stopped.');txt('scanLoad','Add sweep or photos');return}
  if(practice){if(allowed())start(false)
   else{
    newStone()
    $('content').querySelector('p').textContent='First add a face-up photo or video of your loose stone. Check the outline, then return to 3D scan to add the table-down sweep on the card.'
   }
   return}
  $('scanFiles').click()
 }
 function commit(rows,note){
  if(!rows.length){tell('No views calibrated. Check all nine dots, keep the card flat and tilt the phone. You can also mark the dots by hand in Facets.');return}
  if(active.sweep&&!confirm('Replace the current sweep? Your saved notebook copies will stay unchanged until you save again.')){tell('Kept the existing scan.');return}
  if(active.sweepUse){revert(active);resetSearch()}
  active.sweep={views:rows,note};start(false)
 }
 $('scanPair').onclick=async()=>{
  let rows=[],token=++job
  for(let v of active.facetSession?.views||[]){
   if(!v)continue
   try{
    let pic=await loading(v.src),c=block(pic),cam=S.calibrate(v)
    rows.push({src:v.src,w:v.w,h:v.h,dots:v.dots,manual:v.manual,poly:H.segment(pixels(c),v.w,v.h,cam,v.dots)||[]})
   }catch{}
  }
  if(token===job)commit(rows,'Using the same images and dot positions as Facets.')
 }
 function chooseBest(rows){
  let pool=rows.filter(x=>x.poly.length).map(v=>({v,u:S.unit(S.calibrate(v).pos)})),out=[]
  while(pool.length&&out.length<6){
   let best=-1,score=-1
   pool.forEach(({v,u},i)=>{
    let gap=out.length?Math.min(...out.map(t=>Math.acos(clamp(S.dot(u,t.u),-1,1))/D)):1
    if(out.length&&gap<7)return
    let s=Math.min(gap,80)*(.35+.65*v.q/100)
    if(s>score){score=s;best=i}
   })
   if(best<0)break
   out.push(pool.splice(best,1)[0])
  }
  return out.map(t=>t.v).sort((a,b)=>a.time-b.time)
 }
 $('scanFiles').onchange=async()=>{
  let input=$('scanFiles'),files=[...input.files];input.value=''
  if(!files.length)return
  let video=f=>f.type.startsWith('video/')||/\.(mp4|mov|webm|m4v)$/i.test(f.name)
  if(files.length>6||files.length>1&&files.some(video)){tell('Choose one video or up to six photos.');return}
  let task=++job,rows=[],isClip=video(files[0]),vid
  busy=true;txt('scanLoad','Stop')
  try{
   for(let [i,file] of files.entries()){
    let url=URL.createObjectURL(file)
    try{
     if(task!==job)return
     if(!isClip){
      tell('Finding the stone and dots · '+(i+1)+' / '+files.length)
      try{let pic=await loading(url);if(task!==job)return;try{rows.push(make(resized(pic,1720)))}catch{rows.push(make(resized(pic,1320)))}}catch{}
     }else{
      vid=mk('video');vid.muted=true;vid.playsInline=true;vid.preload='auto'
      tell('Opening the sweep on this device…')
      await new Promise((ok,no)=>{
       let timer=setTimeout(()=>no(Error('The clip did not open. Try two or more stills.')),11000)
       vid.onloadeddata=()=>{clearTimeout(timer);vid.pause();ok()}
       vid.onerror=()=>{clearTimeout(timer);no(Error('Cannot decode this video. Try H.264 MP4 or photos.'))}
       vid.src=url;vid.load();vid.play()?.catch(()=>{})
      })
      let end=vid.duration-.075
      if(!Number.isFinite(end)||end<.32)throw Error('Use a longer sweep or individual photos.')
      let count=Math.min(26,Math.max(9,Math.ceil(end*2.3)))
      for(let k=0;k<count;k++){
       if(task!==job)return
       tell('Checking angle and focus · '+(k+1)+' / '+count)
       let time=(k+.28)*end/count
       await seek(vid,time);if(task!==job)return
       try{rows.push({...make(resized(vid,1152)),time})}catch{}
      }
      // Revisit the strongest distinct poses at a larger size. Only
      // substitute a frame with a comparable camera pose and a sound outline.
      const selected=chooseBest(rows)

      for(let [i,v] of selected.entries()){
       if(task!==job)return
       tell('Fine focus at angle '+(i+1)+' / '+selected.length)
       let u=S.unit(S.calibrate(v).pos),best=v
       for(let offset of [-.06,0,.06]){
        if(task!==job)return
        let time=v.time+offset
        if(time<0||time>end)continue
        try{
         await seek(vid,time);if(task!==job)return
         let q=make(resized(vid,1680))
         if(!q.poly.length||S.dot(u,S.unit(S.calibrate(q).pos))<.9994)continue
         let ratio=V.box(q.poly).V*v.w/(V.box(v.poly).V*q.w)
         if(ratio<.87||ratio>1.13)continue
         if(q.q*Math.sqrt(q.w/v.w)>best.q*Math.sqrt(best.w/v.w))best={...q,time}
        }catch{break}
       }
       if(best!==v){best.q*=Math.sqrt(best.w/v.w);rows.push(best)}
      }
      // Recheck pose separation after refinement and keep at least as many angles.
      let refined=chooseBest(rows)
      if(refined.length<selected.length)rows=selected
     }
    }finally{
     images.delete(url);URL.revokeObjectURL(url)
     if(vid){vid.pause();vid.removeAttribute('src');vid.load()}
    }
   }
   if(task!==job)return
   let use=isClip?chooseBest(rows):rows
   if(isClip&&use.length<2){tell('Too few distinct camera views. Move in a wider arc, with clear stone edges and the nine dots always visible.');return}
   commit(use,isClip?use.length+' distinct angles chosen from '+rows.length+' calibrated frames.':rows.length+' of '+files.length+' photos calibrated.')
  }catch(e){if(task===job)tell(e.message)}
  finally{if(task===job){busy=false;txt('scanLoad','Add sweep or photos')}}
 }
 function validate(a){
  function check(cond){if(!cond)throw Error('Invalid scan. Try an original notebook export.')}
  if(a.sweep){
   check(Array.isArray(a.sweep.views)&&a.sweep.views.length>0&&a.sweep.views.length<=6)
   for(let v of a.sweep.views){
    let pt=p=>Array.isArray(p)&&p.length===2&&p.every((x,i)=>Number.isFinite(x)&&x>=0&&x<(i?v.h:v.w))
    check(validImage(v.src)&&[v.w,v.h].every(x=>Number.isInteger(x)&&x>0&&x<=1800))
    check(Array.isArray(v.dots)&&v.dots.length===9&&v.dots.every(pt)&&Array.isArray(v.poly)&&v.poly.length<=44&&v.poly.every(pt)&&(!v.tip||pt(v.tip)))
    S.calibrate(v)
   }
  }
  if(a.sweepUse)check(a.sweep&&a.original&&Number.isFinite(a.sweepUse.width)&&a.sweepUse.width>0&&a.sweepUse.width<30&&Array.isArray(a.sweepUse.range)&&a.sweepUse.range.length===2&&a.sweepUse.range.every(t=>Number.isFinite(t)&&t>=.1&&t<=1))
 }
 return {start,draw,leave,validate}
})()
