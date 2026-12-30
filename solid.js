'use strict'
// Shape from silhouettes. The card plane is z=0 in millimetres.
// The hull is the intersection of the viewing cones, never a recovered facet list.
const Solid=(()=>{
 const S=typeof Stereo==='undefined'?require('./calibration'):Stereo
 const V=typeof Vision==='undefined'?require('./vision'):Vision
 const O=typeof Optics==='undefined'?require('./optics'):Optics
 const {cross,dot,unit,sub,plus,dist}=S,{clamp,D}=O
 const avg=ps=>ps.reduce((a,p)=>plus(a,p,1/ps.length),ps[0].map(()=>0))
 const area=ps=>Math.abs(ps.reduce((a,[x,y],i)=>{let q=ps[(i+1)%ps.length];return a+x*q[1]-y*q[0]},0))/2
 function simplify(poly,limit=36){
  let p=V.hull(poly.slice())
  while(p.length>limit){
   let best=Infinity,k=0
   for(let i=0;i<p.length;i++){
    let r=area([p[(i+p.length-1)%p.length],p[i],p[(i+1)%p.length]])
    if(r<best){best=r;k=i}
   }
   p.splice(k,1)
  }
  return p
 }
 function segment(data,w,h,cam,dots,level=1){
  // Sample the unmarked paper inside the dots. Dark neutral shadows get a
  // substantially higher threshold than color differences from the paper.
  let [x,y]=S.project(cam,[0,0,2]),R=cam.span,bg=[[],[],[]],m=new Uint8Array(w*h)
  let x0=Math.max(1,Math.floor(x-R*.58)),x1=Math.min(w-1,Math.ceil(x+R*.58)),y0=Math.max(1,Math.floor(y-R*.58)),y1=Math.min(h-1,Math.ceil(y+R*.58))
  for(let i=0;i<112;i++){
   let a=i*Math.PI/56,[u,v]=S.project(cam,[11.6*Math.cos(a),11.6*Math.sin(a),0])
   if(u<0||u>=w||v<0||v>=h)continue
   let t=((v|0)*w+(u|0))*4
   for(let j=0;j<3;j++)bg[j].push(data[t+j])
  }
  let [r,g,b]=bg.map(V.median),light=(r+2*g+b)*.25
  if(light<58)return null
  for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++){
   let i=v*w+u,t=i*4,a=data[t]-r,c=data[t+1]-g,d=data[t+2]-b
   let diff=(a+2*c+d)/4,cc=Math.max(a,c,d)-Math.min(a,c,d)
   if(cc>Math.max(18,light*.125)*level||-diff>Math.max(38,.26*light)*level)m[i]=1
  }
  for(let [cx,cy] of dots){
   let radius=R*.066
   for(let j=Math.max(y0,Math.floor(cy-radius));j<=Math.min(y1,cy+radius);j++){
    let slice=Math.sqrt(Math.max(0,radius**2-(j-cy)**2))
    m.fill(0,w*j+Math.max(0,Math.floor(cx-slice)),w*j+Math.min(w,Math.ceil(cx+slice)))
   }
  }
  let best=null,weight=0,q=new Int32Array(w*h)
  for(let v=y0;v<y1;v++)for(let u=x0;u<x1;u++){
   let first=w*v+u;if(!m[first])continue
   let n=1,l=u,t=v,right=u,bottom=v
   q[0]=first;m[first]=0
   for(let j=0;j<n;j++){
    let i=q[j],px=i%w,py=i/w|0
    l=Math.min(px,l);right=Math.max(px,right);t=Math.min(py,t);bottom=Math.max(py,bottom)
    for(let z of [i+1,i-1,i-w,i+w,i-w-1,i+w+1,i+w-1,i-w+1])if(m[z]){m[z]=0;q[n++]=z}
   }
   if(n<R*R*.002||right-l<19||bottom-t<19||l<=x0||t<=y0||bottom>=y1-1||right>=x1-1)continue
   let off=Math.hypot((l+right)/2-x,(t+bottom)/2-y)/R,score=n/(1+80*off*off)
   if(off>.27||score<=weight)continue
   let lo=new Int32Array(h).fill(w),hi=new Int32Array(h)
   for(let j=0;j<n;j++){let i=q[j],a=i%w,c=i/w|0;lo[c]=Math.min(a,lo[c]);hi[c]=Math.max(a,hi[c])}
   let pts=[]
   for(let j=t;j<=bottom;j++)if(lo[j]<w)pts.push([lo[j]+.5,j+.5],[hi[j]+.5,j+.5])
   let poly=simplify(pts),A=area(poly)
   if(n/A<.34||A>R*R*.5||poly.length<4)continue
   best=poly;weight=score
  }
  return best
 }
 // Each image edge passes through the optical center. Orient normals outward.
 function constraints(cam,poly){
  let c=S.ray(cam,avg(poly))
  function half(p,q){
   let n=unit(cross(S.ray(cam,p),S.ray(cam,q)))
   if(dot(n,c)>0)n=S.mul(n,-1)
   return {n,d:dot(n,cam.pos)}
  }
  let edges=poly.map((p,i)=>half(p,poly[(i+1)%poly.length]))
  let uniform=Array.from({length:24},(_,i)=>{
   let x=Math.cos(i*Math.PI/12),y=Math.sin(i*Math.PI/12)
   let d=Math.max(...poly.map(p=>x*p[0]+y*p[1]))
   return half([d*x,d*y],[d*x-y*128,d*y+x*128])
  })
  return {edges,uniform}
 }
 function unique(a){
  let out=[]
  for(let v of a)if(!out.some(p=>dist(v,p)<.00001))out.push(v)
  return out
 }
 function sorted(ps,n){
  let c=avg(ps),u=unit(cross(n,Math.abs(n[2])>.8?[1,0,0]:[0,0,1])),v=cross(n,u)
  let angle=p=>Math.atan2(dot(sub(p,c),v),dot(sub(p,c),u))
  return ps.sort((a,b)=>angle(a)-angle(b))
 }
 function box(){
  let ps=[]
  for(let x of [-20,20])for(let y of [-20,20])for(let z of [0,20])ps.push([x,y,z])
  let fs=[]
  for(let j=0;j<3;j++)for(let a of [-1,1]){
   let n=[0,0,0];n[j]=a
   fs.push(sorted(ps.filter(p=>p[j]===(j===2&&a<0?0:20*a)),n))
  }
  return fs
 }
 function clip(fs,{n,d}){
  let out=[],cap=[]
  for(let poly of fs){
   let next=[]
   for(let i=0;i<poly.length;i++){
    let a=poly[i],b=poly[(i+1)%poly.length],da=dot(a,n)-d,db=dot(b,n)-d
    if(da<=1e-8)next.push(a)
    if((da>1e-8)!==(db>1e-8)){
     let p=plus(a,sub(b,a),da/(da-db));next.push(p);cap.push(p)
    }
   }
   if(next.length>=3){let v=unique(next);if(v.length>=3)out.push(v)}
  }
  let face=unique(cap)
  if(face.length>=3)out.push(sorted(face,n))
  return out
 }
 function measure(fs){
  let volume=0
  for(let poly of fs)for(let i=1;i<poly.length-1;i++)volume+=dot(poly[0],cross(poly[i],poly[i+1]))/6
  let pts=unique(fs.flat())
  if(pts.length<4||volume<.1)throw Error('No shared solid. Verify the same stationary stone and check all outlines.')
  let top=Math.max(...pts.map(p=>p[2])),floor=Math.min(...pts.map(p=>p[2]))
  if(floor>.35||top>=19.95||Math.max(...pts.map(p=>Math.hypot(p[0],p[1])))>16)throw Error('The silhouettes do not locate a table on the card. Center the stone and check each view.')
  let r=V.box(V.hull(pts.map(p=>p.slice(0,2))))
  return {fs,pts,volume,top,L:r.L-1,W:r.V-1,angle:r.angle,x:r.x,y:r.y}
 }
 function hull(views){
  if(views.length<2)throw Error('Include at least two clear angles on the printed card.')
  let fs=box(),sep=0,planes=[]
  let centers=views.map(v=>unit(v.cam.pos)),distinct=[]
  for(let u of centers)if(!distinct.some(v=>dot(u,v)>Math.cos(7*D)))distinct.push(u)
  for(let [i,a] of centers.entries())for(let b of centers.slice(0,i))sep=Math.max(sep,Math.acos(clamp(dot(a,b),-1,1))/D)
  if(sep<26)throw Error('The viewpoints are too close. Move the phone farther around the stone.')
  for(let {cam,poly} of views){
   if(poly.length<3||area(poly)<240)throw Error('An outline is too small to use. Move closer.')
   let {edges,uniform}=constraints(cam,poly)
   planes.push(...uniform)
   for(let t of edges)fs=clip(fs,t)
  }
  let result=measure(fs)
  let coverage=views.map(v=>area(V.hull(result.pts.map(p=>S.project(v.cam,p))))/area(v.poly))
  if(Math.min(...coverage)<.76)throw Error('At least one outline disagrees with the rest. Correct it or exclude a poor view.')
  let picked=views.filter(v=>v.tip),tip=null
  if(picked.length>1){
   let cams=picked.map(v=>v.cam),points=picked.map(v=>v.tip)
   let r=S.triangulate(cams,points)
   if(r.errors.some((e,i)=>e>Math.max(3,(cams[i].span||0)*.005))||r.p[2]<.4||r.p[2]>result.top+.4||planes.some(w=>dot(w.n,r.p)>w.d+.36))throw Error('Tip marks disagree with these outlines. Pick the same physical tip or clear the marks.')
   let height=r.p[2],err=[]
   for(let i=0;i<32;i++){
    let shift=points.map(([x,y],j)=>[x+2.5*Math.cos(i*1.23+j*2.79),y+2.5*Math.sin(i*2.89+j*3.17)])
    try{err.push(Math.abs(S.triangulate(cams,shift).p[2]-height))}catch{}
   }
   tip={height,move:Math.max(...err,.04),errors:r.errors,p:r.p}
  }
  return {...result,coverage,sep,planes,tip,distinct:distinct.length}
 }
 // Template vertices in table-down card coordinates.
 function placed(s,v){
  let [x,y,yaw,width,k,depth,crown]=v,r=Math.cos(yaw),q=Math.sin(yaw),t=width/2
  let p=O.mesh({...s,k,depth,crown},true)
  return p.map(([u,b,h])=>[x+t*(u*r+b*q),y+t*(u*q-b*r),t*(2*(s.g+crown)-h)])
 }
 function infer(s,h,post){
  if(s.shape==='Heart')return null
  const factor=s.shape==='Round'?1:h.L/h.W
  const width=h.W*.97,slack=h.W*.008,pG=s.g
  let planes=h.planes.map(p=>[...p.n,p.d])
  let limits=[[-14,14],[-14,14],[-20,20],[.5,26],[1,s.shape==='Round'?1:3.5],[.18,.8],[.06,.27]]
  function error(v,params){
   let vs=placed(params,v),sum=0
   for(let j=0;j<planes.length;j++){
    let a=planes[j],largest=-Infinity
    for(let i=0;i<vs.length;i++){let p=vs[i],z=a[0]*p[0]+a[1]*p[1]+a[2]*p[2];if(z>largest)largest=z}
    sum+=(largest-a[3])**2
   }
   if(h.tip){
    let dz=(v[5]+v[6]+pG)*v[3]-h.tip.height
    sum+=planes.length*.13*dz*dz
   }
   return Math.sqrt(sum/planes.length)
  }
  const trim=v=>v.map((x,i)=>clamp(x,...limits[i]))
  function optimize(p,v,steps,runs=20){
   v=trim(v)
   let score=error(v,p),delta=steps.slice()
   for(let i=0;i<runs;i++){
    let changed=false
    for(let j of [0,1,2,4,3,5,6]){
     if(delta[j]===0||limits[j][0]===limits[j][1])continue
     let value=v[j]
     for(let sign of [-1,1]){
      let trial=v.slice();trial[j]=clamp(value+sign*delta[j],...limits[j])
      let a=error(trial,p)
      if(a<score-1e-7){v=trial;score=a;changed=true}
     }
    }
    if(!changed||i%4===3)delta=delta.map(x=>x*.57)
   }
   return {v,score,style:p.style}
  }
  let list=[],ks=clamp((factor+s.k)*.5,1,3.5)
  for(let style of ['Single','Split','Steps']){
   let p={...s,style},step=[width*.065,width*.065,.16,width*.09,.12,.079,.045]
   let options=[0,Math.PI]
   if(factor<1.19)options.push(Math.PI*.5,-Math.PI*.5)
   let fits=options.map(shift=>optimize(p,[h.x,h.y,h.angle+shift,width,ks,s.depth,s.crown],step,15))
   list.push(fits.sort((a,b)=>a.score-b.score)[0])
  }
  list.sort((a,b)=>a.score-b.score)
  let grid=[]
  for(let a of list)for(let i=0;i<=15;i++){
   let v=a.v.slice();v[5]=.2+i*.04
   let r=optimize({...s,style:a.style},v,[width*.02,width*.02,.055,width*.045,.05,0,.036],9)
   grid.push(r);post?.(grid.length/48)
  }
  let all=[...list,...grid].sort((a,b)=>a.score-b.score),best=all[0],v=best.v
  list=list.map(a=>all.find(b=>a.style===b.style)).sort((a,b)=>a.score-b.score)
  let near=all.filter(t=>t.score<=best.score+slack)
  let range=key=>[Math.min(...near.map(t=>t.v[key])),Math.max(...near.map(t=>t.v[key]))]
  let e=best.score/v[3],depthRange=range(5)
  let fuzz=.02+(h.tip?h.tip.move/v[3]:0)
  depthRange=[Math.max(.18,depthRange[0]-fuzz),Math.min(.8,depthRange[1]+fuzz)]
  return {v,style:best.style,residual:e,depthRange,widthRange:range(3),usable:e<.035&&depthRange[1]-depthRange[0]<.16&&(!h.tip||Math.abs(v[3]*(v[5]+v[6]+s.g)-h.tip.height)<Math.max(.24,h.tip.move*2)),
   styles:list.map(o=>({style:o.style,residual:o.score/o.v[3]})),hTotal:v[3]*(v[5]+v[6]+s.g)}
 }
 return {segment,simplify,hull,infer,area,placed,avg}
})()
if(typeof module!=='undefined')module.exports=Solid
