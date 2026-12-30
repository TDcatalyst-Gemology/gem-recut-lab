const O=require('../dist/optics'),V=require('../dist/vision'),assert=require('node:assert/strict')
const base={shape:'Oval',k:1.42,ri:1.577,rgb:[42,156,222],depth:.41,g:.035,crown:.15,table:.55,style:'Split'}
let n=0
for(let [shape,k] of Object.entries(O.designs))for(let style of ['Split','Single','Steps']){
 const s={...base,shape,k,style},m=O.mesh(s)
 assert(m.volume>0)
 let directions=new Map()
 for(let {i,j,k} of m.f)for(let [a,b] of [[i,j],[j,k],[k,i]]){
 let key=[Math.min(a,b),Math.max(a,b)].join()
 directions.set(key,(directions.get(key)||0)+Math.sign(b-a))
 }
 assert([...directions.values()].every(x=>x===0),shape+' open seam')
 if(!m.heart){
 assert(O.fit(m,m).volume>.99999)
 for(let alt of ['Single','Steps','Split']){
 let q=O.mesh({...s,style:alt,depth:.47}),fit=O.fit(m,q)
 assert(fit.volume>.001&&fit.volume<=1)
 for(let p of q.p)for(let f of m.planes)assert(fit.scale*O.dot(p,f.n)+fit.offset*f.n[2]<=f.d+1e-6)
 }
 }
 let stats=O.metrics(m,12)
 assert(stats.miss<.12,shape+' too many lost rays')
 for(let row of stats.rows)assert(Math.abs(1-row.top-row.bottom-row.rim-row.miss)<1e-8)
 n++
}
let a=O.mesh({...base,style:'Single',shape:'Round',k:1,depth:.25})
let leak=O.probe(a,O.camera(),.15,.02,true)
assert.equal(leak.how,1);assert.equal(leak.i,0)
let ok=O.probe(O.mesh({...a.s,depth:.45}),O.camera(),.15,.02,true)
assert(ok.i>0)
console.log(n+' closed meshes · facet containment, ray accounting, Snell threshold and fit tests passed')
let p=new Uint8ClampedArray(200*200*4),blur=p.slice(),f=V.ellipse(100,100,150,120)
for(let y=0;y<200;y++)for(let x=0;x<200;x++){
 let v=((x>>3)+(y>>3))%2?200:60
 for(let j=0;j<3;j++)p[(x+y*200)*4+j]=v
}
for(let y=4;y<196;y++)for(let x=4;x<196;x++){
 let v=0
 for(let b=y-4;b<=y+4;b++)for(let a=x-4;a<=x+4;a++)v+=p[(a+b*200)*4]/81
 for(let j=0;j<3;j++)blur[(x+y*200)*4+j]=v
}
let score=t=>V.quality(t,200,200,f).score
assert(score(p)>score(blur));let detail=score(blur)
for(let y=0;y<200;y++)for(let x=0;x<200;x++)if(x<22||x>178||y<35||y>165)blur[(x+y*200)*4]=250
assert.equal(detail,score(blur))
console.log('Sharp image ranked above blurred equivalent. External border ignored.')
let noise=new Uint8ClampedArray(p.length),seed=518
for(let j=0;j<noise.length;j+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise.fill(70+seed%105,j,j+3)}
assert(score(p)>score(noise))
const make=(V,focus,score,time,glare=0)=>({L:V*1.42,V,focus,score,time,glare})
let choices=[make(45,.9,80,1),make(150,.35,56,2),make(65,.77,69,3),make(48,.99,75,4),make(80,.89,60,5,.12)]
assert.deepEqual(V.shortlist(choices).map(t=>t.time),[1,4,3])
assert.equal(V.shortlist([choices[1]]).length,1)
assert.equal(V.shortlist([]).length,0)
console.log('Filtered larger blur, clipped highlights and noise. Preserved sharp and large alternatives.')
