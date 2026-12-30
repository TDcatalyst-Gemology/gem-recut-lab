'use strict'
const assert=require('node:assert/strict')
const O=require('../dist/optics'),V=require('../dist/vision'),E=require('../dist/estimate'),C=require('../dist/clarity'),B=require('../dist/background')
const reference={shape:'Oval',k:1.47,ri:1.577,depth:.41,style:'Split',g:.035,crown:.15,table:.55,rgb:[72,95,162]}
const near=(x,y,epsilon=1e-6)=>assert(Math.abs(x-y)<epsilon,x+' ≠ '+y)
let w=78,h=74,n=w*h*4,uniform=new Uint8ClampedArray(n).fill(97)
assert(C.finish(uniform,w,h,4*w,4*h).every(v=>v===97))
function testFrame(dx=0,dy=0,size=2){
 let p=new Uint8ClampedArray(n)
 for(let i=0;i<w*h;i++){
  let x=Math.floor((i%w-dx)/size),y=Math.floor(((i/w|0)-dy)/size),z=45+((x*7+y*11+x*y)%126)
  p.set([z,z+15,z+37,255],4*i)
 }
 return p
}
let base=testFrame(),copy=base.slice(),f=V.ellipse(w/2,h/2,57,43)
Object.assign(f,V.quality(base,w,h,f))
assert(!C.blend(base,w,h,f,[uniform]).used)
let shifted=testFrame(2,-1),pos=C.align(C.gray(base),C.gray(shifted),w,h,f)
near(pos.dx,2,.25);near(pos.dy,-1,.25)
let fine=testFrame(0,0,1),fineShift=testFrame(2,-1,1)
let exact=C.align(C.gray(fine),C.gray(fineShift),w,h,f)
near(exact.dx,2);near(exact.dy,-1)
assert(!C.blend(fine,w,h,f,[fineShift]).used,'aligned noise must still fail focus')
let composite=C.blend(base,w,h,f,[shifted,uniform])
assert.equal(composite.used,1);assert(composite.share>.9);assert.deepEqual(base,copy)
let views=[35,43].map(slope=>{
 let s={...reference,depth:Math.tan(slope*O.D)/2}
 let field=B.field(s),dark=B.frame(field)
 let seq=[field.base,dark,field.base,dark,field.base].map(x=>({w:field.w,h:field.h,y:B.gray(x)}))
 assert.throws(()=>B.trial([seq[0],seq[0],seq[0]],field.poly))
 let observation=B.trial(seq,field.poly)
 assert.equal(observation.rounds,2)
 assert(field.down>field.paper)
 return observation
})
assert(views[0].central>.9&&views[1].central<.1)
const m=O.mesh(reference),main=O.probe(m,O.camera(),.23,.04,true)
assert(main.exit&&main.exitFres>0)
near(main.fres,((m.ri-1)/(m.ri+1))**2)
let scene=back=>O.render(m,O.camera(),83,63,.05,'gem',27,4,back)
let face=scene(1),stripe=scene(2)
assert.deepEqual(face.counts,stripe.counts)
assert.notDeepEqual(face.bytes,stripe.bytes)
assert(face.bytes.some((b,k)=>k%4===3&&b>0&&b<255))
let cases=0
for(let mat of Object.keys(E.profiles))for(let currency of Object.keys(E.fx))for(let [shape,k] of Object.entries(O.designs)){
 let q=E.calculate({mat,prices:{currency}},{...reference,shape,k})
 assert(q.delta<0&&q.source.includes('example')&&q.weight===1&&q.after===.8)
 near(q.rate,q.start);near(q.breakeven*q.after-q.cost,q.keep)
 cases++
}
const a={mat:'Aquamarine',width:6,prices:{currency:'USD',sampleWeight:.3}}
let value=(c=null)=>E.calculate(a,reference,c)
near(value().weight,m.volume*27*2.72/200)
a.sweepUse={width:5};near(value().weight,m.volume*15.625*2.72/200)
a.ring=true;near(value().weight,.3)
a.prices={currency:'USD',weight:2,keep:100,cost:0,extra:0,rate:62.5}
near(value().delta,0);near(value().breakeven,62.5)
let c={style:'Split',angle:43,fit:{volume:.75},cases:[{volume:.7},{volume:.8}]}
let q=value(c);near(q.after,1.44);near(q.delta,-10)
a.prices.retain=90;a.prices.forDesign=E.key(c)
assert(value(c).limited);near(value(c).after,1.5);near(value().after,1.6)
for(const [currency,factor] of Object.entries(E.fx)){
 const old={currency,retain:90,forDesign:E.key(c),weight:2,keep:100*factor,cost:0,extra:0,rate:62.5*factor,ask:2*factor}
 a.prices=old
 assert.equal(value(c).cur,'USD')
 near(value(c).delta,-6.25)
 const p=E.normalize(old)
 assert.equal(p.ask,2)
 assert.equal(p.weight,2)
 assert.equal(p.cost,0)
 assert.equal(p.keep,100)
 assert.equal(old.currency,currency)
 assert.strictEqual(E.normalize(p),p)
}
assert.equal(E.normalize({}).currency,'USD')
assert.equal(E.normalize({currency:'PHP',rate:''}).rate,'')
assert.equal(E.normalize({currency:'PHP',extra:64.206}).extra,1)
assert.equal(value({current:true}).delta,0)
console.log('Studio passed. Checked frame alignment, smoothing, glare controls, modeled backings and '+cases+' material / currency / shape combinations.')
