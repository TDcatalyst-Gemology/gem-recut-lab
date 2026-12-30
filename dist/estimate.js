'use strict'
// Amounts in US dollars. Values below are broad editable scenario anchors.
// Density is g/cm^3. A cubic mm times density divided by 200 gives carats.
const Estimate=(()=>{
 const O=typeof Optics==='undefined'?require('./optics'):Optics
 const {fx,normalize}=typeof Dollars==='undefined'?require('./dollars'):Dollars
 // Nominal SG and a coarse USD/ct planning point, not a price feed.
 const profiles={Unknown:[3,20],Custom:[3,20],Aquamarine:[2.72,40],Emerald:[2.72,250],Morganite:[2.75,50],Tourmaline:[3.06,50],Sapphire:[4,150],Ruby:[4,250],Quartz:[2.65,8],Amethyst:[2.65,10],Citrine:[2.65,7],Topaz:[3.53,8],Spinel:[3.6,125],Peridot:[3.34,20],Garnet:[3.85,20],Zircon:[4.6,40],Diamond:[3.52,800],Tanzanite:[3.35,120],Beryl:[2.72,35],Chrysoberyl:[3.73,150],Opal:[2.1,15],'Lab opal':[2.1,5],Moissanite:[3.21,15]}
 const valid=(x,fallback,lo=0,hi=1e12)=>x!==''&&x!=null&&Number.isFinite(+x)&&+x>=lo&&+x<=hi?+x:fallback
 const quote=p=>['weight','keep','cost','rate','retain','sg','extra','width'].filter(k=>p[k]!=null&&p[k]!=='')
 const factor=p=>({basic:.35,standard:1,select:3,lab:.1}[p.tier]||1)
 const key=c=>c?c.style+'@'+c.angle.toFixed(4):'preset'
 function calculate(a,s,c=null,vol=null){
  let p=normalize(a.prices),cur='USD',mat=a.mat
  const [density,price]=Object.hasOwn(profiles,mat)?profiles[mat]:profiles.Unknown
  let sg=valid(p.sg,density,.5,25),width=valid(p.width,valid(a.sweepUse?.width,valid(a.width,null,.01,500),.01,500),.01,500)
  let v=width&&!a.ring&&!a.field?.phenomenon&&!['Opal','Lab opal'].includes(mat)?(vol||O.mesh(s).volume)*Math.pow(width/2,3)*sg/200:null
  let assumption=valid(p.sampleWeight,1,.001,100000)
  let weight=valid(p.weight,v||assumption,.0001,100000)
  let source=valid(p.weight,null,.0001,100000)?'Entered weight':v?(a.sweepUse&&!p.width?'Scan width × model × density':'Scaled model × density'):p.sampleWeight?'Approximate weight':'Unscaled · example weight'
  let keep=valid(p.keep,price*factor(p)*weight)
  let current=!!c?.current
  let ceiling=current?1:c?.fit?.volume??null
  let max=ceiling??1,automatic=current?1:ceiling===null?.80:max*.96
  let manual=!current&&(!p.forDesign||p.forDesign===key(c))?valid(p.retain,null,.001,100):null
  let retain=manual==null?automatic:Math.min(max,manual/100)
  let limited=manual!=null&&manual/100>max+.00001
  let start=keep/weight
  let uplift=valid(p.uplift,0,-99,10000)
  let rate=current?start:valid(p.rate,start*(1+uplift/100))
  let complex=s.shape!=='Round'||c?.style==='Steps'
  const work=valid(p.cost,null)
  function fee(after){
   if(current)return 0
   let size=after>2?Math.pow(after/2,.55):1
   let service=p.service==='bench'?0:p.service==='local'?20:90*(complex?1.2:1)*size/fx.EUR
   return (work??service)+valid(p.extra,0)
  }
  let after=weight*retain,cost=fee(after),value=current?keep:after*rate,delta=value-cost-keep
  let scenario=(yieldRate,priceRate)=>{
   const wt=weight*yieldRate
   return {weight:wt,rate:priceRate,delta:current?0:wt*priceRate-fee(wt)-keep}
  }
  let vols=c?.fit&&!current?c.cases.map(q=>q.volume).filter(Number.isFinite):[]
  let low=manual==null?Math.min(retain,vols.length?Math.min(...vols)*.90:.65):retain
  let high=manual==null?Math.max(retain,vols.length?Math.max(...vols)*.99:.9):retain
  let range=[scenario(low,rate*.8),scenario(retain,rate),scenario(high,rate*1.3)]
  return {cur,mat,sg,width,source,weight,keep,start,after,retain,ceiling,automatic,manual,limited,rate,uplift,cost,fee:current?0:cost-valid(p.extra,0),value,delta,breakeven:(keep+cost)/after,cap:value-keep,current,range,
   scope:current?'Keep current design':c?.fit?'Selected geometry':'Hypothetical yield',complex,work}
 }
 return {calculate,normalize,key,profiles,fx,quote}
})()
if(typeof module!=='undefined')module.exports=Estimate
