'use strict'
const assert=require('node:assert/strict')
const O=require('../dist/optics'),T=require('../dist/twin')
const common={depth:.41,g:.035,crown:.15,table:.55,rgb:[40,130,170]}
const a=O.mesh({...common,k:1.42,shape:'Oval',style:'Split',ri:1.577})
const b=O.mesh({...common,k:1.39,shape:'Emerald',style:'Steps',ri:1.76})
const p=[.09,.34],meshes=[a,b]
function pair(tilt){
 const view=T.pairedScene(meshes,340,255,tilt)
 return meshes.map(m=>T.hit(m,view,p))
}
assert.deepEqual(pair(0).map(h=>h.r.how),[1,1])
const hits=pair(5)
assert.deepEqual(hits.map(h=>h.r.how),[1,0])
assert.deepEqual(hits.map(h=>h.r.i),[0,2])
const events=hits.map((h,i)=>T.firstFacet(meshes[i],h))
assert.deepEqual(events.map(t=>t.reflect),[false,true])
assert.deepEqual(events.map(t=>t.inc.toFixed(1)),['34.0','37.3'])
assert.deepEqual(events.map(t=>t.critical.toFixed(1)),['39.4','34.6'])
assert.equal(T.firstFacet(a,null),null)
const sweep=T.sweep(meshes,p)
for(let i=0;i<25;i++){
 pair(i-12).forEach((h,j)=>{
  assert.equal(h.r.how,sweep.rows[j][i])
  const f=T.firstFacet(meshes[j],h)
  assert.equal(f.reflect,f.inc>f.critical)
 })
}
for(const [shape,k] of Object.entries(O.designs)){
 const m=O.mesh({...common,shape,k,style:'Steps',ri:1.76})
 const v=T.pairedScene([a,m],400,300,12)
 assert(T.surface(m,p),shape)
 for(const model of [a,m])for(const pt of model.p){
  const [x,y]=O.project(pt,v.cam)
  assert(Math.abs(x)<v.w*v.bound/2&&Math.abs(y)<v.h*v.bound/2,shape)
 }
}
console.log('Garnet and aquamarine paths, reflection angles and shared framing passed.')
// Hold the viewing angle and materials constant while varying only the spot.
const amethyst={...common,shape:'Emerald',k:1.34,style:'Steps',ri:1.544,rgb:[156,104,211]}
const ref=require('../dist/match').choose(amethyst).best.s
const am=[O.mesh(amethyst),O.mesh(ref)],start=[.24,.11],face=T.pairedScene(am,400,300,0)
assert.deepEqual(am.map(m=>T.description(T.hit(m,face,start))),['Bottom · 0 bounces','Top · 2 bounces'])
const next=T.alternate(am,face,start)
assert.equal(T.hit(am[0],face,next).r.how,0)
assert.deepEqual(start,[.24,.11])
for(const [shape,k] of Object.entries(O.designs)){
 const m=O.mesh({...common,shape,k,style:'Split',ri:1.577}),both=[m,am[0]]
 for(const angle of [-12,0,12]){
  const view=T.pairedScene(both,320,240,angle),prior=[]
  let point=start
  for(let i=0;i<5;i++){
   const candidate=T.alternate(both,view,point,prior)
   assert(candidate&&Math.hypot(candidate[0]-point[0],candidate[1]-point[1])>=.25,shape)
   assert(both.every(v=>T.hit(v,view,candidate)?.r.how<3),shape)
   prior.push(point);point=candidate
  }
 }
}
console.log('Amethyst reference and alternate paths passed on all outline families.')
