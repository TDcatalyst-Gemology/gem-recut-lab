'use strict'
// Registration uses the outside edge so a changing reflection cannot drag the alignment.
const Tracker=(()=>{
 const V=typeof Vision==='undefined'?require('./vision'):Vision
 const N=V.N,clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
 function edges(f){
  let p=f.poly.map(([x,y])=>V.normalized(f,x,y))
  return Array.from({length:32},(_,i)=>{
   let a=i*Math.PI/16,c=Math.cos(a),s=Math.sin(a)
   let [u,v]=p.reduce((b,t)=>t[0]*c+t[1]*s>b[0]*c+b[1]*s?t:b)
   return {c,s,d:u*c+v*s}
  })
 }
 function align(anchor,f,reverse=false){
  let sr=anchor.L/anchor.V,tr=f.L/f.V,angle=f.angle-anchor.angle
  if(Math.abs(Math.log(sr/tr))>.2||f.V<20||f.glare>.16||f.focus<.26||f.fill<.48)return null
  if(Math.abs(Math.sin(angle))>.79&&sr>1.16)return null
  let flip=(Math.cos(angle)<0)!==reverse,expected=edges(anchor)
  let poly=f.poly.map(([x,y])=>{let [u,v]=V.normalized(f,x,y),a=u*tr,b=v;return flip?[-a,-b]:[a,b]})
  function loss([x,y,a,k,z]){
   let c=Math.cos(a),s=Math.sin(a),sum=0
   for(let e of expected){
    let A=e.c*c/(tr*k)-e.s*s/z,B=e.c*s/(tr*k)+e.s*c/z,r=-Infinity
    for(let p of poly)r=Math.max(r,A*(p[0]-x)+B*(p[1]-y))
    sum+=(r-e.d)**2
   }
   return sum/expected.length+.14*(x*x+y*y+(k-1)**2+(z-1)**2)+.035*a*a
  }
  let v=[0,0,0,1,1],err=loss(v),step=[.04,.04,.05,.03,.03]
  for(let j=0;j<6;j++){
   for(let i=0;i<5;i++)for(let s of [-1,1]){
    let w=v.slice(),b=i<3?0:1
    w[i]=b+clamp(w[i]-b+s*step[i],-.12,.12)
    let t=loss(w);if(t<err){v=w;err=t}
   }
   if(j%2)step=step.map(k=>k*.48)
  }
  let [x,y,a,k,z]=v,theta=f.angle+(flip?Math.PI:0)
  let [cx,cy]=V.local({...f,angle:theta},x/tr,y)
  return {...f,x:cx,y:cy,angle:theta+a,L:f.L*k,V:f.V*z,fitError:Math.sqrt(err),flip}
 }
 function map(f,data,w,h){
  let m=V.evidence(data,w,h,f),raw=m.mask.slice()
  // One-cell majority over neighbors suppresses isolated colored specks.
  for(let i=0;i<N*N;i++){
   if(!m.cells[i]||raw[i]===3)continue
   let votes=[0,0,0,0]
   for(let j of [0,1,-1,N,-N,-N-1,-N+1,N-1,N+1])if(m.cells[i+j])votes[raw[i+j]]++
   if(votes[1]>=5)m.mask[i]=1
   else if(votes[2]>=5)m.mask[i]=2
   else if(votes[raw[i]]<3)m.mask[i]=0
  }
  return m
 }
 function summary(rows){
  let cells=[],mask=[],valid=0
  for(let j=0;j<N*N;j++){
   let v=[0,0,0,0]
   for(let r of rows)if(r.map.cells[j])v[r.map.mask[j]]++
   let count=v[0]+v[1]+v[2],min=Math.max(3,Math.ceil(rows.length*.6))
   let good=count>=min,pt={p:v[1]/(count||1),d:v[2]/(count||1),g:v[3],count,good}
   if(good)valid++
   cells.push(pt);mask.push(!good?0:pt.p>=.67?1:pt.d>=.67?2:pt.p+pt.d>=.3?4:0)
  }
  return {cells,mask,valid}
 }
 function around(u,v,r=.16){
  let q=[]
  for(let j=0;j<N*N;j++){
   let x=(j%N+.5)*2/N-1,y=((j/N|0)+.5)*2/N-1
   if(Math.hypot(u-x,v-y)<r)q.push(j)
  }
  return q
 }
 function assess(rows,region,kind=1,reference=-1){
  const frames=rows.map(r=>{
   let count=0,n=0,glare=0
   for(let j of region)if(r.map.cells[j]){
    if(r.map.mask[j]===3){glare++;continue}
    n++
    if(r.map.mask[j]===kind)count++
   }
   return {n,glare,share:count/(n||1),ok:n>=Math.max(6,.6*region.length)}
  })
  let good=frames.filter((f,i)=>i!==reference&&f.ok)
  let n=good.length,repeat=good.filter(f=>f.share>=.4).length
  let status=n<3?'insufficient':repeat/n>=2/3?'repeats':repeat?'changes':'weak'
  return {frames,n,repeat,status,counts:[.3,.4,.5,.6].map(th=>good.filter(f=>f.share>=th).length)}
 }
 function sensitivity(rows,region,kind,reference){
  // Move the selected area one grid cell in each compass direction.
  // Report possible changes in the repeat count among comparable views.
  const base=assess(rows,region,kind,reference)
  const values=base.frames.map(f=>f.ok?[f.share]:[])
  for(let a of [-1,0,1])for(let b of [-1,0,1]){
   if(a===0&&b===0)continue
   let trial=region.map(j=>(j%N+a<0||j%N+a>=N)?-1:j+a+b*N)
   assess(rows,trial,kind,reference).frames.forEach((v,j)=>{
    if(j!==reference&&base.frames[j].ok&&v.ok)values[j].push(v.share)
   })
  }
  let frames=values.map((v,i)=>i===reference||!v.length?null:{lo:Math.min(...v),hi:Math.max(...v),trials:v.length})
  return {frames,lo:frames.filter(v=>v&&v.lo>=.4).length,hi:frames.filter(v=>v&&v.hi>=.4).length,n:base.n}
 }
 function halves(rows,region,kind,reference){
  let lo=Math.min(...region.map(i=>i%N)),hi=Math.max(...region.map(i=>i%N)),split=Math.ceil((lo+hi)/2)
  if(hi-lo<6)return null
  let rs=[region.filter(j=>j%N<split),region.filter(j=>j%N>=split)]
  if(rs.some(r=>r.length<10))return null
  let [left,right]=rs.map(r=>assess(rows,r,kind,reference))
  let valid=left.frames.map((a,i)=>[a,right.frames[i],i]).filter(([a,b,i])=>i!==reference&&a.ok&&b.ok)
  if(valid.length<3)return null
  let mean=j=>valid.reduce((v,r)=>v+r[j].share/valid.length,0)
  return {left:mean(0),right:mean(1),n:valid.length,split}
 }
 return {align,map,summary,around,assess,halves,sensitivity}
})()
if(typeof module!=='undefined')module.exports=Tracker
