importScripts('optics.js?v=19','match.js?v=19')
onmessage=({data:r})=>{
 try{
  if(r.op==='preview'){
   const {bytes}=Match.frame(Optics.mesh(r.s),Optics.camera(),r.w,r.h,r.bound)
   postMessage({id:r.id,bytes},[bytes.buffer])
  }else if(r.op==='reference'){
   const reference=Match.choose(r.s,value=>postMessage({id:r.id,progress:value}))
   postMessage({id:r.id,reference})
  }else if(r.op==='twins'){
   const frames=Match.pair(r)
   postMessage({id:r.id,frames},frames.flatMap(f=>[f.bytes.buffer,f.path.buffer]))
  }else if(r.op==='search'){
   let list=Optics.search(r.s,value=>postMessage({id:r.id,progress:value}),r.range,r.area)
   postMessage({id:r.id,list})
  }else{
   let a=Optics.render(Optics.mesh(r.s),r.cam,r.w,r.h,r.bound,r.mode,r.light,r.samples,r.backing)
   postMessage({id:r.id,...a},[a.bytes.buffer])
  }
 }catch(e){postMessage({id:r.id,error:e.message})}
}
