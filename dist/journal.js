'use strict'
// Version 2 adds a date index to the original store. Reading the last
// saved entry does not load every stored image into memory at startup.
let dbReady,saving=false,bookGen=0,recentGen=0
const phoneHome=window.matchMedia?.('(max-width: 900px)')
function placeResume(){
 const phone=$('continuePhone'),card=$('resumeCard')
 if(phoneHome?.matches){
  if(card.parentNode!==phone)phone.append(card)
  phone.hidden=card.hidden||card.dataset.note===String(active.id)
 }else{
  phone.hidden=true
  const stack=$('firstLook').parentNode
  if(card.parentNode!==stack)stack.prepend(card)
 }
}
phoneHome?.addEventListener?.('change',placeResume)
function dataStore(){
 if(!dbReady)dbReady=new Promise((ok,no)=>{
  let r=indexedDB.open('gem-recut-log',2),blocked=false
  r.onupgradeneeded=()=>{
   let db=r.result
   const store=db.objectStoreNames.contains('stones')?r.transaction.objectStore('stones'):db.createObjectStore('stones',{keyPath:'id'})
   if(!store.indexNames.contains('tray'))store.createIndex('tray','batch.key')
   if(!store.indexNames.contains('date'))store.createIndex('date','when')
  }
  r.onsuccess=()=>{
   const db=r.result
   if(blocked){db.close();return}
   db.onversionchange=()=>{db.close();dbReady=null}
   ok(db)
  }
  r.onblocked=()=>{blocked=true;no(Error('Close other Gem Recut tabs and reopen Notebook.'))}
  r.onerror=()=>no(r.error)
 }).catch(e=>{dbReady=null;throw e})
 return dbReady
}
async function operation(op,arg){
 let db=await dataStore()
 return new Promise((resolve,reject)=>{
  const t=db.transaction('stones',op==='delete'?'readwrite':'readonly'),store=t.objectStore('stones')
  let r=op==='latest'?store.index('date').openCursor(null,'prev'):op==='tray'?store.index('tray').getAll(arg):store[op](arg)
  t.oncomplete=()=>resolve(op==='latest'?r.result?.value:r.result)
  t.onabort=t.onerror=()=>reject(t.error)
 })
}
function withoutSource(a){
 const copy={...a,prices:Estimate.normalize(a.prices),look:Ideal.bookmark(a)}
 delete copy.source;delete copy.batch
 return JSON.parse(JSON.stringify(copy))
}
function notice(e){
 return e?.message?.startsWith('Close other')||e?.message?.startsWith('Saved copy')?e.message:'Storage unavailable. Export a scanbook from Notebook instead.'
}
async function persist(items){
 if(saving)return toast('Already saving. Wait for confirmation, then try again.')
 const chosen=active,now=Date.now()
 saving=true
 $('saveNotes').disabled=$('keepTray').disabled=true
 try{
  const batch=items.length>1?'tray-'+now+'-'+Math.random().toString(36).slice(2):null
  const rows=items.map((a,i)=>({
   ...withoutSource(a),id:a.id||'case-'+now+'-'+i+'-'+Math.random().toString(36).slice(2),
   when:a===chosen?now:now-1,batch:batch?{key:batch,index:i}:a.batch
  }))
  const db=await dataStore()
  await new Promise((ok,no)=>{
   const tx=db.transaction('stones','readwrite'),store=tx.objectStore('stones')
   let conflict=false
   tx.oncomplete=ok
   tx.onabort=()=>no(conflict?Error('Saved copy changed in another tab. Export your edits before reopening it.'):tx.error)
   for(let [i,row] of rows.entries()){
    const r=store.get(row.id)
    r.onsuccess=()=>{
     if(conflict)return
     if((items[i].id&&!r.result)||r.result&&r.result.when!==items[i].when){
      conflict=true;tx.abort();return
     }
     store.put(row)
    }
   }
  })
  for(let [i,a] of items.entries()){
   const {id,when,batch}=rows[i]
   Object.assign(a,{id,when,batch})
  }
  toast(items.length>1?items.length+' stones saved together on this device.':'Stone saved on this device.')
  recent()
  if(screen==='book'&&chosen===active)bookPage()
 }catch(e){toast(notice(e))}
 finally{saving=false;$('saveNotes').disabled=$('keepTray').disabled=false}
}
async function reopen(id,resume=false){
 const prev=active
 try{
  let entry=await operation('get',id)
  if(!entry){toast('This copy is no longer available.');recent();return}
  let group=entry.batch?.key
  let list=group?(await operation('tray',group)).sort((a,b)=>a.batch.index-b.batch.index):[entry]
  if(prev!==active)return
  let target=list.find(a=>a.id===id)
  if(!target)return toast('This tray has changed. Reopen it from Notebook.')
  const where=resume&&target.look&&!target.field?.phenomenon?'ideal':'inspect'
  load(target,list,where)
 }catch(e){toast(notice(e))}
}
async function recent(){
 const gen=++recentGen,card=$('resumeCard')
 try{
  const t=await operation('latest')
  if(gen!==recentGen)return
  card.hidden=!t;card.dataset.note=t?.id??'';placeResume()
  if(!t)return
  const id=t.id,f=t.frames[t.pick]
  $('resumeImg').replaceChildren()
  if(f){const im=mk('img');im.alt='';im.src=f.src;$('resumeImg').append(im)}
  else txt('resumeImg','◇')
  txt('resumeTitle',t.title)
  txt('resumeMeta',(t.look?'Ideal cut':t.demo?'Practice':'Image')+' · '+new Date(t.when).toLocaleDateString())
  card.onclick=()=>reopen(id,true)
 }catch{if(gen===recentGen){card.hidden=true;placeResume()}}
}
function saveStone(){return persist([active])}
$('saveNotes').onclick=saveStone
$('keepTray').onclick=()=>persist(tray.slice())
for(let id of ['fieldSeen','fieldStays','notes'])$(id).oninput=()=>{
 active.notes=$('notes').value
 active.field={...active.field,seen:$('fieldSeen').value,stays:$('fieldStays').value}
 txt('saveState','Unsaved notes · Save stone to keep them on this device.')
}
$('saveCollection').onclick=()=>{
 let blob=new Blob([JSON.stringify({gemrecut:1,fieldbook:1,stones:tray.map(withoutSource)})],{type:'application/json'})
 if(tray.length>24||blob.size>32000000)return toast('This tray exceeds 24 stones or 32 MB. Export individual studies.')
 saveAs(blob,'Gem-collection.json')
}
async function bookPage(){
 $('notes').value=active.notes||'';$('fieldStays').value=active.field?.stays||'Untested';$('fieldSeen').value=active.field?.seen||''
 txt('saveState',active.id?'Last saved · '+new Date(active.when).toLocaleString()+'. Save again after edits.':'This stone is in the current session.')
 txt('noteLine',active.observations?.text?'Line test · '+active.observations.text:'')
 let result=Evidence.result(Evidence.read(active));txt('bookCheck',result.status+' · '+result.treat)
 $('saveCollection').hidden=tray.length<2;txt('saveCollection','Export tray ('+tray.length+')')
 txt('storeMsg','')
 const gen=++bookGen
 $('keepTray').hidden=tray.length<2||tray.some(a=>a.demo)
 txt('keepTray','Save tray ('+tray.length+')')
 $('filterRow').hidden=true
 const row=$('entries');row.replaceChildren()
 try{
  let list=await operation('getAll')
  if(gen!==bookGen||screen!=='book')return
  list.sort((a,b)=>b.when-a.when)
  if(!list.length){txt('entries','Your saved stones will appear here.');return}
  const out=document.createDocumentFragment()
  for(const a of list){
   const id=a.id,name=a.title
   let div=mk('div','bar saved'),b=button('',()=>reopen(id),'savedItem')
   div.dataset.match=[name,a.mat,a.shape].join(' ').toLowerCase()
   const f=a.frames[a.pick]
   if(f){const im=mk('img');im.loading='lazy';im.alt='';im.src=f.src;b.append(im)}
   const label=mk('span'),title=mk('b'),info=mk('small')
   title.textContent=name;info.textContent=a.shape+' · '+new Date(a.when).toLocaleDateString()+(a.batch?' · Saved tray':'')
   label.append(title,info);b.append(label)
   const del=button('Delete',async()=>{
    if(!confirm('Delete this saved copy of '+name+'?'))return
    try{
     await operation('delete',id)
     for(const item of tray)if(item.id===id){delete item.id;delete item.when;delete item.batch}
     recent();if(screen==='book')bookPage()
    }catch(e){toast(notice(e))}
   },'link')
   del.setAttribute('aria-label','Delete saved copy of '+name)
   div.append(b,del);out.append(div)
  }
  row.replaceChildren(out);$('filterRow').hidden=list.length<5
  if(list.length<5)$('findSaved').value=''
  filterSaved()
 }catch(e){txt('entries',notice(e))}
}
function filterSaved(){
 const q=$('findSaved').value.trim().toLowerCase()
 let count=0
 for(const div of $$('#entries .saved')){
  div.hidden=!div.dataset.match.includes(q)
  if(!div.hidden)count++
 }
 txt('storeMsg',count||!q?'':'No saved stone matches. Try another name or shape.')
}
$('findSaved').oninput=filterSaved
$('backup').onclick=()=>{
 const out=new Blob([JSON.stringify({gemrecut:1,stones:[withoutSource(active)]})],{type:'application/json'})
 if(out.size>32000000)return toast('Over the 32 MB import limit. Save this stone in Notebook on this device.')
 saveAs(out,'gem-recut.json')
}
$('restore').onclick=()=>$('importFile').click()
function validImage(src){return typeof src==='string'&&src.length<4000000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(src)}
function parseFile(str){
 if(str.startsWith('%PDF-')){
 let start=str.indexOf('%GEMRECUT-START'),end=str.indexOf('%GEMRECUT-END')
 if(start<0||end<=start)throw Error('Choose the companion scanbook PDF, not a printed copy.')
 let b64=str.slice(start+15,end).replace(/[%\s]/g,'')
 str=new TextDecoder().decode(Uint8Array.from(atob(b64),c=>c.charCodeAt(0)))
 }
 let o=JSON.parse(str)
 if(o.gemrecut!==1||!Array.isArray(o.stones)||o.stones.length<1||o.stones.length>24)throw Error('This is not a Gem Recut scanbook.')
 const check=v=>{if(!v)throw Error('Unsupported stone data. Use the original export.')},num=(x,l,r)=>Number.isFinite(x)&&x>=l&&x<=r,pt=p=>Array.isArray(p)&&p.length===2&&p.every(q=>num(q,-2000,2000))
 function base(s){
 check(Object.hasOwn(O.designs,s.shape)&&layouts.includes(s.style)&&num(s.k,1,3.5)&&num(s.ri,1.4,2.65)&&num(s.depth,.1,1)&&num(s.g,.005,.2)&&num(s.crown,.02,.45)&&num(s.table,.15,.92)&&Object.hasOwn(materials,s.mat))
 check(Array.isArray(s.rgb)&&s.rgb.length===3&&s.rgb.every(q=>num(q,0,255)))
 }
 for(let a of o.stones){
 base(a);if(a.original){base(a.original);a.original=snapshot(a.original)}
 check(typeof a.title==='string'&&a.title.length<=100&&Array.isArray(a.frames)&&a.frames.length<=12)
 if(!a.demo)check(Number.isInteger(a.pick)&&a.frames[a.pick])
 for(let f of a.frames){
 if(f.marks)f.marks=Study.points(f.marks)
 if(f.stack)check(validImage(f.stack)&&num(f.used,1,4)&&num(f.coverage,0,1))
 check(validImage(f.src)&&pt([f.x,f.y])&&num(f.V,2,2000)&&num(f.L,2,2000)&&num(f.angle,-7,7)&&Array.isArray(f.poly)&&f.poly.length>=3&&f.poly.length<1000&&f.poly.every(pt))
 check(num(f.focus,0,1.0001)&&num(f.glare,0,1)&&num(f.fill,0,1.3)&&Array.isArray(f.rgb)&&f.rgb.length===3&&f.rgb.every(q=>num(q,0,255)))
 }
 a.pins=Study.points(a.pins)
 const basis=!a.demo&&a.simEdit&&a.original&&!a.sweepUse?a.original:a
 if(!Ideal.validLook(a.look,a,Study.signature(params(basis))))delete a.look
 delete a.batch
 a.notes=String(a.notes||'').slice(0,20000);a.observations=a.observations||{};a.views=a.views||{};a.prices=a.prices||{}
 if(a.proof){if(a.proof.macro)check(validImage(a.proof.macro));a.proof=Evidence.read(a)}
 if(!a.field||typeof a.field!=='object'||Array.isArray(a.field))a.field={}
 a.field.phenomenon=['Opal','Lab opal'].includes(a.mat)||a.field.otherOptics===true
 if(typeof a.prices!=='object'||Array.isArray(a.prices))a.prices={}
 a.prices=Estimate.normalize(a.prices)
 for(let i of [1,2])if(a.views[i])check(num(a.views[i].r,.06,.95)&&validImage(a.views[i].thumb))
 if(a.width)check(num(a.width,.01,500))
 if(a.observed)check(num(a.observed,1,3.5))
 if(a.sweep||a.sweepUse)Sweep.validate(a)
 if(a.facetSession)FacetApp.validate(a.facetSession)
 delete a.id;delete a.when;delete a.source
 }
 if(o.replay){
  let r=o.replay,a=o.stones[0]
  check(r.version===1&&o.stones.length===1&&!a.demo&&a.frames.length>=3&&a.frames.every(t=>Number.isFinite(t.time)))
  check(Array.isArray(r.area)&&r.area.length>0&&r.area.length<=V.N**2&&r.area.every(j=>Number.isInteger(j)&&j>=0&&j<V.N**2))
  check([1,2].includes(r.kind)&&Number.isInteger(r.index)&&r.index>=0&&r.index<a.frames.length&&['mark','repeat','photo'].includes(r.layer))
  check(Array.isArray(r.flipped)&&r.flipped.length===a.frames.length&&r.flipped.every(v=>typeof v==='boolean'))
 }
 return o
}
async function openStudy(f,optional=false){
 let bytes=new Uint8Array(await f.arrayBuffer())
 let source=Portable.png(bytes)?Portable.extract(bytes):optional?null:new TextDecoder().decode(bytes)
 if(source===null){
  if(optional)return false
  throw Error('This image has no replay data. Choose the original replay PNG from Files.')
 }
 let o=parseFile(source)
 closeBox();release();load(o.stones[0],o.stones)
 if(o.replay)await Motion.open(o.replay)
 else if(o.fieldbook===1){Field.restore();toast(o.stones.length+' stones restored. Select a stone from the tray or use Compare.')}
 else toast(o.stones.length+' stone'+(o.stones.length>1?'s':'')+' opened. Save any you want to keep.')
 return true
}
$('importFile').onchange=async()=>{
 let f=$('importFile').files[0];$('importFile').value='';if(!f)return
 try{
 if(f.size>32000000)throw Error('Scanbook exceeds the 32 MB file limit.')
 await openStudy(f)
 }catch(e){show('Could not open scanbook','<p>'+esc(e.message)+'</p><p>Use the original Gem Recut replay PNG, PDF or exported JSON. For a photo use Add stone.</p>')}
}
$('print').onclick=async()=>{
 let paper=$('paper'),a=active
 paper.innerHTML='<h1>'+esc(a.title)+'</h1><p>'+esc(stoneStatus())+' · '+esc(a.shape)+' · '+fmt(a.k)+' L/W · '+esc(a.mat)+' assumed</p><div id=printimages></div><p>Pavilion depth '+pct(a.depth)+' of width · '+esc(a.style)+' template · index '+fmt(a.ri,3)+'</p><p>'+esc(a.observations?.text||'')+'</p><p>'+esc(a.notes)+'</p><p>Illustrative optical model. No verification of cut quality, identity or yield.</p>'
 let images=[]
 for(let src of [capture()?.src,...Object.values(a.views).map(t=>t.thumb)].filter(Boolean)){
 let img=mk('img');img.src=src;$('printimages').append(img);if(img.decode)images.push(img.decode().catch(()=>{}))
 }
 let c=canvas(420,340)
 let m=O.mesh(params()),cam=O.camera(),r=O.render(m,cam,c.width,c.height,sizeModel(m,cam,c.width,c.height),'map',27)
 c.getContext('2d').putImageData(new ImageData(r.bytes,c.width,c.height),0,0)
 let img=mk('img');img.src=c.toDataURL();$('printimages').append(img);if(img.decode)images.push(img.decode().catch(()=>{}))
 await Promise.all(images);window.print()
}
Desk.start()
recent()
