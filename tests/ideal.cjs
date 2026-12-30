const assert=require('node:assert/strict'),O=require('../dist/optics'),M=require('../dist/match'),T=require('../dist/twin')
const aqua={shape:'Oval',k:1.468375699,depth:.41,g:.035,table:.55,style:'Split',ri:1.577,rgb:[72,95,162],crown:.15}
const input=JSON.stringify(aqua),trial=M.choose(aqua)
assert.equal(input,JSON.stringify(aqua))
assert(trial.best.score>=trial.start.score)
assert(trial.best.stats.center<trial.start.stats.center)
for(let k of ['shape','k','ri','rgb','style','g'])assert.deepEqual(trial.best.s[k],aqua[k])
assert.deepEqual(M.choose(trial.best.s).best.s,trial.best.s)
let count=0,miss=0,visible=0
for(const [shape,k] of Object.entries(O.designs))for(const style of ['Single','Split','Steps']){
 const s={...aqua,shape,k,style},m=O.mesh(s)
 for(const angle of [-12,0,9]){
  const v=T.scene(m,80,60,angle),{cam,w,h,bound}=v
  const p=[.32,-.07],hit=T.hit(m,v,p)
  assert(hit,shape)
  let pos=T.pick(m,v,hit.x,hit.y)
  assert(Math.max(...p.map((x,i)=>Math.abs(x-pos[i])))<1e-5)
  const f=M.frame(m,cam,w,h,bound)
  let diff=0
  // Cross-check the fast moving renderer against the independent per-ray tracer.
  for(let y=1;y<h;y+=2)for(let x=0;x<w;x+=2){
   const r=O.probe(m,cam,(x+.5-w/2)*bound,(h/2-y-.5)*bound)
   if(r)visible++
   const index=y*w+x
   assert.equal(f.bytes[index*4+3],f.path[index]?255:0)
   if(f.path[index]!== (r?r.how+1:0))diff++
   count++
  }
  if(diff>2)console.log(shape,style,angle,diff)
  miss+=diff
 }
}
console.log({count,visible,miss})
assert(miss/visible<.0005)
const models=[aqua,trial.best.s],m=O.mesh(aqua),scene=T.scene(m,200,150,5)
const a=M.pair({...scene,models}),b=M.pair({...scene,models,spin:87})
for(let i=0;i<2;i++){
 assert.deepEqual(a[i].path,b[i].path)
 assert.notDeepEqual(a[i].bytes,b[i].bytes)
}
assert.notDeepEqual(a[0].path,a[1].path)
const real=[{time:1},{time:undefined}]
assert.deepEqual(T.samples({frames:real,pick:1}),[real[1]])
console.log('Matched design, angle tracking, changing light and still frames passed.')
