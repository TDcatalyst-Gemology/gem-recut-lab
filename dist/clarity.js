'use strict'
// Display-only processing. Measurement routines and the original image never
// consume this output. Register adjacent frames only for stable local texture.
const Clarity=(()=>{
 const V=typeof Vision==='undefined'?require('./vision'):Vision
 const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
 const gray=d=>{
  let l=new Uint8Array(d.length/4)
  for(let i=0;i<l.length;i++)l[i]=(d[4*i]+2*d[4*i+1]+d[4*i+2])>>2
  return l
 }
 function at(p,w,x,y,k=0,stride=1){
  let a=x|0,b=y|0,dx=x-a,dy=y-b,j=stride*(a+w*b)+k,m=stride*w
  return ((1-dx)*p[j]+dx*p[j+stride])*(1-dy)+((1-dx)*p[j+m]+dx*p[j+stride+m])*dy
 }
 function align(a,b,w,h,f){
  let pts=[],step=Math.max(1,Math.floor(f.V/21)),D=Math.min(24,Math.floor(f.V*.23))
  for(let y=2;y<h-2;y+=step)for(let x=2;x<w-2;x+=step){
   if(!V.contains(f.poly,x,y))continue
   let j=y*w+x,dx=a[j+1]-a[j-1],dy=a[j+w]-a[j-w]
   if(Math.abs(dx)+Math.abs(dy)>19)pts.push([x,y,a[j],dx,dy])
  }
  if(pts.length<40)return null
  function error(dx,dy,jump=1){
   let v=0,n=0
   for(let j=0;j<pts.length;j+=jump){
    let p=pts[j],x=p[0]+dx,y=p[1]+dy
    n++
    if(x<=1||x>=w-2||y<=1||y>=h-2){v+=55;continue}
    let diff=Math.abs(p[2]-at(b,w,x,y))
    if(jump===1)diff+=.20*(Math.abs(p[3]-at(b,w,x+1,y)+at(b,w,x-1,y))+Math.abs(p[4]-at(b,w,x,y+1)+at(b,w,x,y-1)))
    v+=Math.min(55,diff)
   }
   return v/n
  }
  let xx=0,yy=0,err=Infinity
  for(let y=-D;y<=D;y+=2)for(let x=-D;x<=D;x+=2){
   let v=error(x,y,4)
   if(v<err){err=v;xx=x;yy=y}
  }
  // A very sharp detail can land between all the 2 px search positions.
  // Check the remaining integer translations before rejecting the pair.
  if(err>13)for(let y=-D;y<=D;y++)for(let x=-D;x<=D;x++){
   if((x+D)%2===0&&(y+D)%2===0)continue
   let v=error(x,y,4)
   if(v<err){err=v;xx=x;yy=y}
  }
  err=Infinity
  for(let step of [1,.5,.25]){
   let x=xx,y=yy
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    let v=error(x+i*step,y+j*step)
    if(v<err){err=v;xx=x+i*step;yy=y+j*step}
   }
  }
  if(err>16||Math.abs(xx)>D||Math.abs(yy)>D)return null
  return {dx:xx,dy:yy,err}
 }
 function blend(data,w,h,f,others){
  const ref=gray(data),accepted=[]
  for(let p of others){
   if(p.length!==data.length)continue
   let q=gray(p),r=align(ref,q,w,h,f)
   if(!r)continue
   let detail=V.quality(p,w,h,{...f,x:f.x+r.dx,y:f.y+r.dy,poly:f.poly.map(t=>[t[0]+r.dx,t[1]+r.dy])})
   if(detail.glare>Math.max(.07,f.glare+.02)||detail.focus<Math.max(.31,.8*f.focus))continue
   accepted.push({...r,p,q})
  }
  if(!accepted.length)return {used:0,data}
  let pixels=data.slice(),used=0,inside=0
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
   if(!V.contains(f.poly,x,y))continue
   let j=x+w*y,total=1.6,a=total*data[4*j],b=total*data[4*j+1],c=total*data[4*j+2]
   inside++
   for(let r of accepted){
    let X=x+r.dx,Y=y+r.dy
    if(X<2||Y<2||X>=w-3||Y>=h-3)continue
    let d=0
    for(let [u,v] of [[0,0],[0,1],[0,-1],[1,0],[-1,0]])d+=Math.abs(ref[j+u+v*w]-at(r.q,w,X+u,Y+v))
    let red=at(r.p,w,X,Y,0,4),green=at(r.p,w,X,Y,1,4),blue=at(r.p,w,X,Y,2,4)
    let diff=Math.max(Math.abs(red-data[4*j]),Math.abs(green-data[4*j+1]),Math.abs(blue-data[4*j+2]))
    if(diff>24||d>65)continue
    let weight=(1-d/71)*(1-diff/36)
    total+=weight;a+=weight*red;b+=weight*green;c+=weight*blue
   }
   if(total>1.84)used++
   pixels[4*j]=a/total;pixels[4*j+1]=b/total;pixels[4*j+2]=c/total
  }
  return used<inside*.20?{used:0,data}:{used:accepted.length,share:used/inside,data:pixels}
 }
 // Mild bilateral denoising of chroma, bounded unsharp luma. Catmull-Rom
 // interpolation is clamped to the two adjacent samples on each axis.
 function clean(p,w,h,strength=1){
  let out=p.slice(),l=gray(p)
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   let i=y*w+x,n=0,light=0,a=0,b=0,c=0,wide=0
   for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
    let j=i+u+w*v,delta=l[j]-l[i],g=(u===0?2:1)*(v===0?2:1),r=g/(1+delta*delta/245)
    wide+=g*l[j];n+=r;light+=r*l[j]
    a+=p[4*j]*r;b+=p[4*j+1]*r;c+=p[4*j+2]*r
   }
   let detail=l[i]-wide/16
   let sharp=clamp(detail*Math.min(1,Math.abs(detail)/6)*.68,-11,11)*strength
   let lift=l[i]-light/n
   for(let k=0;k<3;k++){
    let value=p[4*i+k],z=k===0?a:k===1?b:c
    out[4*i+k]=value+((z/n+lift*.56)-value)*.55*strength+sharp
   }
  }
  return out
 }
 function cubic(a,b,c,d,t){
  return clamp(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))),Math.min(b,c),Math.max(b,c))
 }
 function enlarge(p,w,h,W,H){
  let tmp=new Uint8ClampedArray(W*h*4),out=new Uint8ClampedArray(W*H*4)
  for(let y=0;y<h;y++)for(let x=0;x<W;x++){
   let u=clamp((x+.5)*w/W-.5,0,w-1),i=Math.floor(u),t=u-i,b=4*(y*w+i),a=i?b-4:b,c=i<w-1?b+4:b,d=i<w-2?c+4:c
   for(let k=0;k<4;k++)tmp[4*(y*W+x)+k]=cubic(p[a+k],p[b+k],p[c+k],p[d+k],t)
  }
  let step=W*4
  for(let y=0;y<H;y++){
   let v=clamp((y+.5)*h/H-.5,0,h-1),i=Math.floor(v),t=v-i,b=i*step,a=i?b-step:b,c=i<h-1?b+step:b,d=i<h-2?c+step:c
   for(let k=0;k<step;k++)out[y*step+k]=cubic(tmp[a+k],tmp[b+k],tmp[c+k],tmp[d+k],t)
  }
  return out
 }
 // Smooth along strongly oriented edges at 2× scale. Flat color, small glints
 // and corners retain the bounded bicubic result. This is a display filter.
 function along(p,w,h){
  let out=p.slice(),l=gray(p)
  for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
   let i=y*w+x,A=0,B=0,C=0
   for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
    let j=i+b*w+a,dx=l[j+1]-l[j-1],dy=l[j+w]-l[j-w]
    A+=dx*dx;B+=dx*dy;C+=dy*dy
   }
   if(A+C<1900)continue
   let coherence=Math.hypot(A-C,2*B)/(A+C)
   if(coherence<.62)continue
   let angle=Math.atan2(2*B,A-C)/2,tx=-1.4*Math.sin(angle),ty=1.4*Math.cos(angle)
   let weight=.37*(coherence-.62)/.38
   for(let k=0;k<3;k++){
    let v=p[4*i+k]
    out[4*i+k]=v+clamp(weight*(at(p,w,x+tx,y+ty,k,4)+at(p,w,x-tx,y-ty,k,4)-2*v),-8,8)
   }
  }
  return out
 }
 function finish(data,w,h,W,H){
  let d=clean(data,w,h)
  if(W>=2*w&&H>=2*h&&w*h<120000){
   d=along(enlarge(d,w,h,w*2,h*2),w*2,h*2);w*=2;h*=2
  }
  return w===W&&h===H?d:enlarge(d,w,h,W,H)
 }
 return {gray,align,blend,clean,enlarge,finish}
})()
if(typeof module!=='undefined')module.exports=Clarity
