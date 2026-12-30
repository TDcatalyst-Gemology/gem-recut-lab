'use strict'
const assert=require('node:assert/strict')
const S=require('../dist/calibration'),V=require('../dist/vision'),O=require('../dist/optics'),R=require('../dist/reference'),H=require('../dist/solid'),T=require('../dist/tracking')
const s={shape:'Emerald',style:'Single',ri:1.577,k:1.34,depth:.41,crown:.15,table:.55,g:.035}
const truth=[.3,.7,2.19,8.5,1.36,.46,.165]
const vs=H.placed(s,truth)
let views=Array.from({length:6},(_,i)=>{
 let a=i*Math.PI/3,cam=R.camera([Math.cos(a)*35,Math.sin(a)*35,40])
 return {cam,poly:V.hull(vs.map(p=>S.project(cam,p)))}
})
let h=H.hull(views),f=H.infer(s,h)
assert(h.coverage.every(t=>t>.998))
assert(h.volume>=O.mesh({...s,k:1.36,crown:.165,depth:.46}).volume*(8.5/2)**3-.001)
assert(!f.usable,'Hidden tips must not create fictitious certainty')
assert(f.residual<.01)
assert(f.depthRange[1]-f.depthRange[0]>.3)
assert.throws(()=>H.hull([views[0],views[0]]),/close/)
assert.throws(()=>H.hull([views[1]]),/two/)
for(let v of views)v.tip=S.project(v.cam,vs.at(-1))
let marked=H.hull(views),solution=H.infer(s,marked)
console.log('Synthetic six views. Depth intervals',f.depthRange,solution.depthRange,'estimated width',solution.v[3])
assert(Math.abs(marked.tip.height-(.46+.165+s.g)*8.5)<1e-5)
assert(solution.depthRange[0]<.46&&solution.depthRange[1]>.46)
assert(solution.usable&&Math.abs(solution.v[3]-8.5)<.2&&Math.abs(solution.v[5]-.46)<.04)
assert.equal(H.infer({...s,shape:'Heart'},marked),null)
let wrong=structuredClone(views);wrong[2].tip[0]+=80
assert.throws(()=>H.hull(wrong),/disagree/)
let frame={x:140,y:120,L:160,V:118,angle:0,glare:0,focus:.72,fill:.72}
frame.poly=Array.from({length:56},(_,i)=>V.local(frame,Math.cos(i*Math.PI/28),Math.sin(i*Math.PI/28)))
let flip={...frame,angle:Math.PI}
assert(T.align(frame,flip).flip)
assert(Math.abs(T.align(frame,flip).fitError)<1e-5)
for(let o of [{glare:.2},{focus:.1},{V:45},{fill:.1},{angle:Math.PI/2}])assert.equal(T.align(frame,{...frame,...o}),null)
let q=T.around(0,0,.5),raw=q.map(j=>j%V.N<26?1:0)
const entry=fn=>{let mask=[],cells=[];q.forEach((j,i)=>{mask[j]=fn(i);cells[j]=true});return {map:{mask,cells}}}
let rows=[entry(()=>1),entry(i=>raw[i]),entry(i=>raw[i]),entry(()=>2),entry(()=>3)]
let m=T.assess(rows,q,1,0)
let drift=T.sensitivity(rows,q,1,0)
assert(drift.lo<=m.repeat&&drift.hi>=m.repeat)
assert.equal(drift.frames[0],null)
assert.equal(drift.frames.at(-1),null)
assert.equal(H.hull([views[0],views[1],views[0]]).distinct,2)
assert.equal(m.n,3);assert.equal(m.repeat,2);assert.equal(m.status,'repeats');assert(!m.frames.at(-1).ok)
assert.equal(T.assess(rows,q,2,0).repeat,1)
let split=T.halves(rows,q,1,0)
assert.equal(split.right,0);assert.equal(split.left,2/3)
assert.equal(T.summary(rows).valid,q.length)
assert.equal(T.assess(rows.slice(0,3),q,1,0).status,'insufficient')
let p=0,list=O.search({...s,shape:'Oval'},v=>{assert(v>=p);p=v})
assert.equal(p,1)
assert.equal(list.filter(c=>c.current).length,1);assert.equal(list.length,27)
for(let c of list){
 assert.equal(c.stats.rows.length,5)
 assert.equal(c.cases.length,9)
 assert(c.cases.every(x=>x.volume>0&&x.volume<=1&&Number.isFinite(x.gain)&&Number.isFinite(x.worst)))
 let b=c.cases.find(t=>t.startStyle===s.style&&t.startDepth===s.depth)
 assert(Math.abs(c.fit.volume-b.volume)<.00001)
 assert(Math.abs(c.stats.sky-list.find(t=>t.current).stats.sky-b.gain)<1e-7)
}
console.log('Scan, rejection, glare, reference exclusion, left/right split and 27 × 9 comparison checks passed.')
const P=require('../dist/portable')
let dot=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR2kAAAAASUVORK5CYII=','base64')
assert.equal(P.extract(dot),null)
const book={gemrecut:1,stones:[{title:'Émeraude',frames:[]}],replay:{area:[17,18,19]}}
let saved=P.pack(dot,book)
assert.deepEqual(JSON.parse(P.extract(saved)),book)
assert.throws(()=>P.extract(saved.slice(0,-21)),/Incomplete/)
saved[saved.length-18]^=1
assert.throws(()=>P.extract(saved),/damaged/)
console.log('PNG replay metadata preserved. Truncation and corruption rejected.')
let area={points:q.map(i=>[(i%52+.5)/26-1,((i/52|0)+.5)/26-1])}
let oval={...s,shape:'Oval',style:'Split'}
let projected=O.search(oval,null,null,area),base=projected.find(t=>t.current)
assert.equal(base.local.length,q.length)
for(let c of projected){
 let x=c.cases.find(t=>t.startStyle===oval.style&&t.startDepth===oval.depth)
 let expected=O.patchChange(base.local,c.local)
 assert(Math.abs(expected.gain-x.patch)<1e-10)
}
assert.equal(O.patchChange(Array(50).fill(-1),Array(50).fill(0)),null)
console.log('Paired vertical ray accounting checked on every candidate.')
