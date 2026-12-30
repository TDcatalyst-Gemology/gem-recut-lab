'use strict'
const O=Optics,V=Vision,$=id=>document.getElementById(id),$$=s=>Array.from(document.querySelectorAll(s))
const D=O.D,clamp=O.clamp,fmt=(x,d=2)=>Number.isFinite(x)?x.toFixed(d):'—',pct=(x,d=1)=>fmt(100*x,d)+'%',deg=x=>fmt(x,1)+'°',txt=(id,s)=>$(id).textContent=s
const esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const mk=(t,c='')=>{let a=document.createElement(t);a.className=c;return a},button=(t,fn,c='')=>{let a=mk('button',c);a.textContent=t;a.onclick=fn;return a}
const opts=(a,cur)=>a.map(n=>'<option'+(n===cur?' selected':'')+'>'+esc(n)+'</option>').join('')
const stats=a=>'<div class=stats>'+a.map(([k,v])=>'<div><b>'+esc(v)+'</b><span>'+esc(k)+'</span></div>').join('')+'</div>'
const swatch=(color,label)=>'<span><i class=dot style="background:'+color+'"></i>'+label+'</span>'
const hue=['','#ffca62','#ba9dff','#ff8584','#72e2ce'],ink=['','#ff826b','#baa6ff','#bfcad5']
const tags=['','Pale patch','Dark patch','Strong glare','Your marker']
const mapKeys=swatch('#4cd6ba','Top')+swatch('#ff7760','Bottom')+swatch('#b0a9ff','Rim')+swatch('#50637a','Unresolved')
const materials={'Unknown':1.60,'Aquamarine':1.577,'Emerald':1.58,'Morganite':1.58,'Tourmaline':1.63,'Sapphire':1.765,'Ruby':1.765,'Quartz':1.544,'Amethyst':1.544,'Citrine':1.544,'Topaz':1.62,'Spinel':1.718,'Peridot':1.67,'Garnet':1.76,'Zircon':1.94,'Diamond':2.417,Tanzanite:1.695,Beryl:1.58,Chrysoberyl:1.75,Opal:1.45,'Lab opal':1.45,Moissanite:2.64,Custom:1.6}
const layouts=['Single','Split','Steps']
const seeds=[['Aquamarine','Oval',1.42,[42,173,230],'Aquamarine','Split'],['Garnet','Emerald',1.39,[214,48,66],'Garnet','Steps'],['Pink oval','Oval',1.18,[229,100,155],'Unknown','Split'],['Lime square','Princess',1.04,[161,192,55],'Unknown','Steps'],null,['Amber square','Princess',1.07,[236,151,39],'Unknown','Split'],['Amethyst','Emerald',1.34,[156,104,211],'Amethyst','Steps']]
function stone([title,shape,k,rgb,mat,style]){
 return {title,shape,k,rgb,mat,style,ri:materials[mat],depth:.41,g:.035,crown:.15,table:.55,frames:[],pick:0,demo:true,ring:false,flip:false,notes:'',observations:{},prices:{currency:'USD'},views:{},pins:[]}
}
// A recorded opal takes the place of the transparent green practice model.
function recordedStone(card){
 const {title,shape,mat,k,rgb,style,pick}=card
 const frames=card.frames.map(f=>({...f,rgb:f.rgb.slice(),poly:f.poly.map(p=>p.slice())}))
 const a={...stone([title,shape,k,rgb.slice(),mat,style]),frames,pick,observed:k,demo:false,
  field:{phenomenon:['Opal','Lab opal'].includes(mat)},prices:{currency:'USD',sampleWeight:.3}}
 if(mat==='Lab opal'){
  a.title='Green opal'
  // Hand-marked oval in the saved close view. The source pixels are unchanged.
  Object.assign(frames[0],V.ellipse(58,64,102,73,-.57))
  a.k=a.observed=frames[0].L/frames[0].V
 }
 return a
}
const collection=StudyPhotos.map(recordedStone)
const examples=seeds.map(s=>s?stone(s):recordedStone(StudyPhotos.find(a=>a.mat==='Lab opal')))
let manualPin=false
let active=examples[0],tray=examples,screen='inspect',layer='plain',areas=[],spot=0,projection=null,held=false,images=new Map(),rawMaps=[],marks=[],renderGen=0,toastTimer,photoGen=0
let cam=O.camera(),yaw=0,tilt=0,light=27,backing=0,mode='gem',hitPoint=[.23,.07],rayStep=-1,rock=0,labProjection,rayInfo,lastMesh
function params(a=active,override={}){
 let {shape,k,rgb,style,ri,depth,g,crown,table}=a
 return {shape,k:shape==='Round'?1:k,rgb,style,ri,depth,g,crown,table,...override}
}
function capture(){return active.frames[active.pick]}
function modelWidth(a=active){return a.sweepUse?.width||a.width}
function stoneStatus(a=active){
 if(a.sweepUse)return 'Scan-based model · estimated'
 return a.demo?'Rendered example':a.field?.phenomenon?'Recorded · photo study':a.ring?'Mounted · visible outline':a.checked&&a.checked.ok?'Two profiles · estimated depth':a.checked?'Profiles disagree':'Face only · assumed depth'
}
function toast(s){clearTimeout(toastTimer);txt('toast',s);$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,4200)}
function show(title,html){
 $('content').oninput=null;txt('modalTitle',title);$('content').innerHTML=html
 if(!$('modal').open)$('modal').showModal()
 $('modal').scrollTop=0
}
function closeBox(){$('modal').close()}
$('closeModal').onclick=closeBox
function saveAs(blob,name){let a=mk('a');a.download=name;a.href=URL.createObjectURL(blob);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function png(c,name){c.toBlob(b=>{if(b)saveAs(b,name+'.png');else toast('Could not save this image.')})}
function loading(src){
 if(images.has(src))return images.get(src)
 let p=new Promise((ok,no)=>{let a=new Image();a.onload=()=>ok(a);a.onerror=()=>no(Error('Image unavailable. Please choose a JPEG.'));a.src=src})
 images.set(src,p);if(images.size>25)images.delete(images.keys().next().value);return p
}
function canvas(w,h=w){let c=mk('canvas');c.width=Math.round(w);c.height=Math.round(h);return c}
function pixels(c){return c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data}
function block(pic){let c=canvas(pic.naturalWidth,pic.naturalHeight);c.getContext('2d').drawImage(pic,0,0);return c}
function bounds(c,max=800){
 let w=c.clientWidth||360,h=c.clientHeight||w*.71,ratio=Math.min(2,max/w,window.devicePixelRatio||1)
 c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)
 return {w:c.width,h:c.height,g:c.getContext('2d'),px:ratio}
}
function pos(e,c){let b=c.getBoundingClientRect();return [(e.clientX-b.left)*c.width/b.width,(e.clientY-b.top)*c.height/b.height]}
function line(g,p,color,size=1,closed=false,fill=''){
 if(!p.length)return
 g.beginPath();for(let [x,y] of p)g.lineTo(x,y);if(closed)g.closePath()
 if(fill){g.fillStyle=fill;g.fill()}if(color){g.strokeStyle=color;g.lineWidth=size;g.stroke()}
}
function circle(g,x,y,r,fill,stroke='',w=1){
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
}
function label(g,x,y,t,color,sz){
 circle(g,x,y,sz,color,'#0f273b',sz*.14);g.fillStyle='#0c2131';g.font='bold '+Math.round(sz*1.12)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y)
}
function activate(id,key,v){
 for(let b of $(id).querySelectorAll('button[data-'+key+']')){let on=b.dataset[key]===String(v);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}
}
function header(){
 Evidence.label()
 txt('source',active.demo?'Practice · simulated':stoneStatus());txt('name',active.title)
 txt('subtitle',(active.shape==='Emerald'?'Emerald cut':active.shape)+' · '+fmt(active.k)+' L/W · '+(active.mat==='Unknown'?'Material unconfirmed':active.mat==='Lab opal'?'Lab opal label · unverified':active.mat+' assumed')+(modelWidth()?' · '+fmt(modelWidth())+' mm wide':''))
}
function go(where,scroll=true,lesson='pair',focus=null){
 if(active.field?.phenomenon&&(['model','profiles','facets','sweep'].includes(where)||!capture()&&['inspect','learn','motion'].includes(where)))where='ideal'
 let pending
 if(where!=='model')stopRock()
 const previous=screen
 if(previous==='ideal')Ideal.leave()
 screen=where;for(let c of $$('.screen'))c.hidden=c.id!==screen
 Desk.sync(where,lesson);header()
 if(where==='inspect')pending=inspect()
 if(where==='ideal')pending=Ideal.start(focus||(previous==='inspect'&&projection?areas[spot]:null))
 if(where==='profiles')Desk.profiles()
 if(where==='model'){controls();renderModel()}
 if(where==='cut')cutPage()
 if(where==='book')bookPage()
 if(where==='learn')Field.start(lesson);else Field.leave()
 if(where==='sweep')Sweep.start();else Sweep.leave()
 if(where!=='motion')Motion.stop()
 if(where==='facets')FacetApp.start();else FacetApp.leave()
 ButtonGuide.sync(where,lesson)
 if(scroll)window.scrollTo(0,0)
 return pending
}
for(let b of $$('[data-view]'))b.onclick=()=>go(b.dataset.view)
function load(a,rows=tray,where='inspect'){
 $('firstLimits').open=false
 for(const s of rows){
  s.prices=Estimate.normalize(s.prices)
  if(['Opal','Lab opal'].includes(s.mat))s.field={...s.field,phenomenon:true}
 }
 held=false;projection=null;areas=[];FacetApp.reset()
 stopRock();active=a;tray=rows;spot=a.pins?.length?10:0;layer=(a.demo||rows===collection||a.field?.phenomenon)&&!a.pins?.length?'plain':'flags';hitPoint=[.23,.07];yaw=tilt=0;mode='gem';rayStep=-1;light=27;backing=0;activate('surfaces','back',0);$('light').value=27
 resetSearch();go(where)
}
function describe(){
 Desk.imageMode()
 let f=capture()
 $('imgtools').hidden=!f
 $('pinMode').hidden=layer==='change';$('align').hidden=layer!=='predict'||!!active.field?.phenomenon;$('exportImage').hidden=layer==='change'
 $('priority').hidden=!active.frames.some(t=>Number.isFinite(t.rank));$('jumpFrame').value=''
 manualPin=false;txt('pinMode','Pin an area');$('frameBox').hidden=active.frames.length<2
 $('layerNote').hidden=layer!=='predict'&&layer!=='change'
 txt('layerNote',layer==='change'?'Hypothesis · Same relative face position after recutting. Recut area may shrink.':'Hypothesis · Assumed facet layout aligned to the outline.')
 txt('viewLabel',active.demo?'Sample model':Number.isFinite(f?.time)?'Video frame':'Your photo')
 txt('stamp',layer==='change'?'Simulated difference':layer==='predict'?'Predicted · idealized':active.demo?'Simulated stone':(f?.label||'Captured view')+(f?.time!=null?' · '+fmt(f.time)+' s':''))
 $('layers').querySelector('[data-layer=plain]').textContent=active.demo?'Render':'Photo'
 txt('hold',active.demo?'Hold for render':window.matchMedia?.('(max-width: 615px)').matches?'Hold for raw':'Hold for raw photo')
 $('legend').innerHTML=active.demo&&layer==='plain'?'Tap a point, then choose Trace this area.':layer==='plain'?(active.field?.phenomenon?'Tap a spot or choose Compare for a closer view.':'Tap to pin a spot. Choose Highlights to see patches or Ideal cut for a comparison.'):layer==='change'?swatch('#4cecc0','Gain · upward')+swatch('#ff6973','Loss · upward')+swatch('#b1b8be','Unchanged'):layer==='predict'?mapKeys:active.demo?swatch(ink[1],'Modeled bottom exits')+swatch(ink[2],'Rim exits'):swatch(hue[1],'Pale')+swatch(hue[2],'Dark')+swatch(hue[3],'Glare')
 activate('layers','layer',layer)
 $('quality').hidden=!f
 if(f){
  let problems=warnings(f)
  txt('photoQuality',Math.round(f.V)+' px across'+(f.V<90?' · small crop':f.focus<.36?' · soft focus':f.glare>.025?' · glare':''))
  txt('qualityTitle',problems.length?'Image check · '+problems.length+(problems.length===1?' caution':' cautions'):'Image check')
  $('qualityBody').innerHTML=stats([['Crop width',Math.round(f.V)+' px'],['Focus index',Math.round(f.focus*100)+'/100'],['Clipped light',pct(f.glare)]])+'<p>'+(problems.join(' ')||'Check the outline before modeling.')+'</p><p class=small>Focus compares interior edge detail. Glare or noise can raise it. Zoom affects the display only.</p>'
 }
}
function warnings(f){
 return [f.V<55?'Very few pixels span this stone. Move closer or use an optical macro lens.':f.V<90?'Small image. Use a closer view to inspect facets.':'',f.focus<.36?'Soft or low-detail interior. Refocus under diffuse light.':'',f.glare>.025?'Glare obscures part of the surface. Move the lamp.':'',f.fill<.60?'Check the irregular outline.':'',f.manual?'Boundary is manually positioned.':'',active.ring?'Prongs and reflections can mimic dark patches.':''].filter(Boolean)
}
function useFrame(i){
 if(!Study.switchFrame(active,i))return false
 spot=active.pins.length?10:0;resetSearch()
 if(spot)layer='flags'
 return true
}
function setTray(open){
 $('trayToggle').setAttribute('aria-expanded',String(open))
 $('collectionCard').hidden=!open
 if(open)drawTray()
 else $('tray').replaceChildren()
}
$('trayToggle').onclick=()=>setTray($('collectionCard').hidden)
$('collectionCard').onkeydown=e=>{if(e.key==='Escape'){setTray(false);$('trayToggle').focus()}}
const thumbs=Study.cache(12),practiceViews=Study.cache(3),measuredViews=Study.cache(8)
function drawTray(){
 let row=$('tray');row.replaceChildren()
 txt('collectionLabel',tray===examples?'Practice tray':tray===collection?'Your seven stones':'Current tray · '+tray.length)
 txt('trayHint',tray===examples?'Six models and a recorded opal.':'Save or export from Notebook to keep this tray.')
 tray.forEach((a,i)=>{
 let b=button('',()=>load(a,tray,screen==='learn'?'learn':screen==='ideal'?'ideal':'inspect'),a===active?'on':'')
 b.setAttribute('aria-pressed',String(a===active))
 if(a.frames.length){let t=mk('img');t.alt='';t.loading='lazy';t.src=a.frames[a.pick].src;b.append(t)}
 else if(!a.field?.phenomenon){
 const p=params(a),c=canvas(152,116)
 const thumb=thumbs.get(Study.signature(p),()=>{
  const m=O.mesh(p),out=O.render(m,O.camera(),152,116,Math.max(p.k/65,1/47),'gem',27)
  return new ImageData(out.bytes,152,116)
 })
 c.getContext('2d').putImageData(thumb,0,0);b.append(c)
 }
 b.append(a.title);row.append(b)
 })
 let picked=row.querySelector('.on');if(picked)row.scrollLeft=Math.max(0,picked.offsetLeft-(row.clientWidth-picked.offsetWidth)/2)
}
function shortList(){
 let row=$('filmstrip');row.replaceChildren()
 if(active.frames.length<2)return
 let f=capture()
 txt('timing',(active.pick+1)+' of '+active.frames.length+' views')
 active.frames.forEach((t,i)=>{
 let b=button('',()=>{
 if(useFrame(i)){inspect();if(!$('collectionCard').hidden)drawTray()}
 },i===active.pick?'on':'')
 let pic=mk('img');pic.alt='';pic.src=t.src;b.append(pic,t.time!=null?fmt(t.time)+' s':t.label||'View '+(i+1))
 let a=mk('small');a.textContent='Focus '+Math.round(t.focus*100)+((i===active.pick?active.pins:t.marks)?.length?' · Pin':'');b.append(a);row.append(b)
 })
 let picked=row.querySelector('.on');if(picked)row.scrollLeft=Math.max(0,picked.offsetLeft-(row.clientWidth-picked.offsetWidth)/2)
 txt('frameStats',(active.sampleCount?active.sampleCount+' moments sampled. ':'')+(f.badge?f.badge+' · ':'')+'L/W here '+fmt(f.L/f.V)+' · model '+fmt(active.k)+'. Use Compare for a second view.')
}
function syntheticMap(a){
 let m=O.mesh(params(a)),N=V.N,cells=[],mask=[],valid=0
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 let u=(i+.5)*2/N-1,v=(j+.5)*2/N-1,r=O.probe(m,O.camera(),u*m.k,-v)
 cells.push({u,v,l:0,c:0});mask.push(r?r.how:0);if(r)valid++
 }
 return {cells,mask,valid}
}
async function inspect(){
 let job=++photoGen
 $('firstRead').hidden=true
 $('inlineFocus').hidden=true
 header();describe();shortList();projection=null;areas=[];marks=[];txt('assessment','Preparing the inspection…')
 let f=capture(),frames=active.frames,modelView=layer==='predict'||layer==='change'||active.demo
 try{
 let image=f?await loading(f.src):null
 if(job!==photoGen)return
 let measured=[]
 if(f&&!active.demo){
 let other=frames.filter(t=>t!==f&&t.time!=null&&f.time!=null&&Math.abs(t.time-f.time)<1.4&&Math.abs(t.L/t.V-f.L/f.V)<.10&&Math.abs(Math.sin(t.angle-f.angle))<.32&&t.V>=25)
 measured=await Promise.all([f,...other].map(async t=>{
 const angle=t.angle+(Math.cos(t.angle-f.angle)<0?Math.PI:0)
 const key=JSON.stringify([angle,t.x,t.y,t.L,t.V,t.poly])
 const pic=await loading(t.src)
 return measuredViews.get(t,()=>Study.cache(2)).get(key,()=>{
  const c=block(pic)
  return V.evidence(pixels(c),c.width,c.height,{...t,angle})
 })
 }))
 }
 if(job!==photoGen)return
 const observed=measured.length?V.regions(measured,f):[]
 FirstRead.render(active,f,observed)
 let maps=layer==='plain'?[]:layer==='change'&&plan?.selected?[comparisonMap(plan)]:modelView?[syntheticMap(active)]:measured
 rawMaps=maps
 areas=maps===measured?observed.slice():maps.length?V.regions(maps,f):[]
 if(modelView)areas=areas.filter(s=>s.tag<3)
 if(layer==='plain')areas=[]
 if(layer==='change')areas=[];else if(layer!=='plain')for(let a of active.pins||[])areas.push({...a,tag:4,q:[]})
 spot=Math.min(spot,Math.max(0,areas.length-1))
 let demoPic=null
 if(!image){
 let m=O.mesh(params(active)),width=564,height=448,unit=Math.max(m.k/(width*.39),1/(height*.39))
 const s=params()
 demoPic=await practiceViews.get(Study.signature(s),async()=>{
  const scale=s.shape==='Heart'||s.ri>2?1:2,w=width*scale,h=height*scale
  const r=await runOptics({op:'preview',s,w,h,bound:unit/scale})
  const pic=canvas(w,h)
  pic.getContext('2d').putImageData(new ImageData(r.bytes,w,h),0,0)
  if(scale===1)return pic
  const out=canvas(width,height);out.getContext('2d').drawImage(pic,0,0,width,height)
  return out
 })
 f=V.ellipse(width/2,height/2,2*m.k/unit,2/unit)
 f.poly=m.poly.map(([x,y])=>[width/2+x/unit,height/2-y/unit])
 }
 let processed=image?await Detail.prepare(image,f):null
 if(job!==photoGen)return
 projection={image:image||demoPic,f,modelView,processed}
 if(processed)Detail.describe(projection)
 drawActual();spotList()
 }catch(e){txt('assessment','Could not prepare that view. Try a different image.');console.error(e)}
}
function drawActual(){
 if(!projection)return
 let {image,f,modelView}=projection,c=$('actual'),{w,h,g,px}=bounds(c,1100)
 let scale=active.demo?Math.min(w/image.width,h/image.height):Math.min(w*.76/Math.max(...f.poly.map(p=>Math.abs(p[0]-f.x)*2)),h*.73/Math.max(...f.poly.map(p=>Math.abs(p[1]-f.y)*2)))
 let ox=w/2-scale*f.x,oy=h/2-scale*f.y
 function target(x,y){return [ox+scale*x,oy+scale*y]}
 let flip=modelView&&active.flip&&!active.demo?-1:1
 function point(u,v){return target(...V.local(f,u*flip,v*flip))}
 Object.assign(projection,{point,scale,ox,oy,flip})
 Detail.draw(g,projection,ox,oy,scale,w,h,held)
 if(held)return
 if(!active.demo&&layer==='flags'){
 g.setLineDash([px*4,px*3]);line(g,f.poly.map(e=>target(...e)),'#83f6d5',1.35*px,true);g.setLineDash([])
 }
 if(layer==='predict'||layer==='change'){
 let [x,y]=target(f.x,f.y),N=V.N
 g.save();g.translate(x,y);g.rotate(f.angle+(flip<0?Math.PI:0))
 g.globalAlpha=layer==='change'?.68:.45
 let sx=f.L*scale/N,sy=f.V*scale/N
 for(let [i,a] of rawMaps[0].mask.entries()){
 if(rawMaps[0].cells[i].outside)continue
 let u=i%N,v=i/N|0
 if(!V.contains(lastPoly(),(u+.5-N/2)*2/N*(active.shape==='Round'?1:active.k),-(v+.5-N/2)*2/N))continue
 g.fillStyle=layer==='change'?['#acb4bf33','#4cecc0','#ff6973'][a]:'rgb('+O.palette[a]+')';g.fillRect((u-N/2)*sx,(v-N/2)*sy,sx+.5,sy+.5)
 }
 g.restore()
 }
 marks=[]
 let N=V.N,used=[]
 for(let [i,a] of areas.entries()){
 let color=a.tag===4?hue[4]:modelView?ink[a.tag]:hue[a.tag],cells=new Set(a.q)
 g.save();g.beginPath()
 for(let z of a.q){
 let u=z%N,v=z/N|0
 for(let [dx,dy,x,y,step] of [[0,0,1,0,-N],[0,1,1,1,N],[0,0,0,1,-1],[1,0,1,1,1]]){
 if(cells.has(z+step))continue
 g.moveTo(...point(2*(u+dx)/N-1,2*(v+dy)/N-1));g.lineTo(...point(2*(u+x)/N-1,2*(v+y)/N-1))
 }
 }
 g.strokeStyle='#10203099';g.lineWidth=(i===spot?4:2.5)*px;g.stroke()
 g.strokeStyle=color;g.lineWidth=(i===spot?2.4:1.4)*px;g.stroke();g.restore()
 let [x,y]=point(a.tag===4?flip*a.u:a.u,a.tag===4?flip*a.v:a.v),r=px*(i===spot?14:11),lx=x+(x>=w*.5?1:-1)*24*px,ly=clamp(y-26*px,r+6,h-r-5)
 for(let n=0;n<5&&used.some(([x,y])=>Math.hypot(lx-x,ly-y)<px*30);n++)ly=clamp(ly+31*px,r+4,h-r-5)
 lx=clamp(lx,r+4,w-r-4);used.push([lx,ly])
 line(g,[[x,y],[lx,ly]],'#082336',3*px);line(g,[[x,y],[lx,ly]],color,1.3*px)
 circle(g,x,y,2.5*px,color,'#102331',px);label(g,lx,ly,i+1,color,r)
 marks.push({x,y,lx,ly})
 }
}
let polyCache
function lastPoly(){
 let key=active.shape+active.k
 if(polyCache?.key!==key)polyCache={key,p:O.polygon(active.shape,active.shape==='Round'?1:active.k)}
 return polyCache.p
}
function spotList(){
 let model=projection.modelView,arr=areas,sel=arr[spot],list=$('spots')
 list.replaceChildren();AreaCheck.mount(sel,model)
 $('correspond').replaceChildren()
 let hint=$('inlineFocus')
 hint.hidden=!sel||model
 if(sel&&!model){
  let tips=['','Test for a window with a line under the stone.','Move the phone to check for obstruction.','Diffuse the light and retake.','Follow this point into the optical model.']
  if(active.field?.phenomenon)tips[1]=tips[4]='Compare this spot under different lighting.'
  let title=mk('b');title.textContent=(spot+1)+' · '+tags[sel.tag]+'  '
  const note=mk('div');note.append(title,document.createTextNode(tips[sel.tag]))
  const optics=!active.field?.phenomenon&&sel.tag!==3
  hint.replaceChildren(note,button(optics?'See light':'Review',()=>optics?go('ideal'):$('spots').scrollIntoView({block:'center'}),'link'))
 }
 
 if(layer==='change'){
 let m=rawMaps[0],p=plan?.selected
 txt('assessment','Model comparison only. Mint areas gain an upward exit and red areas lose one. The original photograph is a reference for position.')
 txt('issue','At the same normalized positions, '+pct(m.gain/m.valid)+' change to upward exits and '+pct(m.loss/m.valid)+' lose them. This is the level view only. The comparison does not locate real material to remove.')
 txt('action','Return to recuts');return
 }
 txt('assessment',model?(active.demo?'These marks show where light exits the example model.':'This layer projects an assumed facet layout onto the image. A mismatch is expected. No measured ray paths.'):(layer==='plain'?'Unmarked view. Tap any point to pin a question.':'Inspect the numbered areas. Color and shadow can reveal a test worth doing. They cannot grade the cut.'))
 arr.forEach((a,i)=>{
 let color=a.tag===4?hue[4]:model?ink[a.tag]:hue[a.tag],title=a.tag===4?tags[4]:model?['','Bottom leakage','Rim exit'][a.tag]:tags[a.tag]
 let b=button('',()=>{spot=i;drawActual();spotList()},'spot'+(i===spot?' on':''))
 b.innerHTML='<span class=num style="background:'+color+'">'+(i+1)+'</span><span>'+title+'<small>'+(a.tag===4?(active.field?.phenomenon?'Compare this spot in photos':'Tap Trace to test a model ray'):model?'Simulation only':a.total>1?'Similar pattern in '+a.repeat+' of '+a.total+' nearby frames':'Single image · unverified')+'</small></span><span>'+(a.share?pct(a.share,0):'')+'</span>'
 list.append(b)
 })
 let s=$('issue')
 if(!sel)s.textContent=layer==='plain'?'Switch to Highlights for automatic screening.':'No large patch met the screening threshold. Check another angle before drawing a conclusion.'
 else if(sel.tag===4){s.textContent=active.field?.phenomenon?'Pinned area. Compare detail across views. ':'Pinned area. Compare detail across views or test a ray here. ';s.append(button('Remove pin',()=>{active.pins.splice(active.pins.indexOf(active.pins.find(a=>a.u===sel.u&&a.v===sel.v)),1);inspect()},'link'))}
 else if(active.field?.phenomenon&&sel.tag!==3)s.textContent='Compare this patch across views. Color flashes and opacity can affect its appearance.'
 else if(model)s.textContent=sel.tag===1?'Light can pass through the bottom here in this model. A visible background through the real stone would support a window. Check the actual stone before considering a recut.':'This path exits the narrow rim. Compare the rim thickness and viewing angle in the lab.'
 else s.textContent=sel.tag===1?'Paler than the surrounding stone. Test for a window by moving a thin line underneath. A reflection or color zoning can look similar.':sel.tag===2?'This area is darker than its neighbors. Move the phone and tilt the stone a few degrees. If it lights up, the cause may be reflection or obstruction.':'Bright reflection obscures detail. Remove the lid, diffuse the light and scan again. Skip any cut judgment in this patch.'
 if(sel&&!model&&!active.field?.phenomenon&&layer==='flags'&&sel.tag!==3&&sel.tag!==4&&capture()){
  let f=capture(),off=Math.abs(active.k/(f.L/f.V)-1)
  if(off>.12||active.ring||f.V<25||f.fill<.58)txt('correspond','Image-to-model match uncertain. Verify the outline and camera angle.')
  else{
   let m=O.mesh(params()),count=0,lost=0,sign=active.flip?-1:1
   for(let i of sel.q){
    let p=rawMaps[0].cells[i],r=O.probe(m,O.camera(),sign*p.u*m.k,-sign*p.v)
    if(r){count++;if(r.how===1)lost++}
   }
   let t=mk('details');t.innerHTML='<summary>Does the model leak here?</summary><p>'+ (count>=8?'At the same relative location, '+pct(lost/count,0)+' of sampled paths in this model exit the bottom. ':'Too few matching points. ')+(active.checked?.ok?'Depth estimated. ':'Depth assumed. ')+'Facet layout assumed. Agreement is a clue for what to test, never confirmation.</p>'
   $('correspond').append(t)
  }
 }
 txt('action',active.field?.phenomenon?'Compare photos':sel?'Trace this area':'Open optical model')
}
$('actual').onclick=e=>{
 if(!projection)return
 if(layer==='change')return toast('Green shows modeled gain and red shows loss. Choose Highlights to pin a spot.')
 let [x,y]=pos(e,$('actual')),px=$('actual').width/$('actual').clientWidth
 let i=marks.findIndex(m=>Math.min(Math.hypot(m.x-x,m.y-y),Math.hypot(m.lx-x,m.ly-y))<px*17)
 let {scale,ox,oy,f,flip}=projection
 let [u,v]=V.normalized(f,(x-ox)/scale,(y-oy)/scale)
 if(i<0){let z=Math.floor((u*flip+1)*V.N/2)+V.N*Math.floor((v*flip+1)*V.N/2);i=areas.findIndex(a=>a.q.includes(z))}
 if(i>=0&&!manualPin){spot=i;drawActual();spotList();return}
 if(!V.contains(f.poly,(x-ox)/scale,(y-oy)/scale))return toast('Tap inside the outline to place a pin.')
 Study.pin(active,u,v);if(layer==='plain')layer='flags';spot=10;inspect()
}
$('layers').onclick=e=>{let v=e.target.dataset.layer;if(v){layer=v;spot=0;ButtonGuide.sync('inspect');inspect()}}
$('hold').onpointerdown=e=>{e.preventDefault();e.target.setPointerCapture(e.pointerId);held=true;drawActual()}
$('hold').onlostpointercapture=()=>{held=false;drawActual()}
$('hold').onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();held=true;drawActual()}}
$('hold').onblur=$('hold').onpointerup=$('hold').onpointercancel=$('hold').onkeyup=()=>{if(held){held=false;drawActual()}}
$('align').onclick=()=>{active.flip=!active.flip;resetSearch();layer='predict';inspect()}
$('exportClean').onclick=async()=>{if(capture())png(block(await loading(capture().src)),'gem-crop')}
$('exportImage').onclick=()=>{
 let v=$('actual'),c=canvas(v.width,v.height+138),g=c.getContext('2d')
 g.fillStyle='#0b2334';g.fillRect(0,0,c.width,c.height);g.drawImage(v,0,0)
 g.fillStyle='white';g.font='bold 21px system-ui'
 g.fillText(active.title+' · '+(layer==='predict'?'Modeled exits':'Photo observations'),20,v.height+34,c.width-40)
 g.font='17px system-ui';g.fillText($('legend').innerText.replace(/\n/g,' · '),20,v.height+69,c.width-40)
 g.fillText('Screening only · No cut grade or confirmed leakage',20,v.height+105,c.width-40);png(c,'gem-inspection')
}
$('action').onclick=()=>{
 if(active.field?.phenomenon)return go('learn')
 if(layer==='change'){go('cut');return}
 if(!projection)return
 let a=areas[spot],factor=active.flip&&!active.demo&&(!projection?.modelView||a?.tag===4)?-1:1
 hitPoint=a?[a.u*factor,-a.v*factor]:[.25,.02];yaw=tilt=0;mode='map';rayStep=-1;go('model')
}
$('how').onclick=()=>show('Read the marks','<h3>Highlights</h3><p>The detector searches the interior for connected regions that look paler or darker than the stone’s median, plus intense glare. Numbers identify the largest patches. Percentages express their share of the sampled interior only. No comparison with an ideal grade is implied.</p><p>For a burst, nearby frames are aligned by the outline axes. A repeat means at least 40% of that patch had the same flag. Alignment is approximate and can drift, especially in rounds.</p><h3>Model</h3><p>A separate prediction uses the selected shape, material, facet template and depth. Coral shows rays escaping below. Flip the model for pointed ends. This projection assumes a level, face-up view. Its colored patches are not observations.</p><p>Tap a patch to learn what to change during the next capture. Tap an unmarked area to add a pin.</p>')
$('method').onclick=()=>show('Limits & privacy','<p>Media processing runs in your browser. No photos or clips are sent for analysis. The private site includes the cropped views of your seven stones. The practice tray uses six models and a recorded opal. Remove personal crops before sharing the site. Saving to the notebook stores crops, settings, evidence and notes locally. Exported study files can contain those images, close-ups and report details. Only open files you trust.</p><p>One photograph cannot reveal pavilion angles, carat weight, treatment or material. Scale requires an object at the same distance. Mounted and reflective stones can produce misleading boundaries. The simulator explores hypotheses, never cutting instructions.</p><p>The earlier profile tool and saved cases are still available in the classic lab.</p>')
// A single worker serializes heavy renders and the comparison pass.
let thread,serial=0,requests=new Map()
function runOptics(r,progress){
 return new Promise((resolve,reject)=>{
  function fallback(){
   try{
    if(r.op==='preview')resolve(Match.frame(O.mesh(r.s),O.camera(),r.w,r.h,r.bound))
    else if(r.op==='reference')resolve({reference:Match.choose(r.s,progress)})
    else if(r.op==='twins')resolve({frames:Match.pair(r)})
    else if(r.op==='search')resolve({list:O.search(r.s,progress,r.range,r.area)})
    else resolve(O.render(O.mesh(r.s),r.cam,r.w,r.h,r.bound,r.mode,r.light,r.samples,r.backing))
   }catch(e){reject(e)}
  }
  if(thread===false){fallback();return}
  if(!thread){
   try{
    thread=new Worker('worker.js?v=19')
    thread.onmessage=e=>{let q=requests.get(e.data.id);if(!q)return
     if(e.data.progress!=null){q.progress?.(e.data.progress);return}
     requests.delete(e.data.id);if(e.data.error)q.reject(Error(e.data.error));else q.resolve(e.data)}
    thread.onerror=()=>{thread.terminate();thread=false;for(let q of requests.values())q.fallback();requests.clear()}
   }catch{thread=false;fallback();return}
  }
  r.id=++serial;requests.set(r.id,{resolve,reject,fallback,progress});thread.postMessage(r)
 })
}
function sizeModel(m,cam,w,h){let e=O.extent(m,cam);return Math.max(2.5*e.w/w,2.95*e.h/h)}
function wire(m,cam,g,w,h,scale,translucent=false){
 let point=v=>{let [x,y]=O.project(v,cam);return [w/2+x/scale,h/2-y/scale]}
 for(let t of m.f){
  if(O.dot(cam.z,t.n)<.0001)continue
  let c=clamp(.44+.4*O.dot(cam.z,t.n)+.45*O.dot(cam.y,t.n)+.2*O.dot(cam.x,t.n),.14,1.1)
  line(g,[point(m.p[t.i]),point(m.p[t.j]),point(m.p[t.k])],null,0,true,'rgba('+m.s.rgb.map(v=>Math.min(255,Math.round(v*c+23*c))).join(',')+','+(translucent?.22:1)+')')
 }
 for(let e of m.edges){
  let show=O.dot(cam.z,e.a.n)>=0||e.b&&O.dot(cam.z,e.b.n)>=0
  if(!show&&!translucent)continue
  line(g,[point(m.p[e.i]),point(m.p[e.j])],show?'#d1f6ffb5':'#b8cbd82e',.95)
 }
}
function drawHit(){
 let {w,h,g,bound,px}=labProjection
 let X=w/2+hitPoint[0]*lastMesh.k/bound,Y=h/2-hitPoint[1]/bound
 let r=O.probe(lastMesh,cam,hitPoint[0]*lastMesh.k,hitPoint[1],true)
 $('stepRay').disabled=!r
 if(!r){txt('stepRay','Pick a ray');txt('rayStory','The point is outside this silhouette. Tap inside the gem to trace a ray.');$('pathPlot').hidden=true;rayInfo=null;return}
 circle(g,X,Y,7*px,'#ffdd75','#172735',2*px)
 rayInfo=r;drawRay()
}
let hdPicture=null
$('hd').onclick=()=>{stopRock();if(mode==='wire')mode='gem';renderModel(false,true)}
$('hdSave').onclick=()=>{if(hdPicture)png(hdPicture,'gem-model-HD')}
function clearRay(message){
 rayInfo=null;rayStep=-1;$('stepRay').disabled=true;$('pathPlot').hidden=true
 txt('stepRay','Follow ray');txt('rayStory',message)
}
function renderModel(fast=false,hd=false){
 if(screen!=='model')return
 if(rock&&!fast)stopRock()
 clearRay(rock?'Stop rocking to trace one ray.':fast?'Release to trace a ray.':'Tracing this view…')
 let gen=++renderGen,c=$('render'),{w,h,g,px}=bounds(c,820)
 hdPicture=null;$('hdSave').hidden=true;$('hd').hidden=false;$('hd').disabled=hd
 txt('hd',hd?'Tracing HD…':'Render HD')
 if(hd){px*=1152/w;h=c.height=Math.round(h*1152/w);w=c.width=1152;g=c.getContext('2d')}
 cam=O.camera(yaw,tilt);let m=lastMesh=O.mesh(params()),bound=sizeModel(m,cam,w,h)
 labProjection={w,h,g,px,bound}
 txt('mstamp',m.planes.length+' planes · '+(active.simEdit?'What-if':active.demo?'Example':'Model'))
 txt('orient',fmt(yaw,0)+'° / '+fmt(tilt,0)+'°')
 activate('modes','mode',mode)
 wire(m,cam,g,w,h,bound,mode==='wire')
 if(fast)return
 if(mode==='wire'){txt('mapStats','Wire view · Tap a facet to inspect its slope.');drawHit();return}
 txt('mapStats','Tracing paths…')
 runOptics({op:'render',s:params(),cam,w,h,bound,mode,light,backing,samples:hd?4:2}).then(out=>{
 if(gen!==renderGen||screen!=='model')return
 g.putImageData(new ImageData(out.bytes,w,h),0,0)
 if(hd){
  hdPicture=canvas(w,h)
  let ctx=hdPicture.getContext('2d')
  ctx.fillStyle='#0c2333';ctx.fillRect(0,0,w,h);ctx.drawImage(c,0,0)
  ctx.font='bold 22px system-ui';ctx.fillStyle='#e5faf5'
  ctx.fillText(active.title+' · '+(mode==='map'?'Simulated exits':'Simulated model')+' · '+fmt(tilt,0)+'° tilt',24,h-23,w-48)
  $('hdSave').hidden=false;$('hd').hidden=true;$('hd').disabled=false;txt('mstamp','HD model · 4 rays / pixel')
 }
 drawHit()
 let total=out.counts.reduce((s,v)=>s+v,0),props=out.counts.map(x=>pct(x/total))
 $('mapStats').innerHTML=stats([['Top exits',props[0]],['Bottom',props[1]],['Rim',props[2]],['Unresolved',props[3]]])+
 (mode==='map'?'<div class=legend>'+mapKeys+'</div>':'')+'<p class=small>Modeled from this viewing angle. '+pct(out.near/total)+' of paths reach the top within 15° of vertical. A top exit can still face a dark object. These percentages do not grade your stone.</p>'
 }).catch(()=>{if(gen!==renderGen)return;$('hd').disabled=false;txt('hd','Render HD');txt('mapStats','Using the mesh preview. Try a different view.');drawHit()})
}
function drawRay(){
 let r=rayInfo;if(!r)return
 let c=$('pathPlot');c.hidden=false
 let {w,h,g,px}=bounds(c,780),m=lastMesh
 let pitch=Math.atan2(r.path[1].p[1],r.path[1].p[0])
 let axis=[Math.cos(pitch),Math.sin(pitch),0]
 let scale=Math.min(w/(2*m.k+1),h/(m.depth+m.top+1.35))
 function pt(p){return [w/2+O.dot(p,axis)*scale,h/2-(p[2]+(m.depth-m.top)/2)*scale]}
 for(let e of m.edges)line(g,[pt(m.p[e.i]),pt(m.p[e.j])],'#88c5dc44',px*.75)
 line(g,V.hull(m.p.map(pt)),'#a2e7e5',1.4*px,true,'#59ceb61a')
 let pts=r.path.map(t=>pt(t.p))
 pts[0]=pt(r.path[1].p.map((x,i)=>x+cam.z[i]*.48))
 let end=rayStep<0?pts.length-1:clamp(rayStep,1,pts.length-1)
 for(let j=1;j<=end;j++){
 let [x,y]=pts[j-1],[a,b]=pts[j]
 line(g,[[x,y],[a,b]],'#ffdc75',2.1*px)
 let angle=Math.atan2(b-y,a-x)
 if(Math.hypot(b-y,a-x)>18*px){g.save();g.translate((x+a)/2,(y+b)/2);g.rotate(angle);line(g,[[-4*px,-4*px],[4*px,0],[-4*px,4*px]],'#ffdc75',1.6*px);g.restore()}
 circle(g,a,b,3*px,'#ffe387','#102736',px)
 }
 let a=r.path[end],critical=Math.asin(1/m.ri)/D
 let desc=rayStep<0||!a.face?['Top exit. It can collect light if a source is in that direction.','Bottom leakage. The background can contribute light through this area.','Rim exit. The setting may change what appears here.','Path unresolved. Avoid drawing a conclusion.'][r.how]:
 end===1?'The ray enters through the '+a.face.toLowerCase()+'. Its direction changes as it enters a denser material.':a.face+' hit at '+deg(a.inc)+' · '+(a.tir?'Above the critical angle. It reflects internally.':'At or below the critical angle. A transmitted ray escapes.')
 let slope=Math.acos(clamp(Math.abs(r.orig.n[2])))/D
 $('rayStory').innerHTML='<b>'+(rayStep<0?'':'Step '+end+' of '+(pts.length-1)+' · ')+desc+'</b><p>Entry on '+r.orig.type.toLowerCase()+' · facet slope '+deg(slope)+' · critical angle '+deg(critical)+' · '+r.i+' internal reflection'+(r.i===1?'':'s')+'</p>'
 txt('stepRay',end===pts.length-1&&rayStep>=0?'Show full path':rayStep<0?'Follow ray':'Next step')
}
$('stepRay').onclick=()=>{if(!rayInfo)return;rayStep=rayStep<0?1:rayStep>=rayInfo.path.length-1?-1:rayStep+1;drawRay()}
let rockId=0
function stopRock(){rockId++;cancelAnimationFrame(rock);rock=0;txt('spin','Rock stone')}
function pose(y,t){stopRock();yaw=y;tilt=t;hitPoint=[.22,.03];rayStep=-1;renderModel()}
$('poses').onclick=e=>{let k=e.target.dataset.pose;if(k)pose(0,({face:0,side:90,base:180})[k])}
$('spin').onclick=()=>{
 if(rock){stopRock();renderModel();return}
 let id=++rockId,start=performance.now();txt('spin','Stop rocking');clearRay('Stop rocking to trace one ray.')
 if(mode==='wire'){
  function tick(t){tilt=Math.sin((t-start)/740)*13;renderModel(true);rock=requestAnimationFrame(tick)}
  rock=requestAnimationFrame(tick);return
 }
 // Render each angle once. Replay finished frames at a steady rate on mobile.
 ++renderGen
 let c=$('render'),{w,h,g}=bounds(c,396),m=lastMesh=O.mesh(params()),cache=[],j=12,sign=1,last=-1
 let span=Math.max(...[-13,0,13].map(a=>sizeModel(m,O.camera(yaw,a),w,h)))
 hdPicture=null;$('hdSave').hidden=true;$('hd').hidden=false;$('hd').disabled=false;txt('hd','Render HD')
 txt('mstamp','Rocking · simulation');txt('mapStats','Tracing the tilt sequence…')
 async function step(t){
  if(id!==rockId||screen!=='model')return
  if(t-last<72){rock=requestAnimationFrame(step);return}
  let angle=(j-12)*13/12,view=O.camera(yaw,angle)
  try{
   if(!cache[j]){
    let r=await runOptics({op:'render',s:params(),cam:view,w,h,bound:span,mode,light,backing,samples:1})
    if(id!==rockId||screen!=='model')return
    cache[j]=new ImageData(r.bytes,w,h)
   }
   tilt=angle;cam=view;labProjection={w,h,g,bound:span,px:1}
   g.putImageData(cache[j],0,0);last=performance.now()
   txt('orient',fmt(yaw,0)+'° / '+fmt(angle,1)+'°')
   txt('mapStats',cache.filter(Boolean).length+' of 25 optical views ready. Stop to inspect one ray.')
   if(j===24||j===0)sign=-sign
   j+=sign;rock=requestAnimationFrame(step)
  }catch{stopRock();renderModel()}
 }
 rock=requestAnimationFrame(step)
}
$('surfaces').onclick=e=>{
 if(e.target.dataset.back==null)return
 backing=+e.target.dataset.back;activate('surfaces','back',backing)
 stopRock();mode='gem';renderModel()
}
$('modes').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;stopRock();renderModel()}}
$('light').onchange=()=>{light=+$('light').value;mode='gem';stopRock();renderModel()}
let drag=null
$('render').onpointerdown=e=>{stopRock();drag=[e.clientX,e.clientY,yaw,tilt];e.target.setPointerCapture(e.pointerId)}
$('render').onpointermove=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>4){
 yaw=(drag[2]+(e.clientX-drag[0])*.57)%360;tilt=(drag[3]+(e.clientY-drag[1])*.57)%360;renderModel(true)}}
$('render').onpointerup=e=>{
 if(!drag)return
 if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<=4&&labProjection){
 let [x,y]=pos(e,e.target),{w,h,bound}=labProjection
 hitPoint=[(x-w/2)*bound/lastMesh.k,(h/2-y)*bound]
 }else hitPoint=[.17,.01]
 rayStep=-1;drag=null;renderModel()
}
$('render').onpointercancel=()=>{drag=null;renderModel()}
$('obj').onclick=()=>{
 let m=O.mesh(params()),scale=(modelWidth()||1)/2
 let text=['# Gem Recut · illustrative mesh · '+(modelWidth()?'mm':'unit width'),...m.p.map(p=>'v '+p.map(x=>fmt(x*scale,7)).join(' ')),...m.f.map(f=>'f '+[f.i+1,f.j+1,f.k+1].join(' '))].join('\n')
 saveAs(new Blob([text],{type:'text/plain'}),'gem-model.obj')
}
$('onPhoto').onclick=()=>{layer='predict';spot=0;go('inspect')}
const sliders=[['k','Length / width',1,3.5,.01],['depth','Pavilion depth',.18,.80,.005],['crown','Crown height',.05,.28,.005],['table','Table span',.28,.85,.01],['g','Girdle thickness',.01,.11,.005],['ri','Index of refraction',1.4,2.65,.001]]
function slideText(key,x){return key==='ri'?fmt(x,3):key==='k'?fmt(x):pct(x,1)}
function controls(){
 $('onPhoto').hidden=active.demo||!!active.field?.phenomenon
 let a=active
 header();light=+$('light').value
 $('assumptions').textContent=(a.field?.phenomenon?'Transparent model for practice only. Play-of-color and opacity are outside this simulation. ':'')+(a.sweepUse?'Model seeded by a calibrated scan. Reset restores your original settings. ':a.simEdit?'What-if model. Reset to return to the scan. ':a.checked?.ok?'Depth estimated from two views. ':'Pavilion depth is assumed. ')+(a.mat==='Unknown'?'Generic index 1.600. ':'')+'Other tiers are illustrative. Heights are fractions of width. Table follows the outline.'
 $('controls').innerHTML='<div class=fields><label>Shape<select id=designShape>'+opts(Object.keys(O.designs),a.shape)+'</select></label><label>Facets<select id=designStyle>'+opts(layouts,a.style)+'</select></label></div><label>Assume material<select id=designMat>'+opts(Object.keys(materials).filter(m=>!['Lab opal','Opal'].includes(m)),a.mat)+'</select></label>'+sliders.map(([id,name,min,max,step])=>'<label>'+name+'<output id=o'+id+'>'+slideText(id,a[id])+'</output><input type=range id=r'+id+' min='+min+' max='+max+' step='+step+' value='+a[id]+(id==='k'&&a.shape==='Round'?' disabled':'')+'></label>').join('')+'<p class=small>Equivalent slope '+deg(Math.atan(2*a.depth)/D)+'. Individual slopes vary by facet.</p>'
 $('designShape').onchange=e=>edit({shape:e.target.value,k:O.designs[e.target.value]})
 $('designStyle').onchange=e=>edit({style:e.target.value})
 $('designMat').onchange=e=>edit({mat:e.target.value,ri:materials[e.target.value]})
 for(let [id] of sliders){
 $('r'+id).oninput=e=>txt('o'+id,slideText(id,+e.target.value))
 $('r'+id).onchange=e=>edit({[id]:+e.target.value,...(id==='ri'?{mat:'Custom'}:{})})
 }
}
function snapshot(a){return {...params(a),mat:a.mat}}
function edit(p){
 if(!active.simEdit)active.original=snapshot(active)
 if(['k','depth','crown','g','table','style','shape'].some(k=>k in p))delete active.sweepUse
 Object.assign(active,p);active.field={...active.field,phenomenon:['Opal','Lab opal'].includes(active.mat)||!!active.field?.otherOptics};active.simEdit=true;resetSearch();stopRock();header();controls();renderModel()
}
function revert(a){if(a.original)Object.assign(a,a.original);a.field={...a.field,phenomenon:['Opal','Lab opal'].includes(a.mat)||!!a.field?.otherOptics};delete a.original;delete a.simEdit;delete a.sweepUse}
$('reset').onclick=()=>{revert(active);resetSearch();header();controls();pose(0,0);txt('lesson','Starting model restored.')}
$('lessons').append(...['Try a shallow pavilion','Compare a step cut','Change the material'].map((s,i)=>button(s,()=>{
 if(i===0)edit({depth:.29});if(i===1)edit({style:'Steps'});if(i===2)edit(active.mat==='Sapphire'?{ri:1.577,mat:'Aquamarine'}:{ri:1.765,mat:'Sapphire'})
 txt('lesson',['Check for coral in the center. Raise depth slowly and watch which patches move.','Look for parallel bands of brightness and leakage. Switch to Split and compare the long ends.','A higher index lowers the critical angle. Follow one ray before and after switching.'][i]);mode='map';pose(0,0)
},'bigchoice')))
let resizeTimer
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(screen==='model'&&!rock)renderModel();if(screen==='facets')FacetApp.draw();if(screen==='sweep')Sweep.draw();if(screen==='motion')Motion.draw();if(screen==='inspect')drawActual();if(screen==='cut'&&plan?.list)showPlan()},180)})
$('topImport').onclick=()=>$('importFile').click()
$('pinMode').onclick=()=>{manualPin=!manualPin;txt('pinMode',manualPin?'Tap the stone…':'Pin an area')}
$('jumpFrame').onchange=e=>{
 let k=e.target.value
 if(!k)return
 let f=active.frames.filter(t=>Number.isFinite(t.time)).sort((a,b)=>(b[k]||0)-(a[k]||0))[0]
 if(f){$('filmstrip').children[active.frames.indexOf(f)].click();toast('Selected '+fmt(f.time)+' s · '+guidance(f))}
}
