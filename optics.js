'use strict';
const Optics=(()=>{
const D=Math.PI/180,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const designs={'Round':1,'Oval':1.4,'Cushion':1.15,'Emerald':1.45,'Baguette':1.8,'Princess':1,'Radiant':1.3,'Asscher':1,'Pear':1.55,'Marquise':2,'Heart':1,'Trillion':1.1,'Hexagon':1.16,'Octagon':1,'Kite':1.45,'Trapezoid':1.3}
function polygon(name,k,count=16){
 let seq=(n,f)=>Array.from({length:n},(_,i)=>f(i*Math.PI*2/n)),power=(x,p)=>Math.sign(x)*Math.abs(x)**p
 let a=seq(20,t=>[Math.cos(t),Math.sin(t)])
 if(name==='Round')a=seq(24,t=>[Math.cos(t),Math.sin(t)])
 if(name==='Cushion')a=seq(20,t=>[power(Math.cos(t),.57),power(Math.sin(t),.57)])
 if(name==='Hexagon')a=seq(6,t=>[Math.cos(t),Math.sin(t)])
 if(name==='Pear')a=seq(20,t=>[Math.cos(t),Math.sin(t)*(.78-.28*Math.cos(t))])
 if(name==='Marquise')a=seq(20,t=>[Math.cos(t),Math.sin(t)**2*Math.sign(Math.sin(t))])
 if(name==='Heart')a=[[1,0],[.1,.84],[-.25,1],[-.65,.95],[-.92,.73],[-1,.46],[-.92,.2],[-.68,0],[-.92,-.2],[-1,-.46],[-.92,-.73],[-.65,-.95],[-.25,-1],[.1,-.84]]
 if(name==='Trillion')a=[[1,0],[-.5,1],[-.5,-1]]
 if(name==='Kite')a=[[1,0],[-.3,1],[-1,0],[-.3,-1]]
 if(name==='Trapezoid')a=[[.64,1],[-.64,1],[-1,-1],[1,-1]]
 if(['Princess','Baguette','Emerald','Radiant','Asscher','Octagon'].includes(name)){
 let c={Emerald:.24,Radiant:.32,Asscher:.42,Octagon:.586}[name]
 a=c?[[1,1-c],[1-c,1],[c-1,1],[-1,1-c],[-1,c-1],[c-1,-1],[1-c,-1],[1,c-1]]:[[1,1],[-1,1],[-1,-1],[1,-1]]
 }
 let span=i=>Math.max(...a.map(v=>v[i]))-Math.min(...a.map(v=>v[i]))
 let sx=2*k/span(0),sy=2/span(1)
 return a.map(([x,y])=>[x*sx,y*sy])
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t],adv=(a,b,t)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t],unit=a=>mul(a,1/(Math.sqrt(dot(a,a))||1))
function tri(p,i,j,k){
 let a=p[i],b=p[j],c=p[k],n=unit(cross(sub(b,a),sub(c,a)))
 return {i,j,k,n,d:dot(n,a)}
}
// Incremental hull of successive facet tiers. Faces point away from a fixed interior point.
function hull(p,m){
 let idx=[0,Math.floor(m/3),Math.floor(m*2/3),m]
 let mid=idx.reduce((x,i)=>adv(x,p[i],.25),[0,0,0])
 function make(i,j,k){let t=tri(p,i,j,k);return dot(t.n,mid)>t.d?tri(p,j,i,k):t}
 let f=idx.map(a=>make(...idx.filter(b=>b!==a)))
 for(let i=0;i<p.length;i++){
  let edges=new Map()
  function edge(u,v){if(!edges.delete(v*1024+u))edges.set(u*1024+v,[u,v])}
  f=f.filter(t=>{if(dot(p[i],t.n)<=t.d+1e-8)return true
   edge(t.i,t.j);edge(t.j,t.k);edge(t.k,t.i);return false})
  for(let [u,v] of edges.values())f.push(make(u,v,i))
 }
 return f
}
function mesh(s,verticesOnly=false){
 const k=s.shape==='Round'?1:s.k,poly=s.poly||polygon(s.shape,k),m=poly.length,depth=s.depth*2,g=s.g*2,h=s.crown*2,top=h+g
 const step=s.style==='Steps',simple=s.style==='Single',heart=s.shape==='Heart'
 let p=[],rings=[]
 function ring(coords,z){rings.push(p.length);for(let [x,y] of coords)p.push([x,y,z])}
 function tier(scale,z,split=0,stretch=0){
  ring(poly.map(([x,y],i)=>{
   let [a,b]=poly[(i+1)%m]
   return [(x+(a-x)*split)*(scale+stretch),(y+(b-y)*split)*scale]
  }),z)
 }
 ring(poly,g);ring(poly,0)
 if(!simple){
  tier(s.table+(1-s.table)*.51,g+h*.62,step||heart?0:.50)
 }
 tier(s.table,top)
 let crownEnd=p.length
 let keel=heart||simple?0:Math.min(.72,(k-1)/k*(step?1:.76))
 if(!simple){
  tier(.72,-depth*.35,step||heart?0:.5,.25*keel)
  if(step)tier(.37,-depth*.71,0,.57*keel)
 }
 if(keel>.015){p.push([-keel*k,0,-depth],[keel*k,0,-depth])}
 else p.push([0,0,-depth])
 if(verticesOnly)return p
 let f=[]
 if(heart){
  // Star-shaped, concave outline. Each sector is finite so the notch stays open.
  let tableCenter=p.push([0,0,top])-1,tip=tableCenter-1
  const wrap=(a,i)=>a+i%m
  function bridge(a,b){for(let i=0;i<m;i++){
   let u=a+i,v=wrap(a,i+1),w=wrap(b,i+1),z=b+i
   f.push(tri(p,u,v,w),tri(p,u,w,z))
  }}
  bridge(m,0)
  for(let a=2*m;a<crownEnd;a+=m)bridge(a===2*m?0:a-m,a)
  if(!simple)bridge(crownEnd,m)
  for(let i=0;i<m;i++){
   let a=crownEnd-m,b=simple?m:crownEnd
   f.push(tri(p,tableCenter,a+i,wrap(a,i+1)),tri(p,tip,wrap(b,i+1),b+i))
  }
 }else f=hull(p,m)
 let planes=[],volume=0,edges=new Map()
 for(let t of f){
  let a=p[t.i],b=p[t.j],c=p[t.k]
  volume+=dot(a,cross(b,c))/6
  let match=planes.find(u=>Math.abs(t.d-u.d)<1e-6&&dot(u.n,t.n)>.99999999)
  if(!match){match={n:t.n,d:t.d,id:planes.length,type:t.n[2]>.99999?'Table':t.n[2]>.0001?'Crown':t.n[2]<-.0001?'Pavilion':'Girdle'};planes.push(match)}
  t.f=match
  for(let [i,j] of [[t.i,t.j],[t.j,t.k],[t.k,t.i]]){
   let key=Math.min(i,j)*1024+Math.max(i,j)
   if(!edges.has(key))edges.set(key,{i,j,a:match});else if(edges.get(key).a===match)edges.delete(key);else edges.get(key).b=match
  }
 }
 let path=planes.flatMap(t=>[...t.n,t.d])
 return {p,f,planes,data:new Float64Array(path),edges:[...edges.values()],volume,poly,k,heart,ri:s.ri,top,depth,s}
}
function hit(m,o,v,enter=false,skip=-1){
 let u=Infinity,j=-1
 if(m.heart){
  for(let t of m.f){
   if(t.f.id===skip)continue
   let dotv=dot(t.n,v)
   if(enter?dotv>=-1e-9:dotv<=1e-9)continue
   let r=(t.d-dot(t.n,o))/dotv
   if(r<=1e-8||r>=u)continue
   let q=adv(o,v,r),a=m.p[t.i],b=m.p[t.j],c=m.p[t.k]
   if(dot(cross(sub(b,a),sub(q,a)),t.n)<-1e-7||dot(cross(sub(c,b),sub(q,b)),t.n)<-1e-7||dot(cross(sub(a,c),sub(q,c)),t.n)<-1e-7)continue
   j=t.f.id;u=r
  }
 }else{
  let lo=-Infinity,near=-1,d=m.data,ox=o[0],oy=o[1],oz=o[2],vx=v[0],vy=v[1],vz=v[2]
  for(let i=0;i<d.length;i+=4){
   let x=d[i],y=d[i+1],z=d[i+2],w=x*vx+y*vy+z*vz
   if(!enter&&w<1e-10)continue
   let a=d[i+3]-x*ox-y*oy-z*oz
   if(w>1e-10){let val=a/w;if(val<u&&(enter||i!==4*skip)){u=val;j=i/4}}
   else if(w< -1e-10){let val=a/w;if(val>lo){lo=val;near=i/4}}
   else if(a< -1e-8)return null
   if(enter&&lo>u+1e-8)return null
  }
  if(enter){j=near;u=lo}
 }
 if(j<0||u< -1e-7)return null
 return {f:m.planes[j],pt:adv(o,v,Math.max(0,u)),t:Math.max(0,u)}
}
// Average of the two polarizations, with positive cosines at the interface.
function reflectance(n,air,gem){
 let u=(air-n*gem)/(air+n*gem),v=(n*air-gem)/(n*air+gem)
 return (u*u+v*v)*.5
}
function ray(m,o,v,detail=false){
 let a=hit(m,o,v,true)
 if(!a)return null
 let n=m.ri,f=a.f,co=-dot(v,f.n),surf=adv(v,f.n,2*co),orig=f
 let ct=Math.sqrt(Math.max(0,1-(1-co*co)/(n*n))),fres=reflectance(n,clamp(co),ct),exitFres=0
 let path=detail?[{p:o},{p:a.pt,face:f.type,id:f.id,inc:Math.acos(clamp(co))/D}]:null
 v=adv(mul(v,1/n),f.n,co/n-ct)
 let length=0,dir=v,how=3,i=0,exit=null
 for(;i<16;i++){
  a=hit(m,a.pt,v,false,f.id)
  if(!a)break
  f=a.f;length+=a.t;co=clamp(dot(v,f.n));let sin2=n*n*(1-co*co),tir=sin2>1
  if(detail)path.push({p:a.pt,face:f.type,id:f.id,inc:Math.acos(co)/D,tir})
  if(!tir){
   let out=Math.sqrt(1-sin2)
   exitFres=reflectance(n,out,co)
   dir=adv(mul(v,n),f.n,out-n*co)
   exit=a.pt
   how=f.type==='Pavilion'?1:f.type==='Girdle'?2:0
   if(detail)path.push({p:adv(a.pt,dir,.52)})
   break
  }
  v=adv(v,f.n,-2*co)
 }
 return {dir,how,i,surf,fres,exitFres,length,orig,last:f,path,exit}
}
function camera(yaw=0,tilt=0,roll=0){
 let a=tilt*D,b=yaw*D,r=roll*D,c=Math.cos,s=Math.sin
 let z=[s(b)*c(a),-s(a),c(b)*c(a)],x=[c(b),0,-s(b)],y=cross(z,x)
 return {z,x:adv(mul(x,c(r)),y,s(r)),y:adv(mul(y,c(r)),x,-s(r))}
}
function probe(m,cam,x,y,details=false){
 let o=adv(adv(mul(cam.z,6),cam.x,x),cam.y,y)
 return ray(m,o,mul(cam.z,-1),details)
}
function project(v,cam){return [dot(v,cam.x),dot(v,cam.y)]}
function extent(m,cam){let w=0,h=0;for(let v of m.p){let [x,y]=project(v,cam);w=Math.max(w,Math.abs(x));h=Math.max(h,Math.abs(y))}return {w,h}}
const palette=[[76,214,186],[255,119,96],[176,169,255],[80,99,122]]
function env(v,spin){
 let x=spin[0]*v[0]-spin[1]*v[1],y=spin[1]*v[0]+spin[0]*v[1],z=v[2]
 if(z<-.04)return .05+.23*(1+z)
 let u=Math.atan2(y,x),a=.13+.34*z+.08*Math.sin(4*u+3*z)
 if(Math.abs(x+.26)<.13&&y>-.25)a+=1.55
 if(z>.78&&y<.1)a+=.7
 if(Math.abs(x-.64)<.10&&y<.48)a+=1.2
 if(y<-.55&&x<0)a+=.6
 if(z>.95)a*=.18
 if(Math.abs(y+.15)<.037&&x<0)a+=2.6
 return Math.max(.03,a)
}
function shade(r,rgb,spin,mode,backing=0,plane=0){
 if(mode==='map')return palette[r.how]
 if(mode==='near')return r.how===0?(r.dir[2]>.9659?[251,224,130]:[27,103,115]):palette[r.how]
 let angular=env(r.surf,spin)
 let highlight=angular*r.fres*1.65
 let strength=r.how===3?.03:r.how===0?env(r.dir,spin):r.how===1?.14+.21*(1+r.dir[2]):.095
 // A finite matte card below the model. Only rays that reach the card
 // can see its white face or its central stripe.
 if(backing&&r.exit&&r.dir[2]<-.0001){
  let t=(plane-r.exit[2])/r.dir[2],x=r.exit[0]+t*r.dir[0],y=r.exit[1]+t*r.dir[1]
  if(t>0&&Math.abs(x)<4&&Math.abs(y)<4)strength=(backing===2&&Math.abs(x)<.13?.018:1.35)*(.84-.025*y)
 }
 strength*=(1-r.fres)*(1-r.exitFres)
 let t=clamp(.39+r.length*.225,.57,2.4)
 // Average crop color sets a tint. It is not a measured absorption spectrum.
 let gain=1+.52*(1-Math.max(...rgb)/255)
 return rgb.map(c=>{
  let light=highlight+strength*(.095+.905*c*gain/255)**(t*1.48)
  return 255*Math.pow(1-Math.exp(-1.73*light),.61)
 })
}
const jitter=[[.375,.125],[.875,.375],[.125,.625],[.625,.875]]
function render(m,cam,w,h,bound,mode,light,samples=1,backing=0){
 let bytes=new Uint8ClampedArray(w*h*4),spin=[Math.cos(light*D),Math.sin(light*D)],counts=[0,0,0,0],near=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let r0=0,g=0,b=0,n=0
  for(let l=0;l<samples;l++){
   let r=probe(m,cam,(i+(samples===4?jitter[l][0]:samples===1?.501:l?.76:.24)-w/2)*bound,(h/2-j-(samples===4?jitter[l][1]:samples===1?.497:l?.31:.69))*bound)
   if(!r)continue
   let color=shade(r,m.s.rgb,spin,mode,backing,-m.depth-.22)
   r0+=color[0];g+=color[1];b+=color[2];n++;counts[r.how]++
   if(!r.how&&r.dir[2]>.9659258)near++
  }
  if(n){let k=4*(j*w+i);bytes[k]=r0/n;bytes[k+1]=g/n;bytes[k+2]=b/n;bytes[k+3]=255*n/samples}
 }
 return {bytes,counts,near}
}
function metrics(m,res=25){
 let rows=[],t=[0,0,0,0]
 for(let [x,y] of [[0,0],[8,0],[-8,0],[0,8],[0,-8]]){
  let cam=camera(x,y),box=extent(m,cam),a=[0,0,0,0],total=0,near=0,sky=0,center=0,loss=0
  for(let j=0;j<res;j++)for(let i=0;i<res;i++){
   let u=((i+.478)/res*2-1)*box.w,v=((j+.509)/res*2-1)*box.h,r=probe(m,cam,u,v)
   if(!r)continue
   total++;a[r.how]++
   if(!r.how&&r.dir[2]>.9659258)near++
   if(!r.how&&r.dir[2]>0)sky++
   if((u/box.w)**2+(v/box.h)**2<.4**2){center++;if(r.how===1)loss++}
  }
  rows.push({top:a[0]/total,sky:sky/total,bottom:a[1]/total,rim:a[2]/total,miss:a[3]/total,near:near/total,center:loss/Math.max(center,1),total})
 }
 const mean=id=>rows.reduce((a,x)=>a+x[id],0)/rows.length
 return {rows,sky:mean('sky'),top:mean('top'),bottom:mean('bottom'),near:mean('near'),worst:Math.min(...rows.map(r=>r.sky)),center:mean('center'),miss:mean('miss')}
}
// Largest uniform scale nested in the original hull with vertical translation only.
function fit(original,proposal){
 if(original.heart||proposal.heart)return null
 let limits=original.planes.map(f=>[f.d,f.n[2],Math.max(...proposal.p.map(p=>dot(f.n,p)))])
 let left=0,right=1,offset=0
 for(let i=0;i<24;i++){
  let scale=(left+right)/2,low=-10,high=10
  for(let [d,z,max] of limits){
   let p=d-scale*max
   if(z>1e-7)high=Math.min(high,p/z)
   else if(z< -1e-7)low=Math.max(low,p/z)
   else if(p< -1e-8){low=1;high=-1;break}
  }
  if(low<=high){left=scale;offset=(low+high)/2}else right=scale
 }
 return {scale:left,offset,volume:clamp(left**3*proposal.volume/original.volume)}
}
// Project each chosen image cell to the same relative face position, even
// when a candidate has shrunk. Only rays with a resolved exit are paired.
function patch(m,area){
 if(!area)return null
 const direction=camera(),sign=area.flip?-1:1
 let lo=Math.min(...m.p.map(p=>p[0])),hi=Math.max(...m.p.map(p=>p[0]))
 return area.points.map(([u,v])=>{
  let r=probe(m,direction,(lo+hi)/2+sign*u*(hi-lo)/2,-sign*v)
  return !r||r.how===3?-1:r.how===1?1:0
 })
}
function patchChange(a,b){
 if(!a||!b||a.length!==b.length)return null
 let before=0,after=0,n=0
 for(let i=0;i<a.length;i++)if(a[i]>=0&&b[i]>=0){n++;before+=a[i];after+=b[i]}
 if(n<Math.max(6,.75*a.length))return null
 return {before:before/n,after:after/n,gain:(before-after)/n,n}
}
// Equal sampling for every candidate and each of nine alternative starts.
function search(s,post,range,area){
 let baseline=mesh(s),a=Math.atan(2*s.depth)/D,styles=['Single','Split','Steps']
 let angles=[32,35,37,39,41,43,45,47].filter(t=>Math.abs(t-a)>.01).concat(a)
 let depths=range&&range.length===2?[range[0],s.depth,range[1]]:[s.depth-.06,s.depth,s.depth+.06]
 depths=[...new Set(depths.map(t=>clamp(t,.1,1)))]
 let list=[],starts=[],count=0,steps=styles.length*(depths.length+angles.length),res=baseline.heart?23:35
 for(let style of styles)for(let depth of depths){
  let m=mesh({...s,style,depth}),stats=metrics(m,res)
  starts.push({m,stats,local:patch(m,area)})
  post?.(++count/steps)
 }
 for(let style of styles)for(let angle of angles){
  let depth=angle===a?s.depth:Math.tan(angle*D)/2,m=mesh({...s,style,depth}),current=style===s.style&&angle===a
  let stats=metrics(m,res),fit0=fit(baseline,m),local=patch(m,area)
  let cases=starts.map(o=>{
   let f=current?null:fit(o.m,m)
   let gain=current?0:stats.sky-o.stats.sky
   return {startStyle:o.m.s.style,startDepth:o.m.s.depth,gain,patch:area?(current?0:patchChange(o.local,local)?.gain??null):undefined,volume:current?1:f?.volume,
    central:current?0:o.stats.center-stats.center,worst:current?0:stats.worst-o.stats.worst}
  })
  list.push({style,angle,current,fit:fit0,local,stats,refined:true,res,cases})
  post?.(++count/steps)
 }
 return list
}
return {designs,polygon,mesh,shade,ray,probe,patch,patchChange,project,camera,extent,palette,render,metrics,fit,search,D,clamp,dot}
})()
if(typeof module!=='undefined')module.exports=Optics
