'use strict'
// Legacy study rates in source units per USD. The classic calculator also accepted INR.
const Dollars=(()=>{
 const fx=Object.freeze({USD:1,PHP:64.206,EUR:.934492,THB:1/.029283,VND:26000,INR:1/.010826})
 function normalize(input){
  const p=input&&typeof input==='object'&&!Array.isArray(input)?input:{}
  if(p.currency==='USD')return p
  const out={...p,currency:'USD'},cur=p.currency||'USD'
  const factor=Object.hasOwn(fx,cur)?fx[cur]:null
  for(const key of ['ask','keep','rate','cost','extra']){
   if(p[key]==null||p[key]==='')continue
   if(!factor||!Number.isFinite(+p[key])){delete out[key];continue}
   if(factor!==1)out[key]=Number((+p[key]/factor).toFixed(6))
  }
  return out
 }
 return {normalize,fx}
})()
if(typeof module!=='undefined')module.exports=Dollars
