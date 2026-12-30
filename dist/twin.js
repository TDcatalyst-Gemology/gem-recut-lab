'use strict'
// Shared coordinate system for a recorded outline and two optical models.
// Keep scale, view and lighting fixed across the pair. A ray starts at a
// point on the top surface, not a screen pixel that slides over the stone.
const Twin=(()=>{
 const O=typeof Optics==='undefined'?require('./optics'):Optics
 const V=typeof Vision==='undefined'?require('./vision'):Vision
 const T=typeof Tracker==='undefined'?require('./tracking'):Tracker
 const names=['Top','Bottom','Rim','Unresolved'],inks=['#83efcf','#ffad95','#c2c1ff','#cfdae4']
 function mid(m){
  const xs=m.poly.map(p=>p[0])
  return (Math.min(...xs)+Math.max(...xs))/2
 }
 function scene(m,w,h,angle){
  const limit=Math.max(...m.poly.map(p=>Math.abs(p[0])))
  return {w,h,cam:O.camera(0,angle),angle,bound:Math.max(2.37*limit/w,2.65/h)}
 }
 // Show the full outline of both models on a shared nominal width scale.
 function pairedScene(meshes,w,h,angle){
  const a=scene(meshes[0],w,h,angle)
  a.bound=Math.max(a.bound,scene(meshes[1],w,h,angle).bound)
  return a
 }
 function firstFacet(m,h){
  const face=h?.r.path[2]
  if(!face||typeof face.tir!=='boolean')return null
  return {name:face.face,inc:face.inc,critical:Math.asin(1/m.ri)/O.D,reflect:face.tir}
 }
 function surface(m,p){
  let r=O.probe(m,O.camera(),mid(m)+m.k*p[0],p[1],true)
  return r?.path[1]?.p
 }
 function photoX(m,{w,bound},p,f){
  return .5+(mid(m)+p[0]*f.L/f.V)/(w*bound)
 }
 function pick(m,{cam,bound,w,h},x,y,photo=null){
  let a=(x-.5)*w*bound,b=(.5-y)*h*bound
  const point=photo?[a,b]:O.probe(m,cam,a,b,true)?.path[1]?.p
  if(!point)return null
  let p=[(point[0]-mid(m))/(photo?photo.L/photo.V:m.k),point[1]]
  return surface(m,p)?p:null
 }
 function hit(m,{cam,w,h,bound},p){
  const pt=surface(m,p)
  if(!pt)return null
  const [x,y]=O.project(pt,cam),r=O.probe(m,cam,x,y,true)
  if(!r)return null
  return {x:.5+x/(bound*w),y:.5-y/(bound*h),px:.5+pt[0]/(bound*w),py:.5-pt[1]/(bound*h),r}
 }
 // One fixed point, exactly the same samples as the tilt slider. Keep
 // unresolved paths distinct so they never count as usable top exits.
 function sweep(meshes,p){
  const rows=meshes.map(m=>Array.from({length:25},(_,i)=>{
   const a=hit(m,scene(m,400,300,i-12),p)
   return a?.r.how??3
  }))
  const count=rows.map(row=>row.filter(h=>h===1).length)
  const gaps=rows.map(row=>row.filter(h=>h===3).length)
  const changes=rows[0].map((a,i)=>({a,b:rows[1][i],angle:i-12}))
    .filter(t=>t.a!==t.b&&t.a!==3&&t.b!==3)
    .sort((x,y)=>Number(x.a===2||x.b===2)-Number(y.a===2||y.b===2)||Math.abs(x.angle)-Math.abs(y.angle)||x.angle-y.angle)
  return {rows,count,gaps,contrast:changes[0]?.angle??null}
 }
 // Keep the tilt and lighting fixed. Prefer a new exit on the left,
 // then a clear top vs bottom comparison. Never use an unresolved sample.
 function alternate(meshes,view,p,prior=[]){
  const before=meshes.map(m=>hit(m,view,p)?.r)
  let best=null,score=-Infinity
  for(let j=0;j<92;j++){
   const angle=(j+1)*2.39996323,radius=.13+.73*Math.sqrt(j/92)
   const pt=[Math.cos(angle)*radius,Math.sin(angle)*radius]
   const gap=t=>Math.hypot(t[0]-pt[0],t[1]-pt[1])
   if(gap(p)<.25||prior.some(t=>gap(t)<.17))continue
   const hits=meshes.map(m=>hit(m,view,pt)?.r)
   if(hits.some(r=>!r||r.how===3))continue
   const [l,r]=hits
   const rank=(l.how!==before[0]?.how?10:0)+(l.how!==r.how?6:0)
    +(r.how!==before[1]?.how?2:0)-(l.how===2||r.how===2?9:0)
    +(l.i!==before[0]?.i?1:0)-radius
   if(rank>score){score=rank;best=pt}
  }
  return best
 }
 function description(hit){
  if(!hit)return 'Outside model'
  let r=hit.r
  return r.how===3?names[3]:names[r.how]+' · '+r.i+(r.i===1?' bounce':' bounces')
 }
 function samples(a){
  const first=a.frames[a.pick]
  if(!first)return []
  if(!Number.isFinite(first.time))return [first]
  let frames=[]
  for(const f of a.frames){
   if(!Number.isFinite(f.time))continue
   if(f===first){frames.push(first);continue}
   let fit=T.align(first,f)
   if(fit&&fit.fitError<=.115)frames.push(fit)
  }
  return frames.sort((a,b)=>a.time-b.time)
 }
 function path(g,ps,stroke,weight,fill){
  if(!ps.length)return
  g.beginPath()
  for(let p of ps)g.lineTo(...p)
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=weight;g.stroke()}
 }
 function dot(g,x,y,r,c,s,l){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()
  if(s){g.strokeStyle=s;g.lineWidth=l;g.stroke()}
 }
 function marker(c,h,photo=false){
  if(!h)return
  const g=c.getContext('2d'),x=c.width*(photo?h.px:h.x),y=c.height*(photo?h.py:h.y),r=c.width*.024
  dot(g,x,y,r,'rgba(2,19,34,.35)','#0a2135',r*.52)
  dot(g,x,y,r,'transparent','#ffdf8b',r*.25)
  dot(g,x,y,r*.33,'#fff4c6')
 }
 function photo(c,img,f,m,view,flip){
  const g=c.getContext('2d'),k=c.width/(view.w*view.bound)
  g.clearRect(0,0,c.width,c.height);g.save()
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.translate(c.width*.5+mid(m)*k,c.height*.5)
  // Uniform zoom preserves visible foreshortening in the recorded frame.
  g.scale(2*k/f.V,2*k/f.V);g.rotate(-f.angle+(flip?Math.PI:0));g.translate(-f.x,-f.y)
  g.beginPath();for(let p of f.poly)g.lineTo(...p)
  g.closePath();g.clip();g.drawImage(img,0,0);g.restore()
 }
 function model(c,tmp,view,frame,map=false){
  const t=tmp.getContext('2d'),g=c.getContext('2d'),data=t.createImageData(view.w,view.h)
  if(map){
   const px=data.data
   for(let i=0;i<frame.path.length;i++){
    let n=frame.path[i]
    if(!n)continue
    const rgb=O.palette[n-1],j=i*4
    px[j]=rgb[0];px[j+1]=rgb[1];px[j+2]=rgb[2];px[j+3]=255
   }
  }else data.data.set(frame.bytes)
  t.putImageData(data,0,0)
  g.clearRect(0,0,c.width,c.height)
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  g.drawImage(tmp,0,0,c.width,c.height)
 }
 // Project the actual 3-D intersections obliquely onto a side view. The
 // illuminated pulse travels from the environment back toward the viewer.
 function ray(c,m,{cam},h,phase=0,replay=false){
  const g=c.getContext('2d'),w=c.width,H=c.height,u=w/380
  g.clearRect(0,0,w,H);g.save();g.lineJoin='round';g.lineCap='round'
  // Use a consistent profile scale through a rocking sequence. Expand the
  // bounds only for unusually deep stones or extreme outgoing directions.
  const center=mid(m),project=p=>[(O.dot(p,cam.x)-center-O.dot(p,cam.y))*Math.SQRT1_2,O.dot(p,cam.z)]
  const hull=m.p.map(project),beam=h?h.r.path.slice(1).map(t=>project(t.p)):[]
  if(h)beam.unshift([beam[0][0],beam[0][1]+.46])
  const all=hull.concat(beam)
  const half=Math.max(1.35,...all.map(t=>Math.abs(t[0])))
  const top=Math.max(.92,...all.map(t=>t[1])),bottom=Math.max(1.13,...all.map(t=>-t[1]))
  const scale=Math.min((w-22*u)/(2*half),(H-22*u)/(top+bottom))
  function side(p){
   return [w/2+p[0]*scale,H/2+((top-bottom)/2-p[1])*scale]
  }
  const pts=hull.map(side),envelope=V.hull(pts.slice())
  const wash=g.createLinearGradient(0,H*.18,0,H*.95)
  const rgb=m.s.rgb.map(x=>Math.round(x*.75+65))
  wash.addColorStop(0,'rgba('+rgb+',.52)');wash.addColorStop(1,'rgba('+rgb+',.04)')
  path(g,envelope,null,0,wash)
  for(let e of m.edges)path(g,[pts[e.i],pts[e.j]],'rgba('+rgb+',.38)',.84*u)
  path(g,[...envelope,envelope[0]],'rgb('+rgb.map(x=>Math.round(x*.65+88))+')',1.25*u)
  if(h){
   const r=h.r,ps=beam.map(side)
   const tracing=replay&&r.how!==3
   path(g,ps,'#061d2e',4.9*u);path(g,ps,tracing?'#88784e':'#ffcf65',2.8*u)
   for(let [x,y] of ps.slice(1,r.how===3?undefined:-1))dot(g,x,y,3.65*u,'#fff3c2','#675026',.9*u)
   const [x,y]=ps[0]
   path(g,[[x-4.2*u,y+7*u],[x,y],[x+4.2*u,y+7*u]],'#ffdf85',2.1*u)
   const lengths=ps.slice(1).map(([x,y],i)=>Math.hypot(x-ps[i][0],y-ps[i][1]))
   let l=(1-clamp(phase))*lengths.reduce((a,b)=>a+b,0)
   if(r.how!==3)for(let i=0;i<lengths.length;i++){
    const d=lengths[i]
    if(l>d+1e-6||d<1e-5){l-=d;continue}
    let [a,b]=ps[i].map((v,j)=>v+(ps[i+1][j]-v)*l/d)
    if(tracing)path(g,[[a,b],...ps.slice(i+1)],'#ffcf65',2.8*u)
    dot(g,a,b,9*u,'#ffe39a52');dot(g,a,b,4.4*u,'#fffbdd','#f5bc4c',u);break
   }
  }
  g.restore()
 }
 return {scene,pairedScene,firstFacet,surface,pick,photoX,hit,sweep,alternate,description,samples,photo,model,marker,ray,inks}
})()
if(typeof module!=='undefined')module.exports=Twin
