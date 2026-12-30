'use strict'
const Economics=(()=>{
 const E=Estimate, previous=new WeakMap()
 let output=null,model={},volume=null
 const dollars=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
 const money=x=>dollars.format(x)
 const ct=n=>fmt(n,n>=10?2:3)+' ct'
 const sign=v=>(v>0?'+':'')+money(v)
 const select=(k,list,p)=>'<select data-cash="'+k+'">'+list.map(([v,n])=>'<option value="'+v+'" '+(v===p[k]?'selected':'')+'>'+n+'</option>').join('')+'</select>'
 function build(){
  $('undoCash').hidden=!previous.has(active)
  let a=active,p=a.prices=E.normalize(a.prices)
  model=plan?.list?plan.s:params()
  volume=O.mesh(model).volume
  $('costs').innerHTML='<div class=fields><label>Price scenario'+select('tier',[['standard','Typical example'],['basic','Lower price · 0.35×'],['select','Higher price · 3×'],['lab','Lab scenario · 0.1×']],p)+'</label><label>Cutting service'+select('service',[['custom','Custom · size based'],['local','Budget · $20 example'],['bench','Own bench · labor excluded']],p)+'</label></div>'+
   '<div class=fields>'+[['weight','Original weight (ct)'],['width','Width (mm)'],['sg','Density (g/cm³)'],['keep','As-is total ($)'],['cost','Cutting fee ($)'],['extra','Other costs ($)'],['retain','Retain (%) · this cut'],['uplift','Change in rate (%)'],['rate','After ($/ct)']].map(([k,t])=>'<label>'+t+'<input data-cash="'+k+'" inputmode="decimal" step="any" type=number '+(k!=='uplift'?'min=0 ':'')+(k==='retain'?'max=100 ':'')+'value="'+esc(k==='retain'&&p.forDesign&&p.forDesign!==E.key(plan?.selected)?'':p[k]??'')+'"></label>').join('')+'</div>'
  update()
 }
 function update(){
  let p=active.prices,c=plan?.list?plan.selected:null
  let q=output=E.calculate(active,model,c,volume)
  let moneyRate=money(q.rate),presets={weight:q.weight,width:q.width,sg:q.sg,keep:q.keep,cost:q.fee,extra:0,retain:100*q.automatic,rate:q.rate,uplift:0}
  let invalid=[]
  for(let el of $('costs').querySelectorAll('input')){
   let k=el.dataset.cash,n=presets[k]
   let invalidNumber=(el.value!==''&&(!el.validity.valid||(+el.value<=0&&['sg','retain','weight','width'].includes(k))||(k==='sg'&&(+el.value<.5||+el.value>25))||(k==='width'&&(+el.value<.01||+el.value>500))||(k==='weight'&&(+el.value<.0001||+el.value>100000))||(k==='uplift'&&(+el.value< -99||+el.value>1e4))||+el.value>1e12))||el.validity.badInput
   if(invalidNumber)invalid.push(k)
   el.setAttribute('aria-invalid',String(invalidNumber))
   el.placeholder=n==null?'Optional':(+n.toFixed(k==='weight'?4:2)).toString()
   el.disabled=q.current&&['cost','retain','rate','extra','uplift'].includes(k)||k==='uplift'&&p.rate!=null&&p.rate!==''
  }
  $('econNumbers').hidden=$('econCases').hidden=invalid.length>0
  $('compareValue').hidden=true
  $('econCSV').disabled=!!invalid.length
  if(invalid.length){txt('money','Check the highlighted values. Clear a field to restore the automatic estimate.');return}
  let subject=active.mat==='Custom'?(active.title||'Custom'):q.mat
  txt('econSubject',subject+' · '+model.shape+' · '+(c?candidateLabel(c):q.scope))
  txt('econTag',q.current?'Keep the stone':q.delta>=0?'Modeled gain after costs':'Shortfall after costs')
  txt('econNet',q.current?money(q.keep):sign(q.delta))
  $('econNet').className=q.current||q.delta>=0?'':'negative'
  $('econData').innerHTML=stats([['Start',ct(q.weight)],['After',ct(q.after)],['Yield',pct(q.retain,0)],['Keep today',money(q.keep)],['After · gross',money(q.value)],['Costs',money(q.cost)]])
  let quote=q.work!=null?'Entered cutting fee':p.service==='bench'?'Time excluded':p.service==='local'?'Budget fee assumption':q.after<.5?'German fee proxy below 0.5 ct':'German custom cutting benchmark'
  let method=q.current?'No material removed or cutting fee applied. Choose a different candidate for a recut estimate.':(q.limited?'Your requested yield exceeds the modeled ceiling. Capped at '+pct(q.ceiling)+'. ':'')+(q.cap<-.001?'Even a free recut falls short by '+money(-q.cap)+' at this rate.':'Maximum total spend before losing value is '+money(Math.max(0,q.cap))+'.')+' Break-even sale rate is '+money(q.breakeven)+'/ct'+(q.start>0?' ('+fmt(q.breakeven/q.start,2)+'× the current rate).':'.')
  txt('money',method)
  txt('econMethod',q.source+' · '+(p.keep!=null&&p.keep!==''?'Entered value':q.mat==='Custom'||q.mat==='Unknown'?'Generic price placeholder':'Illustrative material rate')+' · '+money(q.start)+'/ct before and '+moneyRate+'/ct after.'+(q.current?'':' '+quote+'.'))
  txt('econCaution',(q.source.includes('example')?'Scale unknown. This uses a 1 ct example. ':q.source==='Approximate weight'?'Weight is a collection estimate. ':'')+(q.ceiling===null?'No geometry fit. The starting yield assumption is 80%. ':q.current?'':q.manual!==null?'Using your yield with the selected ceiling. ':'Volume ceiling '+pct(q.ceiling)+', less a 4% finishing allowance. ')+(q.mat==='Diamond'?'Diamond pricing and cutting require comparable grades and a specialist quote. ':'')+'Confirm the grade and selling price independently.')
  $('econCaution').append(' '+Evidence.caution(active))
  $('econCases').innerHTML=q.current?'':'<table><tr><th>Scenario</th><th>After</th><th>Price / ct</th><th>Change</th></tr>'+q.range.map((x,i)=>'<tr'+(i===1?' class=chosenStart':'')+'><td>'+['Lower','Base','Higher'][i]+'</td><td>'+ct(x.weight)+'</td><td>'+money(x.rate)+'</td><td>'+sign(x.delta)+'</td></tr>').join('')+'</table>'
  if(plan?.list&&c?.fit){
   let choices=plan.list.filter(t=>!t.current&&Decision.qualifies(plan,t)).map(t=>({t,x:E.calculate(active,model,t,volume)})).sort((a,b)=>b.x.delta-a.x.delta)
   if(choices.length){
    let b=choices[0];$('compareValue').hidden=false
    txt('compareValue','Best net among optical matches · '+candidateLabel(b.t)+' · '+sign(b.x.delta))
    $('compareValue').onclick=()=>chooseDesign(b.t)
    $('compareValue').disabled=b.t===c
   }
  }
  Decision.weight()
 }
 $('costs').oninput=e=>{
  let t=e.target,k=t.dataset.cash
  if(!k)return
  let p=active.prices
  if(t.value==='')delete p[k];else p[k]=t.value
  if(k==='retain')p.forDesign=Estimate.key(plan?.selected)
  update()
 }
 $('resetCash').onclick=()=>{
  let p=active.prices,old={...p}
  previous.set(active,old)
  active.prices={currency:'USD',sampleWeight:p.sampleWeight};build()
  toast('Using estimates for this stone. Undo reset restores your entries.')
 }
 $('undoCash').onclick=()=>{
  if(!previous.has(active))return
  active.prices=previous.get(active);previous.delete(active);build();toast('Previous values restored.')
 }
 $('econCSV').onclick=()=>{
  let lines=['outline,material,style,slope_deg,currency,start_ct,after_ct,yield_pct,as_is,cut_and_other,after_per_ct,after_gross,net_change,breakeven_per_ct,passes_optical_screen']
  for(let c of plan?.list||[null]){
   let x=E.calculate(active,model,c,volume)
   lines.push([model.shape,x.mat,c?.style||'Assumed',c?fmt(c.angle):'',x.cur,...[x.weight,x.after,x.retain*100,x.keep,x.cost,x.rate,x.value,x.delta,x.breakeven].map(v=>fmt(v,4)),c?.fit&&!c.current?(Decision.qualifies(plan,c)?'yes':'no'):'n/a'].join(','))
  }
  saveAs(new Blob([lines.join('\n')],{type:'text/csv'}),'recut-economics.csv')
 }
 return {build,update,weight:()=>output?.weight}
})()
