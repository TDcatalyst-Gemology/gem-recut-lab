'use strict'
let acquire=0,cleanMedia=()=>{},mount=false,srcMode='auto',pendingProfile=0,lastSource=null
function release(){
 acquire++;cleanMedia();cleanMedia=()=>{}
}
$('modal').addEventListener('close',release)
function newStone(){
 show('Add a stone','<p>Use one sharp view or a short video. Choose a tray photo for several loose stones.</p><div class=fields><label>Setting<select id=setting><option>Loose</option><option>In jewelry</option></select></label><label>Detection<select id=findMode><option value=auto>Automatic</option><option value=outline>Plain background</option><option value=manual>Mark by hand</option></select></label></div><button id=pickMedia class="bigchoice primary">Choose photo or video</button><button class=bigchoice id=fromReport>Open scanbook<span>Choose a replay PNG, Gem Recut PDF or saved JSON from Files.</span></button><button class=bigchoice id=myTray>My seven stones<span>Open the recorded crops from your private study.</span></button><button class=bigchoice id=samples>Try the practice tray<span>Six simulated cuts and the photographed opal.</span></button><p class=small>Remove the lid, avoid direct flash and hold focus for a few seconds. For rings, show just the center stone. Everything runs in this browser.</p>')
 $('pickMedia').onclick=()=>{mount=$('setting').value==='In jewelry';srcMode=$('findMode').value;pendingProfile=0;$('sourceFile').click()}
 $('fromReport').onclick=()=>$('importFile').click()
 $('myTray').onclick=()=>{closeBox();Desk.openCollection()}
 $('samples').onclick=()=>{closeBox();load(examples[0],examples)}
}
$('newStone').onclick=newStone
function roughShape(f){return f.fill>.812?(f.L/f.V>1.14?'Emerald':'Princess'):f.L/f.V<1.06?'Round':'Oval'}
function makeEntry(frames,title,ring=mount){
 let first=frames[0],ratio=V.median(frames.map(t=>t.L/t.V)),shape=roughShape(first)
 let a=stone([title,shape,shape==='Round'?1:clamp(ratio,1,3.5),first.rgb,'Unknown',['Emerald','Baguette'].includes(shape)?'Steps':'Split'])
 return {...a,demo:false,ring,frames,observed:ratio}
}
function squareCrop(c,f){
 let n=Math.ceil(1.62*f.L),left=Math.round(f.x-n/2),top=Math.round(f.y-n/2),size=Math.min(n,1024)
 let crop=canvas(size),g=crop.getContext('2d')
 g.imageSmoothingQuality='high';g.fillStyle='#162f3c';g.fillRect(0,0,size,size);g.drawImage(c,left,top,n,n,0,0,size,size)
 let k=size/n
 let r={...f,src:crop.toDataURL(size<400?'image/png':'image/jpeg',.98),x:(f.x-left)*k,y:(f.y-top)*k,L:f.L*k,V:f.V*k,sourceV:f.V,poly:f.poly.map(([x,y])=>[(x-left)*k,(y-top)*k])}
 Object.assign(r,V.quality(pixels(crop),size,size,r))
 return r
}
function nativeCrop(c,f,src){
 // Keep guide calibration in the detection plane. Decode the stone region from
 // the full original, independent of the lower-resolution outline detector.
 let k=(src.videoWidth||src.naturalWidth||src.width)/c.width
 let r=squareCrop(src,{...f,x:f.x*k,y:f.y*k,L:f.L*k,V:f.V*k,poly:f.poly.map(([x,y])=>[x*k,y*k])})
 r.nativeV=f.V*k;r.sourceV=f.V
 return r
}
function resized(c,n){
 let w=c.videoWidth||c.naturalWidth||c.width,h=c.videoHeight||c.naturalHeight||c.height,k=Math.min(1,n/Math.max(w,h))
 if(!w||!h)throw Error('No picture available yet.')
 let out=canvas(Math.max(1,w*k),Math.max(1,h*k));out.getContext('2d').drawImage(c,0,0,out.width,out.height);return out
}
function seek(m,t){
 if(Math.abs(m.currentTime-t)<.003&&m.readyState>=2&&!m.seeking)return Promise.resolve()
 return new Promise((ok,no)=>{
 let timer=setTimeout(()=>done(false),5500)
 function pass(){done(true)}
 function done(flag){m.removeEventListener('seeked',pass);clearTimeout(timer);flag?ok():no(Error('Seeking stalled. Pause on a clear frame and use that frame.'))}
 m.addEventListener('seeked',pass);m.currentTime=t
 })
}
function guidance(f){return Math.round(f.focus*100)+' focus · '+Math.round(f.nativeV||f.sourceV||f.V)+' px wide · '+pct(f.glare,0)+' glare'}
// Draw from the original decoder for both cached and uncached samples.
// A rectangle copied out of the detection bitmap can use a different
// interpolation filter, even for a nominally 1:1 resize.
function clipCrop(m,f,raw){
 const k=f.factor,side=Math.ceil(f.L*k*1.62),n=Math.min(side,1024)
 const x=Math.round(f.x*k-side/2),y=Math.round(f.y*k-side/2)
 const c=canvas(n),g=c.getContext('2d')
 if(raw)g.putImageData(new ImageData(raw,n,n),0,0)
 else{
  g.imageSmoothingQuality='high';g.fillStyle='#162f3c';g.fillRect(0,0,n,n)
  g.drawImage(m,x,y,side,side,0,0,n,n)
 }
 return {c,sx:x,sy:y,side,n,k,s:n/side}
}
async function rankClip(m,id){
 if(!Number.isFinite(m.duration)||m.duration<.25)throw Error('Use a paused frame from this clip.')
 m.pause();m.controls=false
 const cutouts=Study.cutouts()
 let detector
 const progress=mk('progress')
 progress.id='scanProgress';progress.setAttribute('aria-label','Video scan');progress.max=1;progress.value=0
 $('loadMsg').after(progress)
 let stop=false,candidates=[],count=Math.min(30,Math.max(8,Math.ceil(m.duration*1.2))),end=m.duration-.055
 $('mediaActions').hidden=true;$('cancelRank').hidden=false;$('cancelRank').disabled=false
 $('cancelRank').onclick=()=>{stop=true;$('cancelRank').disabled=true;txt('loadMsg','Stopping scan…')}
 let tick=async(t,label)=>{
 if(id!==acquire||stop)throw Error('Scan paused. Try a frame manually.')
 txt('loadMsg',label);await seek(m,t);if(id!==acquire)throw Error('Stopped')
 const k0=Math.min(1,970/Math.max(m.videoWidth,m.videoHeight))
 if(!detector)detector=canvas(m.videoWidth*k0,m.videoHeight*k0)
 const c=detector
 c.getContext('2d',{willReadFrequently:true}).drawImage(m,0,0,c.width,c.height)
 const p=pixels(c)
 let list=srcMode==='outline'?V.photos(p,c.width,c.height,'outline'):V.video(p,c.width,c.height)
 let k=m.videoWidth/c.width
 for(let f of list){
  f.time=t;f.factor=k
 }
 // Keep just the strongest two small full-resolution candidates per
 // moment. Other views are recovered by seeking the original clip.
 for(const f of list.slice().sort((a,b)=>b.score-a.score).slice(0,2)){
  cutouts.keep(f,Math.ceil(f.L*k*1.62),()=>pixels(clipCrop(m,f).c))
 }
 candidates.push(list)
 progress.value=.63*Math.min(1,candidates.length/count)+.16*Math.max(0,(candidates.length-count)/18)
 }
 try{
 for(let i=0;i<count;i++)await tick(end*(i+.28)/count,'Looking inside the stone · '+(i+1)+' / '+count)
 let hits=V.choose(candidates)
 if(!hits.length)throw Error('Could not isolate a colored stone. Pause the clip and mark its outline.')
 let seeds=[...new Set([hits[0],hits.slice().sort((a,b)=>b.V-a.V)[0],hits.find(t=>Math.abs(t.time-hits[0].time)>1.5)].filter(Boolean))]
 let j=0
 for(let f of seeds)for(let offset of [-.27,-.12,-.045,.045,.12,.27]){
 let t=clamp(f.time+offset,0,end)
 if(candidates.some(li=>li[0]&&Math.abs(li[0].time-t)<.025))continue
 await tick(t,'Checking nearby frames for focus · '+(++j))
 }
 hits=V.choose(candidates)
 let ordered=[],bySize=hits.slice().sort((a,b)=>b.V*(.3+b.focus)-a.V*(.3+a.focus))
 for(let f of [hits[0],bySize[0],...V.shortlist(hits,8),...hits]){
 if(!f||ordered.some(g=>Math.abs(f.time-g.time)<Math.min(.105,end/14)))continue
 ordered.push(f);if(ordered.length===12)break
 }
 const frames=[]
 // Read any missed native crops in time order. Restore ranking order before
 // tie-breaking so the order of decoding never changes the shortlist.
 const schedule=ordered.slice().sort((a,b)=>a.time-b.time)
 for(let f of schedule){
 if(stop||id!==acquire)throw Error('Scan paused. Use the current frame instead.')
 let t=f.time;txt('loadMsg','Checking original pixels · '+(frames.length+1)+' / '+ordered.length)
 const saved=cutouts.get(f)
 if(!saved)await seek(m,t)
 if(id!==acquire||stop)throw Error('Scan paused. Use the current frame instead.')
 const {c,sx,sy,side,n,k,s}=clipCrop(m,f,saved)
 progress.value=.79+.15*(frames.length+1)/ordered.length
 let rect={...f,x:(f.x*k-sx)*s,y:(f.y*k-sy)*s,L:f.L*k*s,V:f.V*k*s,sourceV:f.V*k,poly:f.poly.map(([x,y])=>[(x*k-sx)*s,(y*k-sy)*s])}
 Object.assign(rect,V.quality(saved||pixels(c),n,n,rect))
 frames.push({...rect,boxCrop:[sx,sy,side,n],src:c.toDataURL(n<400?'image/png':'image/jpeg',.98),label:'Video crop'})
 }
 cutouts.clear()
 const order=new Map(ordered.map((item,i)=>[item.time,i]))
 frames.sort((a,b)=>order.get(a.time)-order.get(b.time))
 let best=V.shortlist(frames)
 if(!best.length)throw Error('Choose a frame manually.')
 let largest=best.slice().sort((a,b)=>b.V-a.V)[0]
 best[0].badge=best[0].focus<.36?'Best available · try refocusing':'Best balance of focus, size and exposure'
 if(largest!==best[0])largest.badge='Largest view passing the detail check'
 if(id!==acquire||stop)throw Error('Scan paused.')
 for(let f of new Set([best[0],largest])){
  if(stop||id!==acquire)throw Error('Scan paused.')
  if(f.boxCrop[3]>560||f.V<16)continue
  txt('loadMsg','Checking nearby frames for a stable, clearer crop…')
  try{await Detail.stack(m,f,end,()=>stop||id!==acquire);progress.value+=.03}catch{break}
 }
 if(stop||id!==acquire)throw Error('Scan paused.')
 for(let f of best)delete f.boxCrop
 let a=makeEntry(best,'Video study');a.sampleCount=candidates.length;a.checkedFrames=frames.length
 finishCapture([a],a)
 }finally{cutouts.clear();progress.remove();if(id===acquire){m.controls=true;$('mediaActions').hidden=false;$('cancelRank').hidden=true}}
}
function finishCapture(rows,target){
 release();closeBox();load(target,rows)
 if(!target.demo)toast('Check the outline, then set the material in Stone details.')
}
function choosePhoto(c,src=c){
 lastSource=c
 let picks=srcMode==='manual'?[]:V.photos(pixels(c),c.width,c.height,srcMode)
 if(!picks.length||mount&&srcMode!=='outline')return manualFace(c,null,src)
 let data=picks.map((f,i)=>makeEntry([nativeCrop(c,f,src)],picks.length>1?'Stone '+(i+1):'Photo study'))
 for(let a of data)Object.defineProperty(a,"source",{value:c,enumerable:false,configurable:true});if(picks.length===1){finishCapture(data,data[0]);return}
 show('Select a stone','<p>'+data.length+' possible stones. Choose the one to inspect first. All candidates stay in the session tray.</p><div id=photoTray class=ribbon></div><button id=fixFace>Mark another outline</button>')
 for(let a of data){
 let b=button('',()=>finishCapture(data,a)),im=mk('img');im.src=a.frames[0].src;b.append(im,a.title);$('photoTray').append(b)
 }
 $('fixFace').onclick=()=>manualFace(c,null,src)
}
$('sourceFile').onchange=async()=>{
 let file=$('sourceFile').files[0];$('sourceFile').value='';if(!file)return
 if(!pendingProfile&&file.size<=32000000&&(file.type==='image/png'||/\.png$/i.test(file.name))){
  let token=acquire
  try{if(await openStudy(file,true)||token!==acquire)return}catch(e){toast('Could not read replay data. Opening as a photo.')}
 }
 release();let id=acquire,video=file.type.startsWith('video/')||/\.(mp4|m4v|mov|webm)$/i.test(file.name),url=URL.createObjectURL(file)
 show(pendingProfile?'Choose a profile':'Inspect media','<p id=loadMsg role=status>Opening on this device…</p><div id=mediaHolder></div><button hidden id=cancelRank>Stop automatic scan</button><div id=mediaActions class=actions hidden></div><button id=retryMedia hidden>Choose another file</button>')
 let src=video?mk('video'):new Image(),did=false
 const fail=()=>{
  if(acquire!==id||did)return
  txt('loadMsg',video?'No frame yet. Try Play or choose a different clip. A clear screenshot also works.':'Could not read the image. Try a JPEG, PNG or screenshot.')
  $('retryMedia').hidden=false
 }
 $('retryMedia').onclick=()=>$('sourceFile').click()
 let timer=setTimeout(fail,8000)
 cleanMedia=()=>{clearTimeout(timer);if(video){src.pause();src.removeAttribute('src');src.load()}URL.revokeObjectURL(url)}
 function use(manual=false){
 try{
 let c=resized(src,1800)
 if(pendingProfile)profileCanvas(c,pendingProfile)
 else if(manual)manualFace(c,null,resized(src,Math.max(src.videoWidth,src.videoHeight)))
 else choosePhoto(c,video?resized(src,Math.max(src.videoWidth,src.videoHeight)):src)
 }catch(e){if($('loadMsg'))txt('loadMsg','Unable to read that view. Try a screenshot.')}
 }
 function scan(){rankClip(src,id).catch(e=>{if(id===acquire&&$('loadMsg'))txt('loadMsg',e.message)})}
 function ready(){
 if(id!==acquire||did||video&&src.readyState<2)return
 did=true;clearTimeout(timer)
 $('retryMedia').hidden=true
 if(!video){use();return}
 $('mediaActions').hidden=false
 src.pause();txt('loadMsg',pendingProfile?'Pause with the rim level and choose Use frame.':srcMode==='manual'||mount?'Pause on a clear view, then mark the outline of the stone.':'Pause and use a clear frame, or scan the clip automatically.')
 if(!pendingProfile&&srcMode!=='manual'&&!mount)scan()
 }
 src.onerror=fail
 if(video){
 src.controls=true;src.muted=true;src.playsInline=true;src.preload='auto';$('mediaHolder').append(src)
 const manual=!pendingProfile&&(srcMode==='manual'||mount)
 if(!manual)$('mediaActions').append(button('Use frame',()=>{src.pause();use()},'primary'))
 if(!pendingProfile){
  $('mediaActions').append(button('Mark this frame',()=>{src.pause();use(true)},manual?'primary':''))
  if(!manual)$('mediaActions').append(button('Find clearest frames',scan))
 }
 src.onloadeddata=src.oncanplay=src.onplaying=ready;src.src=url;src.load();src.play()?.catch(()=>{})
 }else{src.onload=ready;src.src=url}
}
function markCanvas(c,pts,fn,closed=false,auto=false){
 let v=$('markCanvas');v.width=c.width;v.height=c.height;let g=v.getContext('2d'),ratio=c.width/(v.clientWidth||400)
 g.drawImage(c,0,0);line(g,pts,'#0b2a3e',4*ratio,closed);line(g,pts,'#5bf7ce',2*ratio,closed)
 pts.forEach(([x,y],i)=>{circle(g,x,y,5*ratio,'#ffc959','#132631',ratio);if(!auto)label(g,clamp(x,10*ratio,c.width-10*ratio),clamp(y-18*ratio,11*ratio,c.height-11*ratio),i+1,'#ffdb82',9*ratio)})
 v.onclick=e=>fn(pos(e,v))
}
function manualFace(c,existing,src=c){
 release()
 show('Fit the outline','<p>Tap at least four points around the outside edge. Include the ends and widest sides. Add more points for a closer fit. The tool finds a convex perimeter.</p><canvas id=markCanvas class="photo tall"></canvas><p id=fitStatus></p><div class=actions><button id=undoPt>Undo</button><button id=restartPt>Clear</button><button class=primary id=acceptFace>Use outline</button></div>')
 if(existing){
  const warning=mk('p','call warn')
  warning.textContent='Using a new outline clears this stone’s pins, profile measurements, scale and trial cut. Close to keep your current work.'
  $('markCanvas').before(warning)
 }
 let pts=[]
 function draw(){
 $('undoPt').disabled=$('restartPt').disabled=!pts.length
 let poly=V.hull(pts.slice()),box=poly.length>=3?V.box(poly):null
 let ok=box&&box.V>=12&&box.L/box.V<=3.5&&pts.length>=4
 txt('fitStatus',ok?'Estimated L/W '+fmt(box.L/box.V):'Tap the boundary · '+pts.length+' points')
 $('acceptFace').disabled=!ok
 markCanvas(c,pts,pt=>{if(pts.length<32){pts.push(pt);draw()}else txt('fitStatus','32 points reached. Undo one to change it, or use the outline.')})
 if(poly.length>2)line($('markCanvas').getContext('2d'),poly,'#53ffca',2*c.width/$('markCanvas').clientWidth,true)
 $('acceptFace').onclick=()=>{
 if(!ok)return
 let f={...box,poly,manual:true,fill:.78}
 Object.assign(f,V.quality(pixels(c),c.width,c.height,f))
 if(existing){
 let pxToSource=(existing.sourceV||existing.V)/existing.V
 if(existing.nativeV)existing.nativeV*=f.V/existing.V
 delete existing.stack;delete existing.used;delete existing.coverage
 Object.assign(existing,f);existing.sourceV=f.V*pxToSource;revert(active);active.k=clamp(box.L/box.V,1,3.5);active.observed=active.k;active.rgb=f.rgb
 if(active.shape==='Round'&&active.k>1.07)active.shape='Oval'
 if(active.shape==='Round')active.k=1
 active.views={};active.pins=[];delete active.checked;delete active.width;active.depth=.41
 closeBox();resetSearch();go('inspect')
 }else{let a=makeEntry([nativeCrop(c,f,src)],'Marked stone');finishCapture([a],a)}
 }
 }
 $('undoPt').onclick=()=>{pts.pop();draw()};$('restartPt').onclick=()=>{pts=[];draw()};draw()
}
$('boundary').onclick=async()=>{let f=capture();if(f)manualFace(block(await loading(f.src)),f)}
$('detailsBtn').onclick=()=>{
 let a=active,orig=a.original||a
 show('Stone details','<label>Name<input id=stoneTitle maxlength=65 value="'+esc(a.title)+'"></label><div class=fields><label>Material<select id=identity>'+opts(Object.keys(materials).filter(m=>a.frames.length||m===orig.mat||!['Opal','Lab opal'].includes(m)),orig.mat)+'</select></label><label>Outline<select id=formShape>'+opts(Object.keys(O.designs),orig.shape)+'</select></label></div><label><input type=checkbox id=isRing '+(a.ring?'checked':'')+'> Set in jewelry</label><label><input type=checkbox id=otherOptics '+(a.field?.otherOptics?'checked':'')+'> Opaque, play-of-color or assembled stone</label><p class=small>For these materials and opal, use the cost scenario only. Materials and outline types are assumptions. Changing the outline or setting resets profiles. Material and outline changes reset trial designs. Round uses equal axes. Changing the material does not identify a gem.</p><button id=detailSave class=primary>Apply details</button>')
 $('detailSave').onclick=()=>{
 let mat=$('identity').value,shape=$('formShape').value,ring=$('isRing').checked,other=$('otherOptics').checked
 a.title=$('stoneTitle').value.trim()||'Untitled'
 if(mat===orig.mat&&shape===orig.shape&&ring===a.ring&&other===!!a.field?.otherOptics){
  closeBox();header();if(!$('collectionCard').hidden)drawTray();return
 }
 let old=orig.mat
 revert(a)
 a.mat=mat;a.ri=materials[mat];a.field={...a.field,otherOptics:other,phenomenon:['Opal','Lab opal'].includes(mat)||other,tentative:mat===old&&!!a.field?.tentative}
 if(shape!==a.shape||ring!==a.ring){a.k=shape==='Round'?1:a.observed||O.designs[shape];a.shape=shape;a.views={};delete a.checked;a.depth=.41}
 a.ring=ring;resetSearch();closeBox();go(screen,false,screen==='learn'?Field.current():'pair')
 }
}
function solveProfile(points){
 let [a,b,c]=points
 if(!c)return null
 if(a[0]>b[0])[a,b]=[b,a]
 let dx=b[0]-a[0],dy=b[1]-a[1],square=dx*dx+dy*dy
 if(dx<20||Math.abs(dy)>dx*.16)return null
 let r=((c[1]-a[1])*dx-(c[0]-a[0])*dy)/square
 let offset=((c[0]-a[0])*dx+(c[1]-a[1])*dy)/square
 return r>.065&&r<.95&&offset>.12&&offset<.88?{r,offset}:null
}
function suggest3(p,w,h){
 let lum=i=>(p[4*i]+2*p[4*i+1]+p[4*i+2])/4,border=[],rows=[]
 for(let i=0;i<w*h;i+=5)if(i%w<5||i%w>w-6||i<5*w||i>(h-5)*w)border.push(lum(i))
 border.sort((a,b)=>a-b);let bg=border[border.length>>1]
 if(bg<110)return []
 for(let y=1;y<h-1;y++){
 let l=w,r=0,count=0
 for(let x=1;x<w-1;x++)if(lum(y*w+x)<bg-46){l=Math.min(l,x);r=x;count++}
 if(count>=3&&l>w*.01&&r<w*.99)rows.push({y,l,r,w:r-l})
 }
 let max=Math.max(...rows.map(a=>a.w))
 if(max<w*.12||rows.length<12)return []
 let band=rows.filter(a=>a.w>=max*.975),rim=band.at(-1),tip=rows.at(-1)
 if(!rim||tip.w>max*.32||rim.y-rows[0].y<max*.025||tip.y>=h-3)return []
 let pts=[[rim.l,rim.y],[rim.r,rim.y],[(tip.l+tip.r)/2,tip.y]]
 return solveProfile(pts)?pts:[]
}
function combine3(f,a,b){
 if(!a||!b)return null
 let u=a.r,v=b.r*f.k,gap=Math.abs(u-v)/Math.max(u,v)
 return {u,v,gap,ok:gap<=.10,ratio:(u+v)/2}
}
function guide(){closeBox();go('profiles',false)}
function profileCanvas(c,id){
 release()
 show(id===1?'Across the short width':'Across the length','<p>Inspect the triangle. To correct it, mark the two ends of the <b>lower girdle</b>, then the bottom tip. A broad keel may need a different angle.</p><canvas id=markCanvas class="photo tall"></canvas><p id=profileMsg></p><div class=actions><button id=resetProfile>Mark three points</button><button id=profileOK class=primary>Confirm profile</button><button id=back3>Back</button></div>')
 let pts=suggest3(pixels(c),c.width,c.height)
 function redraw(){
 $('resetProfile').disabled=!pts.length
 let solve=solveProfile(pts)
 markCanvas(c,pts,p=>{if(pts.length===3)pts=[];pts.push(p);redraw()},true)
 txt('profileMsg',solve?'Depth ≈ '+pct(solve.r)+' of this span. Check every mark.':['Tap the lower rim at the left.','Tap the lower rim at the right.','Tap the tip.','Geometry unclear. Retake level or tap to start again.'][pts.length])
 $('profileOK').disabled=!solve
 $('profileOK').onclick=()=>{
 if(!solve)return
 let a=active;revert(a);resetSearch()
 a.views[id]={...solve,thumb:resized($('markCanvas'),300).toDataURL('image/jpeg',.84)}
 a.checked=combine3(a,a.views[1],a.views[2])
 if(a.checked?.ok&&(a.checked.ratio<.18||a.checked.ratio>.8)){a.checked.ok=false;a.checked.outside=true}
 a.depth=a.checked?.ok?a.checked.ratio:.41
 guide()
 }
 }
 $('back3').onclick=guide;$('resetProfile').onclick=()=>{pts=[];redraw()};redraw()
}
function calibrate(){
 show('Calibrate the face','<p>Tap the two ends of a reference in the same plane as the stone. Use the original photo from this session or the saved crop.</p><label>Reference<select id=refLength><option value=10>10 mm ruler interval</option><option value=5>5 mm ruler interval</option><option value=24.26>US quarter diameter</option></select></label><canvas id=markCanvas class="photo tall"></canvas><p id=refMsg></p><button id=useScale class=primary disabled>Apply scale</button>')
 let f=capture(),full=active.source===lastSource&&lastSource&&f.sourceV
 let p=[]
 function draw(c){
 markCanvas(c,p,t=>{if(p.length===2)p=[];p.push(t);draw(c)})
 let distance=p.length===2?Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]):0
 let width=+$('refLength').value*(full?f.sourceV:f.V)/distance
 $('useScale').disabled=distance<25||!Number.isFinite(width)||width<.01||width>500
 txt('refMsg',distance>=25?$('useScale').disabled?'Scale is out of range. Recheck the reference and points.':'Estimated width '+fmt(width)+' mm. Tap to restart.':'Select two separated points. Skip if the scale is outside the view.')
 $('useScale').onclick=()=>{active.width=width;resetSearch();guide()};$('refLength').onchange=()=>draw(c)
 }
 if(full)draw(lastSource);else loading(f.src).then(im=>{if($('refLength'))draw(block(im))})
}
