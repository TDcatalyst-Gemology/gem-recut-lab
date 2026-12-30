'use strict'
const AreaCheck=(()=>{
 function zoom(pic,t,u,v,sign){
  let c=canvas(330,270),g=c.getContext('2d'),[x,y]=V.local(t,u,v),z=242/t.V
  g.fillStyle='#102839';g.fillRect(0,0,c.width,c.height)
  g.save();g.translate(165,135);g.rotate(-t.angle+(sign<0?Math.PI:0))
  g.drawImage(Detail.enhance(pic),-x*z,-y*z,pic.width*z,pic.height*z);g.restore()
  for(let [color,w] of [['#0b2334',5],['#ffd37d',3]])circle(g,165,135,46,null,color,w)
  return c
 }
 function pickFrame(row){
  useFrame(row.i)
  Study.pin(active,row.u,row.v)
  layer='flags';spot=10
  closeBox();inspect();$('stage').scrollIntoView({block:'center'})
  toast('Marked the corresponding area. Check alignment by eye.')
 }
 async function compare(sel){
  let f=capture(),item=active
  show('Detail around this mark','<p id=localMsg role=status>Checking the recorded crops…</p><div class="compare localFrames" id=localFrames></div><p class=small>Yellow circles mark the same relative position using the outline and long axis. Reflections can move. A spinning or nearly round stone can put a different facet in the circle. Check the matches by eye.</p>')
  let box=$('localFrames'),rows=[]
  let choices=active.frames.map((t,i)=>({t,i})).filter(o=>Number.isFinite(o.t.time))
  try{
   for(let {t,i} of choices){
    let diff=t.angle-f.angle
    if(Math.abs(Math.sin(diff))>.42||Math.abs(Math.log((t.L/t.V)/(f.L/f.V)))>.14)continue
    let sign=Math.cos(diff)<0?-1:1
    let u=sel.u*sign,v=sel.v*sign,pic=await loading(t.src)
    if(!$('modal').open||!box.isConnected||item!==active)return
    let c=block(pic),q=V.quality(pixels(c),c.width,c.height,t,{u,v})
    if(q.observed<45)continue
    rows.push({t,i,u,v,q,pic,sign})
   }
   if(rows.length<2){
    txt('localMsg','Too few similar views with usable pixels here. Try an area closer to the center, or film a steadier close-up.');return
   }
   rows.sort((a,b)=>b.q.score-a.q.score)
   let best=rows[0],soft=best.q.focus<.36||best.q.glare>.08
   txt('localMsg',rows.length+' of '+choices.length+' views matched the outline and had enough pixels. '+(soft?'Even the leading crop is soft or has glare. Retake this area.':'The first crop scores highest on local detail, size and exposure.'))
   rows.forEach((row,j)=>{
    let {t,u,v,q,pic,sign}=row,cell=mk('div'),title=mk('b'),caption=mk('div','small')
    title.textContent=fmt(t.time)+' s'+(t===f?' · current':'')
    caption.textContent=Math.round(q.focus*100)+' focus · '+pct(q.glare,0)+' glare'
    cell.append(zoom(pic,t,u,v,sign),title,caption,button('Inspect here',()=>pickFrame(row),j?'':'primary'))
    box.append(cell)
   })
  }catch{if(box.isConnected)txt('localMsg','One of these views could not be read. Try the original video.')}
 }
 function samples(sel,model){
  let sign=active.flip&&!model?-1:1
  if(sel.tag===4){
   let pts=[],s=active.flip?-1:1
   for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)if(i*i+j*j<=9)pts.push([s*(sel.u+.025*i/active.k),-s*(sel.v+.025*j)])
   return pts
  }
  let step=Math.max(1,Math.ceil(sel.q.length/96))
  return sel.q.filter((_,i)=>i%step===0).map(i=>rawMaps[0].cells[i]).map(p=>[sign*p.u,-sign*p.v])
 }
 function scenario(s,coords){
  let m=O.mesh(s),camera=O.camera(),matched=0,lost=0,unknown=0
  for(let [u,v] of coords){
   let r=O.probe(m,camera,u*m.k,v)
   if(r){matched++;if(r.how===1)lost++;if(r.how===3)unknown++}
  }
  return {s,matched,lost,unknown,rate:matched<Math.max(7,.65*coords.length)||unknown>.1*matched?null:lost/matched}
 }
 function test(sel,model){
  const base=params(),pts=samples(sel,model)
  const spread=active.checked?.ok&&!active.simEdit? .025 : .075
  const three=(z,g,lo,hi)=>{let m=clamp(z,lo+g,hi-g);return [m-g,m,m+g]}
  let depths=three(base.depth,spread,.18,.80),tables=three(base.table,.1,.28,.85)
  let cases=[]
  for(let depth of depths)for(let style of layouts)for(let table of tables)cases.push(scenario({...base,style,depth,table},pts))
  let valid=cases.filter(o=>o.rate!=null),leaks=valid.filter(o=>o.rate>=.5).length
  let rates=valid.map(o=>o.rate)
  let answer=valid.length?'<p class=call><b>'+leaks+' of '+valid.length+' usable models</b> send at least half the sampled paths through the bottom here. Across the models the share ranges from '+pct(Math.min(...rates),0)+' to '+pct(Math.max(...rates),0)+'.</p>':'<p class="call warn">Too few paths matched this area. Choose a point closer to the center.</p>'
  let intro=active.demo?'Rendered example':model?'Model overlay':'Photo position'
  show('Does the prediction hold?',
   '<div class=tag>'+intro+' · area '+(spot+1)+'</div>'+answer+
   '<p>These 27 models vary the depth, layout and table span. Each cell shows the share of vertical paths leaving through the bottom at the selected position. Tap a cell to try that geometry.</p>'+
   '<div class=small>'+esc(base.shape)+' · index '+fmt(base.ri,3)+' · '+(active.mat==='Unknown'?'generic material':esc(active.mat)+' assumed')+'</div>'+
   '<div id=casesArea></div><div class="call" id=readingArea>Choose a cell for its geometry and ray count.</div>'+
   '<div class=actions><button class=primary id=loadArea disabled>Open in 3D lab</button><button id=closeArea>Back to inspection</button></div>'+
   '<p class=small>These cases carry equal weight by design. Their count cannot give a probability of a window. Dashes indicate insufficient overlap or unresolved paths. Shadows and color zoning can produce similar patterns in a photo. Measurements from Facets stay separate.</p>')
  let chosen
  for(let depth of depths){
   let box=mk('div','matrixArea'),title=mk('b');title.textContent='Depth '+pct(depth,1)+' of width'
   let t=mk('div','small');t.textContent='Table';box.append(t)
   for(let table of tables){let head=mk('b');head.textContent=pct(table,0);box.append(head)}
   for(let style of layouts){
    let a=mk('span');a.textContent=style;box.append(a)
    for(let row of cases.filter(o=>o.s.depth===depth&&o.s.style===style)){
     let b=button(row.rate==null?'—':pct(row.rate,0),()=>{
      for(let el of $$('#casesArea button'))el.setAttribute('aria-pressed',el===b?'true':'false')
      chosen=row
      txt('readingArea',style+' · '+pct(depth,1)+' depth · '+pct(row.s.table,0)+' table. '+row.lost+' of '+row.matched+' rays exit the bottom, '+row.unknown+' unresolved. Reset in 3D lab restores the starting model.')
      $('loadArea').disabled=false
      $('readingArea').scrollIntoView({block:'nearest'})
     })
     b.disabled=row.rate==null
     b.setAttribute('aria-label',style+', '+pct(depth,1)+' depth, '+pct(row.s.table,0)+' table, '+b.textContent+' bottom exits')
     if(!b.disabled)b.style.background=row.rate>=.5?'#ffd3c8':row.rate>.1?'#f4e9d1':'#d7eee8'
     box.append(b)
    }
   }
   $('casesArea').append(title,box)
  }
  $('closeArea').onclick=closeBox
  $('loadArea').onclick=()=>{
   if(!chosen)return
   let s=chosen.s
   closeBox();edit({style:s.style,depth:s.depth,table:s.table});$('action').click()
  }
 }
 function mount(sel,model){
  let row=$('areaTools');row.replaceChildren()
  if(!sel||layer==='change')return
  let f=capture()
  if(!model&&Number.isFinite(f?.time)&&active.frames.filter(t=>Number.isFinite(t.time)).length>1)row.append(button('Find detail here',()=>compare(sel),'primary'))
  if(sel.tag!==3&&!active.ring&&!active.field?.phenomenon&&(model||f&&f.V>=25&&f.fill>=.58&&Math.abs(active.k/(f.L/f.V)-1)<=.12))row.append(button('Test 27 models',()=>test(sel,model)))
 }
 return {mount,scenario}
})()
