'use strict'
// Alternating background test, using two moving-background patches and two
// fixed paper patches. Work in camera luma units, never absolute transmittance.
const Background=(()=>{
 const V=typeof Vision==='undefined'?require('./vision'):Vision
 const O=typeof Optics==='undefined'?require('./optics'):Optics
 const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
 const median=v=>v.length?v.slice().sort((a,b)=>a-b)[Math.floor(v.length/2)]:0
 function gray(rgba){
  let out=new Uint8Array(rgba.length/4)
  for(let i=0,j=0;i<rgba.length;i+=4)out[j++]=(rgba[i]+2*rgba[i+1]+rgba[i+2]+2)>>2
  return out
 }
 function box(poly){
  let x=poly.map(p=>p[0]),y=poly.map(p=>p[1])
  let l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),b=Math.max(...y)
  return {x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t,l,r,t,b}
 }
 function guides(poly,w,h){
  let b=box(poly),r=Math.max(2,Math.round(Math.min(w,h)*.018))
  let points=[[b.x,b.t-r*2.7],[b.x,b.b+r*2.7],[w*.085,b.y],[w*.915,b.y]]
  return {points,r,ok:b.l>points[2][0]+r*1.8&&b.r<points[3][0]-r*1.8&&points[0][1]>r*1.5&&points[1][1]<h-r*1.5}
 }
 function square(p,w,x,y,r){
  let values=[]
  for(let j=Math.round(y)-r;j<=Math.round(y)+r;j++)
   for(let i=Math.round(x)-r;i<=Math.round(x)+r;i++)values.push(p[j*w+i])
  return median(values)
 }
 function state(f,w,guide){
  let [a,b,c,d]=guide.points.map(([x,y])=>square(f.y,w,x,y,guide.r))
  let base=(c+d)/2,bg=(a+b)/2,norm=bg/Math.max(base,1)
  let bad=base<82||Math.max(c,d)>251||Math.abs(c-d)>52||Math.abs(a-b)>Math.max(28,.23*base)
  return {a,b,c,d,base,bg,norm,bad,mode:bad?0:norm>.76?1:norm<.48?-1:0}
 }
 function pick(states,clip){
  let runs=[]
  for(let [i,x] of states.entries()){
   if(!x.mode)continue
   let q=runs.at(-1)
   if(q&&q.mode===x.mode&&i-q.ids.at(-1)<=2)q.ids.push(i)
   else runs.push({mode:x.mode,ids:[i]})
  }
  let rows=[]
  for(let q of runs.filter(q=>!clip||q.ids.length>=2)){
   let last=rows.at(-1)
   if(last?.mode===q.mode){if(last.ids.length<q.ids.length)last.ids=q.ids;continue}
   rows.push(q)
  }
  while(rows.length&&rows[0].mode!==1)rows.shift()
  if(rows.at(-1)?.mode===-1)rows.pop()
  return rows.slice(0,5).map(row=>{
   let target=median(row.ids.map(i=>states[i].norm))
   let scores=row.ids.map((i,j)=>Math.abs(states[i].norm-target)+.018*Math.abs(j-(row.ids.length-1)/2))
   return row.ids[scores.indexOf(Math.min(...scores))]
  })
 }
 function trial(frames,poly,clip=false){
  let {w,h}=frames[0],g=guides(poly,w,h),b=box(poly)
  if(Math.min(b.w,b.h)<34)throw Error('The outline spans too few pixels. Move closer and refocus.')
  if(!g.ok)throw Error('Leave room above, below and on both sides of the stone for the four reference circles.')
  if(frames.some(f=>f.w!==w||f.h!==h))throw Error('All views must have the same framing and orientation.')
  let states=frames.map(f=>state(f,w,g)),ids=pick(states,clip)
  if(ids.length<3)throw Error('No complete white, black, white sequence. Keep both gold circles over the moving paper and both mint circles on stationary white paper. Hold each color for a second.')
  let fs=ids.map(i=>frames[i]),s=ids.map(i=>states[i]),side=median(s.map(t=>t.base))
  if(s.some(t=>Math.abs(t.base-side)>side*.085||Math.abs(t.c-s[0].c)>24||Math.abs(t.d-s[0].d)>24))
    throw Error('The side references changed. Lock exposure, keep the light fixed and leave both mint circles on the same white paper.')
  let weights=s.map(t=>side/t.base),paper=s.map((t,i)=>t.bg*weights[i])
  let swings=[]
  for(let j=1;j<s.length;j+=2)swings.push(Math.min(paper[j-1],paper[j+1])-paper[j])
  if(Math.min(...swings)<70||Math.abs(Math.max(...paper.filter((_,i)=>i%2===0))-Math.min(...paper.filter((_,i)=>i%2===0)))>27)
   throw Error('The card change was weak or the white returns disagree. Use matte black and white paper under even light.')
  let region=new Uint8Array(w*h),ok=new Uint8Array(w*h),flag=new Uint8Array(w*h),response=new Float32Array(w*h)
  let movement=0,n=0,usable=0,diffs=[],detail=0
  const inner=(x,y)=>V.contains(poly,b.x+(x-b.x)*1.16,b.y+(y-b.y)*1.16)
  const pix=(z,j)=> (4*z[j]+z[j-w]+z[j+w]+z[j-1]+z[j+1])/8
  let first=fs[0].y
  for(let y=Math.ceil(b.t)+2;y<b.b-2;y++)for(let x=Math.ceil(b.l)+2;x<b.r-2;x++){
   if(!inner(x,y))continue
   let j=y*w+x;region[j]=1;n++
   let values=fs.map((f,i)=>pix(f.y,j)*weights[i])
   let whites=values.filter((_,i)=>i%2===0),drift=Math.max(...whites)-Math.min(...whites)
   diffs.push(drift)
   detail+=Math.abs(first[j-1]-first[j+1])+Math.abs(first[j-w]-first[j+w])
   if(drift>26)movement++
   if(fs.some(f=>f.y[j]>=245)||drift>25||Math.min(...whites)<19)continue
   ok[j]=1;usable++
   let effect=Infinity
   for(let k=1;k<values.length;k+=2){
    let delta=Math.min(values[k-1],values[k+1])-values[k]
    let amount=delta/swings[(k-1)/2]
    effect=Math.min(effect,amount)
    if(delta<Math.max(18,drift*2.2+8))effect=0
   }
   response[j]=clamp(effect,0,1)
   if(effect>=.16)flag[j]=1
  }
  if(n<200)throw Error('Trace a larger outline around the whole gem.')
  if(movement/n>.18||median(diffs)>14)throw Error('The white views differ too much. Keep the stone and camera completely still and move only the paper.')
  if(usable<.6*n)throw Error('Too much glare, deep shadow or movement. Retake in softer light.')
  let mask=new Uint8Array(w*h),hits=0,core=0,validCore=0
  for(let j=0;j<mask.length;j++)if(ok[j]){
   let v=0
   for(let z of [0,-1,1,-w,w,-w-1,-w+1,w-1,w+1])v+=flag[j+z]
   if(v>=6){mask[j]=1;hits++}
   if(((j%w-b.x)/b.w)**2+(((j/w|0)-b.y)/b.h)**2<.2**2){validCore++;core+=mask[j]}
  }
  if(usable&&hits/usable>.86)throw Error('Almost the entire outline changed. Check for a missed outline, moving shadow or light passing around the stone. Try a narrower stripe.')
  return {w,h,mask,region,ok,response,ids,states,g,share:hits/usable,central:validCore>65?core/validCore:null,usable:usable/n,
   swing:Math.min(...swings),rounds:swings.length,drift:median(diffs),detail:detail/n}
 }
 // Trace parallel viewing rays backwards to an opaque plane in air below
 // the pavilion. The modeled stripe is finite, so exits below can miss it.
 function field(s,tilt=0,w=320,h=238){
  let m=O.mesh(s),cam=O.camera(0,tilt),e=O.extent(m,cam)
  let pitch=Math.max(2*e.w/(w*.47),2*e.h/(h*.59)),z=-m.depth-.22
  let base=new Uint8ClampedArray(w*h*4),through=new Float32Array(w*h),hitX=new Float32Array(w*h).fill(Infinity)
  let half=pitch*w*.32,poly=V.hull(m.p.map(p=>{let [a,b]=O.project(p,cam);return [w/2+a/pitch,h/2-b/pitch]}))
  let count=0,down=0,paper=0,bottom=new Uint8Array(w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let j=x+y*w,u=(x+.502-w/2)*pitch,v=(h/2-y-.497)*pitch,r=O.probe(m,cam,u,v)
   let c
   if(!r){
    c=[235,237,234];hitX[j]=u;through[j]=1
   }else{
    count++
    c=O.shade(r,s.rgb,[.74,.673],'gem')
    if(r.how===1){down++;bottom[j]=1}
    if(r.exit&&r.dir[2]<-.0001){
     let distance=(z-r.exit[2])/r.dir[2],a=r.exit[0]+distance*r.dir[0]
     hitX[j]=a
     if(Math.abs(a)<half)paper++
     through[j]=.73
     c=c.map((v,i)=>Math.min(237,v*.39+(.29+.71*s.rgb[i]/255)*151))
    }
   }
   base.set([...c,255],4*j)
  }
  return {base,w,h,through,hitX,bottom,half,pitch,poly,down:down/count,paper:paper/count}
 }
 function frame(field,center=0,stripe=false){
  let {base,w,h,through,hitX,half,pitch}=field,p=base.slice()
  for(let i=0;i<w*h;i++){
   if(!through[i])continue
   let a=hitX[i],d=stripe?Math.abs(a-center*pitch*w*.45)-pitch*w*.034:Math.abs(a)-half
   if(d>pitch)continue
   let strength=clamp(.5-d/pitch,0,1)*through[i]
   for(let k=0;k<3;k++)p[4*i+k]=p[4*i+k]*(1-strength)+strength*25
  }
  return p
 }
 return {box,guides,state,pick,gray,trial,field,frame}
})()
if(typeof module!=='undefined')module.exports=Background
