'use strict'
// Table rests on XY. X right, Y toward paired dot, Z above card. Nominal mm.
const Stereo=(()=>{
const D=Math.PI/180,board=[[-14,14],[0,14],[14,14],[14,0],[14,-14],[0,-14],[-14,-14],[-14,0],[-8.4,14]]
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),mul=(a,t)=>a.map(x=>x*t),plus=(a,b,k=1)=>a.map((x,i)=>x+k*b[i]),sub=(a,b)=>plus(a,b,-1),unit=a=>mul(a,1/(Math.hypot(...a)||1))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dist=(a,b)=>Math.hypot(...sub(a,b)),clamp=x=>Math.max(-1,Math.min(1,x)),mean=a=>a.reduce((s,b)=>s+b,0)/a.length
function err(msg){throw Error(msg)}
const mat=(n,m=n)=>Array.from({length:n},()=>Array(m).fill(0))
function solve(A,b){
 let n=b.length,M=A.map((r,i)=>[...r,b[i]])
 for(let k=0;k<n;k++){
  let p=k
  for(let i=k+1;i<n;i++)if(Math.abs(M[i][k])>Math.abs(M[p][k]))p=i
  if(!(Math.abs(M[p][k])>1e-12))err('Indeterminate view. Check dot order and try more camera tilt.')
  let row=M[p];M[p]=M[k];M[k]=row
  let d=row[k];for(let j=k;j<=n;j++)row[j]/=d
  for(let i=0;i<n;i++)if(i!==k){
   let f=M[i][k];for(let j=k;j<=n;j++)M[i][j]-=f*row[j]
  }
 }
 return M.map(r=>r[n])
}
function fit(A,b,lambda=0){
 let n=A[0].length,M=mat(n),t=Array(n).fill(0)
 for(let i=0;i<A.length;i++)for(let j=0;j<n;j++){
  t[j]+=A[i][j]*b[i];for(let k=0;k<n;k++)M[j][k]+=A[i][j]*A[i][k]
 }
 for(let i=0;i<n;i++)M[i][i]+=lambda*(1+M[i][i])
 return solve(M,t)
}
function H(pts,w,h,cx,cy){
 let A=[],b=[],S=Math.max(w,h)
 pts.forEach(([u,v],i)=>{
  let a=board[i][0]/14,c=board[i][1]/14,x=(u-cx)/S,y=(v-cy)/S
  A.push([a,c,1,0,0,0,-a*x,-c*x],[0,0,0,a,c,1,-a*y,-c*y]);b.push(x,y)
 })
 return fit(A,b)
}
function project(cam,p){
 let a=cam.axes,t=cam.t,z=p[2]||0
 let X=t[0]+p[0]*a[0][0]+p[1]*a[1][0]+z*a[2][0],Y=t[1]+p[0]*a[0][1]+p[1]*a[1][1]+z*a[2][1],Z=t[2]+p[0]*a[0][2]+p[1]*a[1][2]+z*a[2][2]
 return [cam.cx+cam.f*X/Z,cam.cy+cam.f*Y/Z]
}
function rotate(p,v){
 let ang=Math.hypot(...v)
 if(ang<1e-14)return p
 let a=mul(v,1/ang),c=Math.cos(ang)
 return plus(plus(mul(p,c),cross(a,p),Math.sin(ang)),a,dot(a,p)*(1-c))
}
function step(cam,u){
 return {...cam,axes:cam.axes.map(a=>rotate(a,u.slice(0,3))),t:plus(cam.t,u.slice(3,6)),f:cam.f*Math.exp(u[6])}
}
function refine(cam,pts,count){
 const residual=c=>board.flatMap((p,i)=>sub(project(c,p),pts[i]))
 let r=residual(cam),damping=.00002
 for(let k=0;k<count;k++){
  let eps=1e-5,A=mat(r.length,7)
  for(let i=0;i<7;i++){
   let u=Array(7).fill(0);u[i]=eps
   let y=residual(step(cam,u));for(let j=0;j<r.length;j++)A[j][i]=(y[j]-r[j])/eps
  }
  let delta=fit(A,mul(r,-1),damping)
  let candidate=step(cam,delta),z=residual(candidate)
  if(dot(z,z)<dot(r,r)){
   cam=candidate;r=z;damping*=.2;if(dot(delta,delta)<1e-12)break
  }else damping*=10
 }
 return cam
}
function calibrate(view,dx=0,dy=0,quick=false){
 let {w,h,dots}=view,S=Math.max(w,h),cx=w/2+dx,cy=h/2+dy
 if(!dots||dots.length!==9)err('Mark all nine reference dots.')
 let [a,b,c,d,e,f,g,l]=H(dots,w,h,cx,cy)
 let A=a*b+d*e,B=g*l,C=a*a+d*d-b*b-e*e,E=g*g-l*l
 let fsq=-(4*A*B+C*E)/(4*B*B+E*E)
 if(!(fsq>.05&&fsq<120))err('The camera tilt is unclear. Angle the phone toward the stone and check the dots.')
 let scale=Math.sqrt(fsq),u=[a/scale,d/scale,g],v=[b/scale,e/scale,l],tz=28/(Math.hypot(...u)+Math.hypot(...v))
 let x=unit(u),z=unit(cross(x,v)),y=cross(z,x)
 let m=refine({cx,cy,f:scale*S,t:[tz*c/scale,tz*f/scale,tz],axes:[x,y,z]},dots,quick?3:9)
 m.pos=m.axes.map(aa=>-dot(aa,m.t))
 let errors=board.map((a,i)=>dist(dots[i],project(m,a)))
 m.error=Math.sqrt(mean(errors.map(a=>a*a)));m.worst=Math.max(...errors)
 m.tilt=Math.acos(clamp(unit(m.pos)[2]))/D
 m.span=mean([0,2,4,6].map(i=>dist(dots[i],dots[(i+2)%8])))
 if(!(m.pos[2]>9&&m.f/S>.26&&m.f/S<9))err('Invalid view. Keep the paired dot at upper left and show the whole reference.')
 if(!(m.tilt>13&&m.tilt<63))err('View too flat or too steep. Aim for about 30° away from straight overhead.')
 if(m.span<215||m.span<Math.min(w,h)*.23)err('Move closer. The square of dots must fill more of the frame.')
 if(!Number.isFinite(m.error)||m.error>Math.max(1.5,.0035*m.span)||m.worst>Math.max(3,.008*m.span))err('The dots do not fit a flat card. Check the labels and use a flat, uncropped target.')
 return m
}
function ray(cam,[x,y]){
 let d=[(x-cam.cx)/cam.f,(y-cam.cy)/cam.f,1]
 return unit(cam.axes.map(a=>dot(a,d)))
}
function planeAt(cam,p,z){
 let d=ray(cam,p)
 return plus(cam.pos,d,(z-cam.pos[2])/d[2])
}
function triangulate(cams,pts){
 let A=mat(3),b=[0,0,0],rays=cams.map((c,i)=>ray(c,pts[i])),max=0
 for(let k=0;k<cams.length;k++){
  let r=rays[k]
  for(let j=0;j<k;j++)max=Math.max(max,Math.acos(clamp(Math.abs(dot(r,rays[j]))))/D)
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   let a=(i===j?1:0)-r[i]*r[j]
   A[i][j]+=a;b[i]+=a*cams[k].pos[j]
  }
 }
 if(max<17)err('These views are too similar. Move the camera farther sideways, keeping the same facet visible.')
 let p=solve(A,b)
 return {p,errors:cams.map((c,i)=>dist(project(c,p),pts[i])),separation:max}
}
function triangulateFace(cams,points,quick=false){
 if(cams.length<2||points.length!==cams.length||points.some(a=>a.length!==3))err('Match the same three corners in every view.')
 let arr=points[0].map((p,i)=>triangulate(cams,points.map(a=>a[i])))
 let vertices=arr.map(t=>t.p)
 let errors=arr.flatMap(t=>t.errors),rms=Math.sqrt(mean(errors.map(t=>t*t)))
 let [a,b,c]=vertices,ab=sub(b,a),ac=sub(c,a),normal=cross(ab,ac)
 let maxSide=Math.max(dist(a,b),dist(a,c),dist(c,b)),alt=Math.hypot(...normal)/maxSide
 if(!(alt>.04))err('These three points nearly form a line. Pick more widely separated corners.')
 normal=unit(normal);if(normal[2]<0)normal=mul(normal,-1)
 let angle=Math.acos(clamp(normal[2]))/D
 let sep=Math.min(...arr.map(t=>t.separation))
 let pixelAlt=Math.min(...points.map(([a,b,c])=>Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))/Math.max(dist(a,b),dist(a,c),dist(b,c))))
 if(!quick){
  if(rms>Math.max(2.4,mean(cams.map(c=>c.span))*.0045)||Math.max(...errors)>Math.max(4.5,mean(cams.map(c=>c.span))*.009))err('The matched corners disagree. Check A, B and C on the same physical facet. Avoid moving reflections.')
  if(pixelAlt<12||alt/maxSide<.09)err('Facet too narrow in a view. Move closer or select a wider facet.')
  if(vertices.some(([x,y,z])=>z<-.12||z>17||Math.hypot(x,y)>14.4))err('A corner falls outside the capture space. Center the gem and verify each matching point.')
  if(cams.some(c=>dot(normal,sub(c.pos,a))<=0))err('This facet would face away from a camera. Recheck the same exposed surface in each view.')
 }
 return {vertices,angle,normal,rms,sep,pixelAlt,errors}
}
function evaluate(views,points,jitter=1.8,n=72){
 let cameras=views.map(v=>calibrate(v)),face=triangulateFace(cameras,points)
 let seed=1877,rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 let noise=()=>2*(rand()+rand()+rand()-1.5),angles=[]
 for(let i=0;i<n;i++){
  try{
   let cams=views.map((v,j)=>{
    let sigma=Math.max(.4,cameras[j].error*.85,v.manual?1.35:0)
    let dots=v.dots.map(p=>p.map(z=>z+noise()*sigma))
    return calibrate({...v,dots},noise()*.003*v.w,noise()*.003*v.h,true)
   })
   let q=points.map((a,j)=>a.map(p=>p.map(t=>t+noise()*Math.max(jitter,cameras[j].error))))
   let f=triangulateFace(cams,q,true)
   if(Number.isFinite(f.angle))angles.push(f.angle)
  }catch{}
 }
 if(angles.length<n*.8)err('Too sensitive to landmark placement. Fill more of the frame or improve the viewing angle.')
 angles.sort((a,b)=>a-b)
 let lo=Math.min(face.angle,angles[Math.floor(angles.length*.05)]),hi=Math.max(face.angle,angles[Math.floor(angles.length*.95)])
 if(hi-lo>14)err('Small changes in the marks move the slope by over 14°. Use a closer photograph or a larger facet.')
 return {...face,lo,hi,trials:angles.length}
}
function findDots(p,w,h){
 let hist=new Int32Array(256),Y=new Uint8Array(w*h),S=Math.min(w,h)
 for(let i=0;i<w*h;i++){let j=i*4,l=(p[j]+2*p[j+1]+p[j+2])>>2;Y[i]=l;hist[l]++}
 let sum=0,white=255
 while(white>0&&sum<w*h*.24)sum+=hist[white--]
 let threshold=Math.min(145,white*.55)
 let candidates=[],buf=new Int32Array(w*h)
 for(let i=0;i<w*h;i++){
  if(Y[i]>=threshold)continue
  Y[i]=255;buf[0]=i;let n=1,l=w,r=0,t=h,b=0,xsum=0,ysum=0
  for(let j=0;j<n;j++){
   let a=buf[j],x=a%w,y=a/w|0
   xsum+=x;ysum+=y
   if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
   for(let v of [a-1,a+1,a-w,a+w])if(Y[v]<threshold){buf[n++]=v;Y[v]=255}
  }
  let dx=r-l+1,dy=b-t+1,fill=n/(dx*dy),small=Math.min(dx,dy),big=Math.max(dx,dy)
  if(l<2||t<2||b>=h-2||r>=w-2||small<Math.max(5,S*.005)||big>S*.12||small/big<.32||fill<.48||fill>.91)continue
  candidates.push({x:xsum/n+.5,y:ysum/n+.5,r:Math.sqrt(n/Math.PI)})
 }
 let dots=candidates.sort((a,b)=>b.r-a.r).slice(0,34)
 if(dots.length<9)return {dots:[],candidates:dots}
 let len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),best=[],score=1e6
 function between(a,b,frac=.5,tol=.13){
  let x=a.x+(b.x-a.x)*frac,y=a.y+(b.y-a.y)*frac,r=len(a,b)*tol,ref=Math.sqrt(a.r*b.r),result=null
  for(let z of dots){
   if(z===a||z===b||z.r/ref<.48||z.r/ref>2.1)continue
   let d=Math.hypot(z.x-x,z.y-y)
   if(d<r){result=z;r=d}
  }
  return result
 }
 for(let a of dots)for(let b of dots){
  let L=len(a,b)
  if(L<S*.18||a.x>=b.x||Math.abs(a.y-b.y)>L*.64||L/a.r<12||L/a.r>64)continue
  let e=between(a,b,.2,.09),ab=between(a,b)
  if(!e||!ab||e===ab)continue
  for(let d of dots){
   if(d.y<=a.y||Math.abs(a.x-d.x)>.78*len(d,a)||len(a,d)<L*.36||len(a,d)>L*2.2)continue
   let da=between(d,a)
   if(!da)continue
   for(let c of dots){
    if(c.y<=b.y||c.x<=d.x||len(b,c)<.38*len(d,a)||len(b,c)>2*len(d,a))continue
    let bc=between(b,c),cd=between(c,d),set=[a,ab,b,bc,c,cd,d,da,e]
    if(!bc||!cd||new Set(set).size!==9)continue
    let pts=set.map(o=>[o.x,o.y])
    try{
     let f=H(pts,w,h,0,0),S0=Math.max(w,h),error=0
     for(let i=0;i<9;i++){
      let [x,y]=board[i].map(v=>v/14),k=S0/(1+f[6]*x+f[7]*y)
      error+=dist([(f[0]*x+f[1]*y+f[2])*k,(f[3]*x+f[4]*y+f[5])*k],pts[i])**2
     }
     let q=Math.sqrt(error/9)/L
     if(q<score&&q<.015){best=pts;score=q}
    }catch{}
   }
  }
 }
 return {dots:best,candidates:dots}
}
return {board,project,calibrate,ray,planeAt,triangulate,triangulateFace,evaluate,findDots,unit,cross,dot,sub,plus,mul,dist}
})()
if(typeof module!=='undefined')module.exports=Stereo
