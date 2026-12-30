const V=require('../dist/vision'),fs=require('fs')
const dir=process.argv[2],assert=require('node:assert/strict')
assert(dir)
let count=0
for(let file of fs.readdirSync(dir).filter(x=>x.endsWith('.rgba')&&x.startsWith('IMG'))){
 let p=fs.readFileSync(dir+'/'+file)
 let q=V.photos(p,1080,1440)
 count++;assert.equal(q.length,7)
 for(let f of q){let m=V.evidence(p,1080,1440,f),a=V.regions([m],f)
 console.log([f.x,f.y,f.L/f.V,f.angle*180/Math.PI,f.V,f.score,f.focus,f.glare].map(x=>+x.toFixed(2)),a.map(o=>[o.tag,o.n]))}
}
let data=fs.readFileSync(dir+'/aqua.rgba'),len=512*910*4,frames=[]
for(let i=0;i<data.length/len;i++){
 let p=data.subarray(i*len,(i+1)*len)
 let q=V.video(p,512,910)
 for(let f of q)f.time=.25+i*.5
 frames.push(q)
}
let top=V.choose(frames)
assert.equal(count,2);assert(top.length>=5);assert(top[0].time>14);assert(Math.abs(top[0].L/top[0].V-1.4)<.15)
for(let f of top.slice(0,8))console.log([f.time,f.x,f.y,f.L/f.V,f.angle*180/Math.PI,f.V,f.score,f.focus,f.glare,f.rank].map(x=>+x.toFixed(2)))
const short=V.shortlist(top)
console.log('Kept',short.map(f=>f.time))
assert(short.some(f=>f.V>50))
assert(!short.includes(top.slice().sort((a,b)=>b.V-a.V)[0]))
const tracker=require('../dist/tracking')
let aligned=[],region
const baseline=short.find(t=>t.time===18.25)||short[0]
for(let f of [baseline,...short.filter(q=>q!==baseline)]){
 let fit=tracker.align(baseline,f)
 if(!fit||fit.fitError>.115)continue
 const i=Math.round((f.time-.25)*2),p=data.subarray(i*len,(i+1)*len)
 if(f===baseline)region=V.regions([V.evidence(p,512,910,f)],f)[0].q
 aligned.push({fit,map:tracker.map(fit,p,512,910)})
}
assert(aligned.length>=5)
let stats=tracker.assess(aligned,region,1,0),parts=tracker.halves(aligned,region,1,0)
assert(stats.n>=4)
console.log('Source frames excluding reference',stats.n,'pale matches',stats.repeat,'split',parts)
console.log('Sensitivity to registration',tracker.sensitivity(aligned,region,1,0))
