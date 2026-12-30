'use strict'
// Work specific to a frame must survive a trip to another frame. Keep the
// selected frame's pins in the old location for compatibility with scanbooks.
const Study=(()=>{
 function points(p){
  return Array.isArray(p)?p.filter(v=>v&&Number.isFinite(v.u)&&Number.isFinite(v.v)&&Math.abs(v.u)<=1.1&&Math.abs(v.v)<=1.1).slice(-3).map(({u,v})=>({u,v})):[]
 }
 function switchFrame(a,i){
  if(i===a.pick||!Number.isInteger(i)||!a.frames[i])return false
  const old=a.frames[a.pick],f=a.frames[i]
  if(old){
   if(a.pins?.length)old.marks=points(a.pins)
   else delete old.marks
  }
  a.pins=points(f.marks);delete f.marks
  a.pick=i;a.rgb=f.rgb
  return true
 }
 function pin(a,u,v){
  const p=points([{u,v}])[0]
  if(!p)return false
  a.pins=points(a.pins).filter(t=>Math.hypot(t.u-u,t.v-v)>.012)
  a.pins.push(p)
  if(a.pins.length>3)a.pins.shift()
  return true
 }
 // Keep only a bounded number of results. A rejected job can always be retried.
 function cache(limit){
  const table=new Map()
  function put(key,value){
   table.delete(key);table.set(key,value)
   if(table.size>limit)table.delete(table.keys().next().value)
   return value
  }
  function get(key,make){
   if(table.has(key))return put(key,table.get(key))
   const result=make()
   if(result?.catch)result.catch(()=>{if(table.get(key)===result)table.delete(key)})
   return put(key,result)
  }
  return {get,put,peek:key=>table.get(key),clear:()=>table.clear()}
 }
 // Optional small, full-resolution cutouts from this scan only. Never use
 // a scaled-down frame as a substitute for the native sharpness check.
 function cutouts(maxBytes=6*1024*1024){
  const saved=new Map()
  let bytes=0
  function keep(key,n,read){
   const size=4*n*n
   if(saved.has(key)||size+bytes>maxBytes||n>320||n<=0)return
   const data=read()
   if(!data||data.length!==size)return
   saved.set(key,data);bytes+=size
  }
  return {keep,get:key=>saved.get(key),clear:()=>{saved.clear();bytes=0}}
 }
 const signature=s=>JSON.stringify([s.shape,s.k,s.style,s.ri,s.depth,s.crown,s.g,s.table,s.rgb])
 return {points,switchFrame,pin,cache,signature,cutouts}
})()
if(typeof module!=='undefined')module.exports=Study
