'use strict'
const Decision=(()=>{
 let variant='gem',sun=27,gen=0,pair=null
 const passes=(x,min)=>!!x&&x.volume>=min&&x.gain>=.02&&x.worst>=-.02&&x.central>=-.02&&(x.patch===undefined||x.patch!==null&&x.patch>=.02)
 const own=(p,c)=>c.cases.find(x=>x.startStyle===p.s.style&&Math.abs(x.startDepth-p.s.depth)<.00001)
 const benefit=(p,c)=>p.target?own(p,c)?.patch:own(p,c)?.central
 function score(c,min){return c.cases.filter(x=>passes(x,min)).length}
 function rank(p){
  return p.list.filter(c=>!c.current&&c.fit&&passes(own(p,c),p.minimum))
   .sort((a,b)=>score(b,p.minimum)-score(a,p.minimum)||benefit(p,b)-benefit(p,a)||b.fit.volume-a.fit.volume)[0]
 }
 function limits(c,key,fn=pct){
  let range=c.cases.map(x=>x[key]),a=Math.min(...range),b=Math.max(...range)
  return fn(a)+' to '+fn(b)
 }
 function weight(){
  let v=Number(active.prices?.weight),c=plan?.selected
  txt('weightCase',v>0&&Number.isFinite(v)&&c?.fit?(c.current?'Starting weight '+fmt(v,3)+' ct.':'At '+fmt(v,3)+' ct, the geometric weight ceilings across starting models span '+limits(c,'volume',u=>fmt(u*v,3)+' ct')+'. Uniform density assumed. Actual yield may be lower.'):'')
 }
 function explain(){
  let p=plan,c=p.selected,min=p.minimum,best=rank(p),n=c.cases.length,k=score(c,min)
  $('minKeep').value=Math.round(min*100);txt('minLabel',pct(min,0))
  let baseline=passes(own(p,c),min)
  txt('bestLabel',best?'Leading simulation · '+candidateLabel(best)+' · '+score(best,min)+' of '+n+' trials':'No alternative meets all criteria for the selected starting model.')
  $('useRobust').disabled=!best||best===c
  txt('useRobust',best===c?'Showing best match':'Show best match')
  let title=c.current?'Keep the starting model':!baseline?'Misses the starting model criteria':k===n?'Improves in every tested case':k>n/2?'Improves in most cases':k?'Depends on the starting cut':'No tested case passes'
  txt('suggestTitle',title)
  let note=c.current?'Select another design to evaluate a change.':!baseline?'This candidate fails at least one criterion for the selected start. Review the trial table before comparing other designs.':k===n?'The candidate clears the modeled trade-offs. Check real measurements and inclusions with a cutter.':k===0?'Keep the stone as it is under these criteria.':k<=n/2?'The results depend strongly on the assumed starting cut. Obtain better geometry before considering a recut.':'Compare how much volume is lost when the starting cut differs from your model.'
  if(!c.current&&!active.sweepUse&&!active.checked?.ok)note+=' Depth is hypothetical. This is an exploration only.'
  $('verdict').innerHTML=stats([['Trials passing',k+' / '+n],['Upward change',limits(c,'gain',delta)],['Volume kept',limits(c,'volume',t=>pct(t,0))]])+'<p>'+note+'</p>'+
  '<p class=small>Selected · '+candidateLabel(c)+'. A pass requires ≥2 points more upward exits, ≤2 points lost in the weakest view and ≥'+pct(min,0)+' volume retained. Central leakage may rise at most 2 points.'+(p.target?' Bottom exits must fall ≥2 points in your tracked area.':'')+' Trials vary the starting assumptions.</p>'
  $('trialTable').innerHTML='<table><tr><th>Start</th><th>Depth</th><th>Upward</th><th>Worst view</th><th>Center reduction</th>'+(p.target?'<th>Patch reduction</th>':'')+'<th>Volume</th><th>Pass</th></tr>'+c.cases.map(t=>'<tr'+(t===own(p,c)?' class=chosenStart':'')+'><td>'+esc(t.startStyle)+(t===own(p,c)?' (selected)':'')+'</td><td>'+pct(t.startDepth)+'</td><td>'+delta(t.gain)+'</td><td>'+delta(t.worst)+'</td><td>'+delta(t.central)+'</td>'+(p.target?'<td>'+(t.patch===null?'—':delta(t.patch))+'</td>':'')+'<td>'+pct(t.volume)+'</td><td>'+(passes(t,min)?'Yes':'—')+'</td></tr>').join('')+'</table>'
  weight()
 }
 $('minKeep').oninput=e=>{
  if(!plan?.list)return
  plan.minimum=+e.target.value/100;explain()
  if($('tradeNote'))txt('tradeNote',tradeText())
  Economics.update()
 }
 $('useRobust').onclick=()=>chooseDesign(rank(plan))
 $('exportCases').onclick=()=>{
  let lines=['outline,assumed_index,start_layout,start_depth_pct,target_layout,target_slope_deg,delta_upward_pp,delta_worst_pp,central_loss_reduction_pp,patch_loss_reduction_pp,volume_retained_pct,threshold_pct,pass']
  for(let c of plan.list.filter(t=>!t.current))for(let x of c.cases){
   lines.push([plan.s.shape,plan.s.ri,x.startStyle,fmt(x.startDepth*100),c.style,fmt(c.angle),fmt(x.gain*100),fmt(x.worst*100),fmt(x.central*100),x.patch==null?'':fmt(x.patch*100),fmt(x.volume*100),Math.round(plan.minimum*100),passes(x,plan.minimum)?'yes':'no'].join(','))
  }
  saveAs(new Blob([lines.join('\n')],{type:'text/csv'}),'recut-trials.csv')
 }
 const W=620,H=416
 function backdrop(c){
  let g=c.getContext('2d'),grad=g.createRadialGradient(W/2,H/2,12,W/2,H/2,W*.61)
  grad.addColorStop(0,'#214255');grad.addColorStop(1,'#081b29');g.fillStyle=grad;g.fillRect(0,0,W,H)
  return g
 }
 function modelLayer(s,scale,power,rot){
  let c=canvas(W,H),g=backdrop(c)
  let key=canvas(W,H),out=O.render(O.mesh(s),O.camera(),W,H,1/(scale*power),variant,sun)
  key.getContext('2d').putImageData(new ImageData(out.bytes,W,H),0,0)
  g.translate(W/2,H/2);g.rotate(rot)
  g.shadowColor='#04111fba';g.shadowBlur=18;g.shadowOffsetY=9;g.drawImage(key,-W/2,-H/2)
  return c
 }
 async function preview(){
  let p=plan,c=p.selected,s=p.s,id=++gen,t=capture(),source=variant==='gem'&&t
  pair=null;$('saveWipe').disabled=$('wipe').disabled=true
  let before,after,scale=Math.min(W*.39/s.k,H*.36)
  let flip=active.flip&&t?Math.PI:0
  activate('revealModes','reveal',variant)
  $('rotateWipe').hidden=variant==='map'
  txt('revealBefore',source?'Your photo':'Starting model')
  txt('revealAfter',c.current?'Same model':'Proposed model')
  $('revealKey').innerHTML=variant==='map'?mapKeys:''
  txt('revealCaption',source?'Smoothed photo at left. The right side uses the photo’s average color in a ray-traced template, scaled to the proposed fit. Brightness and color are illustrative.':'Drag the divider to compare both models at the same scale. '+(variant==='map'?'Colors show exit surfaces for vertical rays.':'Lighting is simulated.'))
  try{
   if(source){
    let pic=await loading(t.src)
    if(id!==gen)return
    before=canvas(W,H)
    let g=backdrop(before)
    g.save();g.translate(W/2,H/2)
    let f=Math.min(scale*2/t.V,W*.79/t.L)
    g.scale(f,f);g.rotate(-t.angle);g.translate(-t.x,-t.y)
    g.beginPath();for(let [x,y] of t.poly)g.lineTo(x,y);g.closePath();g.clip();g.drawImage(Detail.enhance(pic),0,0,pic.width,pic.height);g.restore()
    scale=f*t.V/2
   }else before=modelLayer(s,scale,1,flip)
   if(id!==gen)return
   after=modelLayer(alt(s,c),scale,c.fit?.scale||1,flip)
   if(id!==gen||c!==plan?.selected)return
   pair={before,after,source,c};$('saveWipe').disabled=$('wipe').disabled=false
   wipe()
  }catch(e){if(id===gen)txt('revealCaption','Try another image for the comparison.')}
 }
 function wipe(){
  if(!pair||pair.c!==plan?.selected)return
  let c=$('revealCanvas')
  c.width=W;c.height=H
  let g=c.getContext('2d'),x=+$('wipe').value*W/100
  g.drawImage(pair.after,0,0)
  if(x>0)g.drawImage(pair.before,0,0,x,H,0,0,x,H)
  if(x>0&&x<W){
   line(g,[[x,0],[x,H]],'#fff',2)
   circle(g,x,H*.84,18,'#f0ffff','#103a49',1.5)
   for(let a of [-1,1])line(g,[[x+a*4,H*.84-6],[x+a*4,H*.84+6]],'#103a49',2)
  }
 }
 $('wipe').oninput=wipe
 const c=$('revealCanvas')
 function drag(e){$('wipe').value=clamp(pos(e,c)[0]/W*100,0,100);wipe()}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag(e)}
 c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))drag(e)}
 $('rotateWipe').onclick=()=>{sun+=53;preview()}
 $('revealModes').onclick=e=>{if(e.target.dataset.reveal){variant=e.target.dataset.reveal;preview()}}
 $('saveWipe').onclick=()=>{
  if(!pair||pair.c!==plan?.selected)return
  let out=canvas(W,H+106),g=out.getContext('2d')
  g.fillStyle='#102739';g.fillRect(0,0,W,out.height);g.drawImage(c,0,0)
  g.fillStyle='white';g.font='bold 19px system-ui'
  g.fillText((pair.source?'Photo':'Starting model')+' at left · '+candidateLabel(pair.c)+' simulation at right',18,H+30,W-35)
  g.font='16px system-ui'
  g.fillText(variant==='map'?'Top · mint     Bottom · coral     Rim · lilac     Unresolved · gray':'Illustrative lighting and color · same width scale',18,H+58,W-35)
  g.fillText('Geometry assumed. No guaranteed optical outcome or yield.',18,H+85,W-35)
  png(out,'recut-comparison')
 }
 function tradeText(){
  let c=plan.selected
  if(c.current)return 'Baseline for comparison.'
  if(!c.fit)return 'The outline is concave. Compare rays only. Volume and fit are unknown.'
  if(!passes(own(plan,c),plan.minimum))return 'This design misses the selected trade-offs. See the trial table above.'
  if(score(c,plan.minimum)<=c.cases.length/2)return 'Hold off on a recut. Too few starting models pass. Check the depth and the actual facet layout.'
  return 'Worth exploring in the model. Verify the real geometry first.'
 }
 function patchView(p){
  let area=p.target,c=p.selected
  $('patchResult').hidden=!area
  if(!area)return
  let a=p.base.local,b=c.local,m=O.patchChange(a,b)
  let {row,cells}=area,f=row.fit,im=row.c,k=f.L/f.V
  let screen=$('patchCanvas'),w=screen.width=820,h=screen.height=500,g=screen.getContext('2d')
  let r=Math.min(h*.395,w*.43/k),N=V.N,set=new Set(cells),pt=(x,y)=>[w/2+(2*x/N-1)*k*r,h/2+(2*y/N-1)*r]
  g.fillStyle='#0e2636';g.fillRect(0,0,w,h)
  g.save();g.translate(w/2,h/2);g.scale(2*k*r/f.L,2*r/f.V);g.rotate(-f.angle);g.drawImage(Detail.enhance(im),-f.x,-f.y,im.width,im.height);g.restore()
  let plus='#31edb3',minus='#ff6a5a',same='#ffc35c'
  for(let [i,j] of cells.entries()){
   if(a[i]<0||b[i]<0||!a[i]&&!b[i])continue
   let [x,y]=pt(j%N,j/N|0)
   g.fillStyle=(a[i]>b[i]?plus:a[i]<b[i]?minus:same)+'a0'
   g.fillRect(x,y,2*k*r/N+.3,2*r/N+.3)
  }
  g.beginPath()
  for(let j of cells){
   let x=j%N,y=j/N|0
   for(let [dx,dy,u,v,offset] of [[0,0,1,0,-N],[0,1,1,1,N],[0,0,0,1,-1],[1,0,1,1,1]]){
    if(set.has(j+offset))continue
    g.moveTo(...pt(x+dx,y+dy));g.lineTo(...pt(x+u,y+v))
   }
  }
  for(let [color,z] of [['#0a2130',6],['#f7ffff',3]]){g.lineWidth=z;g.strokeStyle=color;g.stroke()}
  txt('patchStamp',fmt(f.time)+' s · modeled changes')
  $('patchLegend').innerHTML=swatch(plus,'No longer exits below')+swatch(minus,'New bottom exit')+swatch(same,'Still exits below')
  $('patchNumbers').innerHTML=m?stats([['Start · bottom',pct(m.before,0)],['After · bottom',pct(m.after,0)],['Reduction',delta(m.gain)]]):''
  txt('patchText',m?(c.current?'Starting model shown. Choose an alternative to compare the tracked area.':m.gain>=.02?'Fewer rays leave through the bottom in this patch.':m.gain<=-.02?'This design increases bottom exits in your patch.':'The change in this patch is small.')+' '+m.n+' paired rays in the reference outline.':'Too little overlap with the chosen outline. Check the shape and orientation.')
 }
 $('clearPatch').onclick=()=>{resetSearch();$('runCut').click()}
 $('returnMotion').onclick=()=>{go('motion');Motion.draw()}
 function update(p){
  patchView(p)
  $('decisionPanel').hidden=!p.selected.fit
  if(p.selected.fit)explain()
  preview()
 }
 return {update,rank,weight,tradeText,qualifies:(p,c)=>passes(own(p,c),p.minimum)}
})()
