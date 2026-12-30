const assert=require('node:assert/strict')
const S=require('../dist/calibration'),R=require('../dist/reference')
const w=960,h=840
const cams=[[-25,-14,45],[25,-14,45],[0,-29,45]].map(p=>R.camera(p,w,h,1093))
const view=c=>({w,h,dots:S.board.map(p=>S.project(c,p))}),views=cams.map(view)
function mark(angle,length=7.3){
 const face=[[-length/2,-4.65,1.68],[length/2,-4.65,1.68],[.05,0,1.68+4.65*Math.tan(angle*Math.PI/180)]]
 return cams.map(c=>face.map(p=>S.project(c,p)))
}
function detect(c,extra=true){
 const pixels=new Uint8ClampedArray(w*h*4).fill(248)
 for(let [x,y] of extra?S.board:S.board.slice(0,8)){
  const [a,d]=S.project(c,[x,y])
  for(let i=Math.floor(a)-38;i<a+38;i++)for(let j=Math.floor(d)-38;j<d+38;j++){
   const [u,v]=S.planeAt(c,[i+.5,j+.5],0)
   if(i<0||j<0||i>=w||j>=h||(u-x)**2+(v-y)**2>1)continue
   pixels.fill(15,(j*w+i)*4,(j*w+i)*4+3)
  }
 }
 return S.findDots(pixels,w,h).dots
}
const pairs=views.slice(0,2),marks=mark(42).slice(0,2)
for(let n of [2,3])for(let a of [25,32,38,42,48,54]){
 const result=S.evaluate(views.slice(0,n),mark(a).slice(0,n))
 assert(Math.abs(result.angle-a)<.001)
 assert(result.lo<=a&&a<=result.hi&&result.rms<.001&&result.trials>=60)
}
assert.equal(detect(cams[0],false).length,0)
const detected=cams.map(c=>({w,h,dots:detect(c)}))
detected.forEach((v,i)=>{
 assert.equal(v.dots.length,9)
 v.dots.forEach((d,j)=>assert(S.dist(d,views[i].dots[j])<.65))
})
const a=S.evaluate(detected.slice(0,2),marks)
assert(Math.abs(a.angle-42)<.25)
let wrong=structuredClone(marks);wrong[1][1][1]-=45
assert.throws(()=>S.evaluate(pairs,wrong),/disagree/)
assert.throws(()=>S.evaluate([views[0],views[0]],[marks[0],marks[0]]),/similar/)
assert.throws(()=>S.evaluate(pairs,mark(42,.24).slice(0,2)),/narrow|line/)
assert.throws(()=>S.calibrate({...views[0],dots:views[0].dots.slice(0,8)}),/nine/)
assert.throws(()=>S.calibrate(view(R.camera([0,-5,45],w,h,1093))),/flat|tilt/)
assert.throws(()=>S.calibrate(view(R.camera([0,-101,180],w,h,880))),/closer/)
let d=structuredClone(views[0]);d.dots[5][1]-=55;assert.throws(()=>S.calibrate(d))
console.log('12 ideal fits passed. Projected print recovered '+a.angle.toFixed(2)+'°, sensitivity '+a.lo.toFixed(2)+' to '+a.hi.toFixed(2)+'°. Invalid inputs rejected.')
