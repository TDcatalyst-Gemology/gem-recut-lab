'use strict'
// A like-for-like optical comparison. Never change the starting stone, scale it
// down to fit or write reference parameters into the recut plan.
const Match=(()=>{
 const O=typeof Optics==='undefined'?require('./optics'):Optics
 const merit=m=>.50*m.sky+.30*m.worst+.20*(1-m.center)
 function choose(s,progress){
  const list=[],seen=new Set()
  function add(depth,crown,table){
   const id=[depth,crown,table].map(a=>Math.round(a*10000)).join('/')
   if(seen.has(id))return
   seen.add(id);list.push({...s,depth,crown,table})
  }
  add(s.depth,s.crown,s.table)
  for(const p of [31,34,37,40,43,46,49,52,55,58]){
   for(const [c,t] of [[s.crown,s.table],[.12,.62],[.15,.55],[.17,.49]])add(p/100,c,t)
  }
  // The same entry grid is used for every sample of a round. Re-evaluate
  // finalists on a denser grid, including the original even if it ranked low.
  const heart=s.shape==='Heart'
  const draft=list.map((q,i)=>{
   const score=merit(O.metrics(O.mesh(q),heart?13:19))
   progress?.(.65*(i+1)/list.length)
   return {i,score}
  }).sort((a,b)=>b.score-a.score)
  const trial=[0,...draft.filter(x=>x.i!==0).slice(0,5).map(x=>x.i)]
  const finals=trial.map((i,j)=>{
   const stats=O.metrics(O.mesh(list[i]),heart?31:47)
   progress?.(.65+.35*(j+1)/trial.length)
   return {s:list[i],stats,score:merit(stats)}
  })
  const best=finals.reduce((a,b)=>b.score>a.score?b:a)
  return {start:finals[0],best,count:list.length,equal:best===finals[0]}
 }
 const dot=O.dot,plus=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s]
 const refl=(n,a,b)=>.5*(((a-n*b)/(a+n*b))**2+((n*a-b)/(n*a+b))**2)
 const rotate=(v,c)=>[dot(v,c.x),dot(v,c.y),dot(v,c.z)]
 // In an orthographic view the rays entering a flat facet are parallel.
 // Partition that footprint at each bounce by the first plane hit. This
 // resolves small moving flashes at screen resolution without image warping.
 function faces(m){
  const by=m.planes.map(()=>new Set())
  for(let t of m.f){let set=by[t.f.id];set.add(t.i);set.add(t.j);set.add(t.k)}
  return by.map(set=>Array.from(set,i=>m.p[i]))
 }
 // Coordinates are [stone x,y,z, projected x,y, optical travel distance].
 function clip(poly,a,b){
  let result=[],i=poly.length-1,p=poly[i],u=a[0]*p[0]+a[1]*p[1]+a[2]*p[2]+a[3]
  for(let q of poly){
   let v=a[0]*q[0]+a[1]*q[1]+a[2]*q[2]+a[3]
   if((v<0)!==(u<0)){
    let t=u/(u-v)
    result.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t,p[3]+(q[3]-p[3])*t,p[4]+(q[4]-p[4])*t,p[5]+(q[5]-p[5])*t])
   }
   if(v<=0)result.push(q)
   u=v;p=q
  }
  return result
 }
 function trace(m,cam,w,h,bound,spin=27,direct=false){
  const rgb=m.s.rgb,n=m.ri,light=[Math.cos(spin*O.D),Math.sin(spin*O.D)]
  const bytes=new Uint8ClampedArray(w*h*4),pix=new Uint32Array(bytes.buffer),path=new Uint8Array(w*h)
  const sy=new Float64Array(h),ey=new Float64Array(h)
  let pieces=0
  function color(ray){
   const c=O.shade(ray,rgb,light,'gem')
   return ((255<<24)|(c[2]+.5|0)<<16|(c[1]+.5|0)<<8|(c[0]+.5|0))>>>0
  }
  // The concave heart notch needs the finite triangle tracer.
  if(m.heart||direct){
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const r=O.probe(m,cam,(i+.5-w/2)*bound,(h/2-j-.5)*bound)
    if(!r)continue
    r.dir=rotate(r.dir,cam);r.surf=rotate(r.surf,cam)
    pix[j*w+i]=color(r);path[j*w+i]=r.how+1
   }
   return {bytes,path}
  }
  function paint(poly,ray){
   let first=h,last=0,length=0
   for(let a of poly){
    let y=Math.ceil(a[4]-.5)
    if(y<first)first=y;if(y>last)last=y
    length+=a[5]
   }
   first=Math.max(0,first);last=Math.min(h,last)
   if(last<=first)return
   sy.fill(w,first,last);ey.fill(0,first,last)
   let p=poly.at(-1)
   for(let q of poly){
    let a=p[4]<q[4]?p:q,b=a===p?q:p;p=q
    let y=Math.max(first,Math.ceil(a[4]-.5)),end=Math.min(last,Math.ceil(b[4]-.5))
    if(end<=y)continue
    let step=(b[3]-a[3])/(b[4]-a[4]),x=a[3]+step*(y+.5-a[4])
    for(;y<end;y++,x+=step){
     if(sy[y]>x)sy[y]=x
     if(ey[y]<x)ey[y]=x
    }
   }
   ray.length=length/poly.length
   let tone=color(ray)
   for(let y=first;y<last;y++){
    let lo=Math.max(0,Math.ceil(sy[y]-.5)),hi=Math.min(w,Math.ceil(ey[y]-.5))
    if(hi<=lo)continue
    pix.fill(tone,y*w+lo,y*w+hi);path.fill(ray.how+1,y*w+lo,y*w+hi)
   }
  }
  function bounce(poly,v,prev,ray,depth){
   if(poly.length<3)return
   // Only continue regions which can cover at least one output sample.
   let minx=w,maxx=0,miny=h,maxy=0
   for(let p of poly){
    minx=Math.min(minx,p[3]);maxx=Math.max(maxx,p[3]);miny=Math.min(miny,p[4]);maxy=Math.max(maxy,p[4])
   }
   if(Math.ceil(minx-.5)>=Math.ceil(maxx-.5)||Math.ceil(miny-.5)>=Math.ceil(maxy-.5))return
   if(depth>=16){paint(poly,{...ray,how:3,dir:[0,0,0],exitFres:0});return}
   if(++pieces>60000)throw Error('Optical footprint too complex')
   // A face whose distance is larger than a known upper bound at all
   // vertices cannot win anywhere inside this convex polygon.
   let x=0,y=0,z=0
   for(let p of poly){x+=p[0];y+=p[1];z+=p[2]}
   x/=poly.length;y/=poly.length;z/=poly.length
   let least=Infinity,best
   for(let f of m.planes){
    let den=dot(f.n,v)
    if(f===prev||den<=1e-10)continue
    let d=(f.d-f.n[0]*x-f.n[1]*y-f.n[2]*z)/den
    if(d<least){best=f;least=d}
   }
   if(!best)return
   let options=[],base=dot(best.n,v)
   for(let f of m.planes){
    let den=dot(f.n,v)
    if(f===prev||den<=1e-10)continue
    let keep=f===best
    if(!keep){
     let t=den/base,dx=best.n[0]*t-f.n[0],dy=best.n[1]*t-f.n[1],dz=best.n[2]*t-f.n[2],d=f.d-best.d*t
     for(let p of poly)if(d+dx*p[0]+dy*p[1]+dz*p[2]<-1e-10){keep=true;break}
    }
    if(keep)options.push({f,co:den,x:-f.n[0]/den,y:-f.n[1]/den,z:-f.n[2]/den,d:f.d/den})
   }
   for(let t of options){
    let q=poly
    for(let other of options){
     if(t===other)continue
     q=clip(q,[t.x-other.x,t.y-other.y,t.z-other.z,t.d-other.d])
     if(q.length<3)break
    }
    if(q.length<3)continue
    let end=q.map(p=>{
     let l=Math.max(0,t.x*p[0]+t.y*p[1]+t.z*p[2]+t.d)
     return [p[0]+v[0]*l,p[1]+v[1]*l,p[2]+v[2]*l,p[3],p[4],p[5]+l]
    })
    let {f,co}=t,sine=n*n*(1-co*co)
    if(sine>1)bounce(end,plus(v,f.n,-2*co),f,ray,depth+1)
    else{
     let out=Math.sqrt(Math.max(0,1-sine)),dir=rotate(plus(v.map(a=>a*n),f.n,out-n*co),cam)
     paint(end,{...ray,how:f.type==='Pavilion'?1:f.type==='Girdle'?2:0,dir,exitFres:refl(n,out,co)})
    }
   }
  }
  const eye=cam.z.map(a=>-a)
  const polygons=m.movingFaces||(m.movingFaces=faces(m))
  for(let f of m.planes){
   let co=-dot(eye,f.n)
   if(co<=1e-8)continue
   let cx=0,cy=0
   let p=polygons[f.id].map(q=>{
    let x=w/2+dot(q,cam.x)/bound,y=h/2-dot(q,cam.y)/bound
    cx+=x;cy+=y;return [q[0],q[1],q[2],x,y,0]
   })
   cx/=p.length;cy/=p.length
   p.sort((a,b)=>Math.atan2(a[4]-cy,a[3]-cx)-Math.atan2(b[4]-cy,b[3]-cx))
   let ct=Math.sqrt(1-(1-co*co)/(n*n)),v=plus(eye.map(a=>a/n),f.n,co/n-ct)
   bounce(p,v,f,{fres:refl(n,co,ct),surf:rotate(plus(eye,f.n,2*co),cam)},0)
  }
  return {bytes,path}
 }
 function frame(m,cam,w,h,bound,spin=27){
  try{return trace(m,cam,w,h,bound,spin)}
  catch(e){
   if(e.message!=='Optical footprint too complex')throw e
   return trace(m,cam,w,h,bound,spin,true)
  }
 }
 function pair({models,cam,w,h,bound,spin}){
  return models.map(s=>frame(O.mesh(s),cam,w,h,bound,spin))
 }
 return {choose,frame,merit,pair}
})()
if(typeof module!=='undefined')module.exports=Match
