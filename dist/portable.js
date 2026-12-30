'use strict'
// A normal readable PNG, with an optional private ancillary study chunk.
// Round-trips through Files. Recompressing the picture may discard the chunk.
const Portable=(()=>{
 const sig=[137,80,78,71,13,10,26,10],key=[103,114,77,117] // grMu
 function checksum(bytes){
  let crc=-1
  for(let b of bytes){
   crc^=b
   for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  return (crc^-1)>>>0
 }
 const png=a=>sig.every((n,i)=>a[i]===n)
 function pack(a,book){
  if(!png(a)||a.length<32||a[a.length-8]!==73)throw Error('Cannot encode this PNG.')
  let data=new TextEncoder().encode(JSON.stringify(book))
  if(data.length+a.length+12>32000000)throw Error('Study is too large. Save the comparison image instead.')
  let chunk=new Uint8Array(data.length+12),view=new DataView(chunk.buffer)
  view.setUint32(0,data.length)
  chunk.set(key,4);chunk.set(data,8)
  view.setUint32(8+data.length,checksum(chunk.subarray(4,8+data.length)))
  let out=new Uint8Array(a.length+chunk.length)
  out.set(a.subarray(0,-12));out.set(chunk,a.length-12);out.set(a.subarray(-12),out.length-12)
  return out
 }
 function extract(bytes){
  if(!png(bytes))return null
  let view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length)
  for(let i=8;i<=bytes.length-12;){
   let size=view.getUint32(i)
   if(size>bytes.length-i-12)throw Error('Incomplete PNG. Choose the original file.')
   if(key.every((n,k)=>bytes[i+4+k]===n)){
    if(checksum(bytes.subarray(i+4,i+8+size))!==view.getUint32(i+8+size))throw Error('The stored study is damaged.')
    return new TextDecoder().decode(bytes.subarray(i+8,i+8+size))
   }
   i+=size+12
  }
  return null
 }
 return {pack,extract,png}
})()
if(typeof module!=='undefined')module.exports=Portable
