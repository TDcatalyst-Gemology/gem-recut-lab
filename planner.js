'use strict'
let patchTarget=null,plan=null,searchId=0,dots=[]
function resetSearch(){patchTarget=null;if(layer==='change')layer='flags';searchId++;plan=null;$('results').hidden=true;$('progress').hidden=true;$('runCut').disabled=false;txt('cutStatus','');$('runCut').hidden=false}
function cutPage(){
 let a=active,blocked=a.ring||a.field?.phenomenon||a.checked&&!a.checked.ok,face=capture()
 let text=a.field?.phenomenon?'Only a hypothetical cost scenario is available here. The optical comparison assumes a transparent, single-piece gem.':a.ring?'The mounting hides part of the stone. Only the visible outline can be reviewed. No fit or yield calculation.':blocked?'Profiles disagree. Resolve the mismatch before comparing.':a.demo?'Practice model. All proportions and outcomes are illustrative.':a.sweepUse?'The starting dimensions come from your calibrated scan. The true facet layout and internal condition remain unknown.':a.simEdit?'What-if geometry. Changes in the 3D lab have replaced the starting assumptions.':!a.checked?'Pavilion depth is unknown. You can explore hypothetical designs, but this cannot assess whether your stone should be cut.':'Depth estimated from two profiles. Facets, crown and internal condition remain unknown. Confirm measurements in person before any cutting.'
 $('cutInfo').innerHTML='<p class="call '+(!a.checked?.ok?'warn':'')+'">'+text+'</p>'+(a.mat==='Unknown'?'<p>Material is unconfirmed. The default index is a placeholder. Set your material in Stone details.</p>':'')+(face&&warnings(face).length?'<p class=small>'+warnings(face).join(' ')+'</p>':'')+(blocked?'':'<p>Compare upward exits across a face-up view and four 8° tilts. The search keeps the same outline and tests different depths and facet layouts.</p>')
 $('runCut').hidden=!!blocked
 $('runCut').disabled=!!blocked||plan?.busy===true
 if(plan?.list){$('results').hidden=false;showPlan()}else costs()
}
function alt(s,c){return {...s,style:c.style,depth:c.current?s.depth:Math.tan(c.angle*D)/2}}
function candidateLabel(c){return c.style+' · '+deg(c.angle)}
function delta(x){return (x>0?'+':'')+fmt(100*x,1)+' pp'}
$('runCut').onclick=async()=>{
 let id=++searchId,s=params(),target=patchTarget
 let area=target?{flip:active.flip,points:target.cells.map(i=>[(i%V.N+.5)*2/V.N-1,((i/V.N|0)+.5)*2/V.N-1])}:null
 let pr=$('progress')
 plan={busy:true,s};pr.hidden=false;pr.value=0;$('results').hidden=true;$('runCut').disabled=true
 txt('cutStatus','Tracing candidate designs…')
 try{
 let range=active.sweepUse?.range||(active.checked?.ok&&!active.simEdit?[s.depth-.025,s.depth+.025]:null)
 let out=await runOptics({op:'search',s,range,area},v=>{if(id===searchId)pr.value=v})
 if(id!==searchId)return
 let list=out.list,base=list.find(t=>t.current)
 let refined=list.filter(t=>t.refined&&!t.current)
 let top=refined.slice().sort((a,b)=>b.stats.sky-a.stats.sky)[0]
 if(!top){top=list.filter(t=>!t.current).sort((a,b)=>b.stats.sky-a.stats.sky)[0];top.stats=O.metrics(O.mesh(alt(s,top)),35);top.refined=true}
 let gentle=refined.filter(c=>c.fit?.volume>=.8).sort((a,b)=>b.stats.sky-a.stats.sky)[0]
 let best=gentle&&gentle.stats.sky>base.stats.sky+.02?gentle:top
 plan={list,s,base,top,gentle,selected:best,busy:false,minimum:.8,target}
 plan.selected=Decision.rank(plan)||(base.fit?base:best)
 txt('cutStatus',list.length+' designs · '+base.cases.length+' starting models · five views each · pp = percentage points')
 if(screen==='cut'){$('results').hidden=false;showPlan()}
 }catch(e){if(id!==searchId)return;txt('cutStatus','The comparison could not finish. Try another outline.');plan=null}
 finally{if(id===searchId){pr.hidden=true;$('runCut').disabled=false}}
}
function chooseDesign(c){if(!c)return;plan.selected=c;showPlan()}
function showPlan(){
 if(!plan?.list)return
 let {s,list,base,top,gentle,selected:c}=plan
 $('scenarios').replaceChildren()
 $('runCut').hidden=true
 $('returnCut').hidden=!active.simEdit
 $('previewCut').hidden=c.current
 $('seeChanges').hidden=c.current||active.demo
 for(let [label,t] of [['Starting model',base],['Keep ≥80% volume',gentle],['Best alternative by exits',top]]){
 if(t&&gentle===t&&t===top){if(label.includes('Best alternative'))continue;label='Best exits · ≥80% volume'}
 let b=button('',()=>chooseDesign(t),t===c?'on':'')
 b.disabled=!t;b.innerHTML='<b>'+label+'</b>'+(t?candidateLabel(t)+'<br>'+pct(t.stats.sky)+' upward · '+(t.fit?pct(t.fit.volume,0)+' volume':'fit unavailable'):'No refined alternative qualifies')
 $('scenarios').append(b)
 }
 let a=base.stats,b=c.stats,gain=b.sky-a.sky
 if(screen==='cut')ButtonGuide.cue('Pick a design, slide the divider and compare light, retained volume and cost.')
 txt('cutSelected',candidateLabel(c));Decision.update(plan)
 let original=O.mesh(s),proposal=O.mesh(alt(s,c)),scale=c.fit?.scale||1
 $('diff').innerHTML=
 '<table><tr><th>Five views</th><th>Start</th><th>Selected</th></tr>'+[['Upward exits','sky'],['Worst view · upward','worst'],['Bottom leakage','bottom'],['Central leakage','center'],['Unresolved','miss']].map(([label,k])=>'<tr><td>'+label+'</td><td>'+pct(a[k])+'</td><td>'+pct(b[k])+'</td></tr>').join('')+'</table>'+
 '<p class=small>Central leakage uses the inner 40% of each projected half-axis. Upward exits leave the top and point above the girdle plane.</p>'
 let v=$('fitDiagram');v.hidden=!c.fit
 if(c.fit){
  let {g,w,h,px}=bounds(v,660)
  let k=Math.min(w/(2*original.k+.7),h/(original.top+original.depth+.6)),y=h/2+(original.top-original.depth)*k/2
  for(let [m,z,q,color] of [[original,0,1,'#ffffff'],[proposal,c.fit.offset,scale,'#64ecc4']]){
    let view=V.hull(m.p.map(p=>[w/2+p[0]*k*q,y-(p[2]*q+z)*k]))
    line(g,view,color,2*px,true,color+'1b')
  }
 }
 $('fitText').innerHTML=c.fit?'<p>White shows the original long profile. Mint shows the proposed fit. Width retained '+pct(c.fit.scale)+(modelWidth()?' ≈ '+fmt(modelWidth()*c.fit.scale)+' mm':'')+'.</p><p class=small>Modeled volume retained '+pct(c.fit.volume)+'. This is an upper bound inside a hypothetical solid, before polishing, flaws or minimum girdle allowances.</p>':'<p>Volume comparison is unavailable for this concave outline.</p>'
 let conclusion=Decision.tradeText()
 $('trade').innerHTML='<p class=call id=tradeNote>'+conclusion+'</p>'+stats([['Upward change',delta(gain)],['Volume kept',c.fit?pct(c.fit.volume):'—']])+'<div class=scroll><table><tr><th>Upward</th><th>Start</th><th>Selected</th></tr>'+['Level','Left','Right','Forward','Back'].map((t,i)=>'<tr><td>'+t+'</td><td>'+pct(a.rows[i].sky)+'</td><td>'+pct(b.rows[i].sky)+'</td></tr>').join('')+'</table>'
 $('frontier').hidden=!c.fit
 if(c.fit)chart()
 $('table').innerHTML='<table><tr><th>Design</th><th>Upward</th><th>Volume</th><th>Sampling</th></tr>'+list.map((q,i)=>'<tr><td><button class="'+(q===c?'on':'')+'" data-index="'+i+'">'+candidateLabel(q)+'</button></td><td>'+pct(q.stats.sky)+'</td><td>'+(q.fit?pct(q.fit.volume):'—')+'</td><td>'+(q.res+' × '+q.res)+'</td></tr>').join('')+'</table>'
 costs()
}
function chart(){
 let {g,w,h,px}=bounds($('frontier'),680)
 let l=44*px,r=w-15*px,t=16*px,b=h-39*px
 g.font=(12*px)+'px system-ui';g.fillStyle='#234354';g.textAlign='right'
 dots=[]
 let all=plan.list,minX=Math.floor(Math.min(...all.map(a=>a.fit.volume))*10)/10,minY=Math.floor(Math.min(...all.map(a=>a.stats.sky))*10)/10,maxY=Math.ceil(Math.max(...all.map(a=>a.stats.sky))*10)/10
 maxY=Math.max(minY+.1,maxY)
 for(let i=0;i<=4;i++){
 let y=b-(b-t)*i/4;line(g,[[l,y],[r,y]],'#d1dde2',1);g.fillText(pct(minY+(maxY-minY)*i/4,0),l-5*px,y+4*px)
 }
 g.textAlign='center'
 for(let i=0;i<=3;i++)g.fillText(pct(minX+(1-minX)*i/3,0),l+(r-l)*i/3,b+15*px)
 g.fillText('Modeled volume retained',(l+r)/2,b+32*px)
 for(let a of [...all,plan.selected]){
 let x=l+(r-l)*(a.fit.volume-minX)/(1-minX),y=b-(b-t)*(a.stats.sky-minY)/(maxY-minY)
 circle(g,x,y,px*(a===plan.selected?7:4),a.current?'#26394c':a===plan.selected?'#f6ad38':a.refined?'#007862':'#95b1c1',a===plan.selected?'#1a2935':'white',px)
 dots.push({x,y,a})
 }
}
$('frontier').onclick=e=>{let [x,y]=pos(e,e.target),near=dots.slice().sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(near)chooseDesign(near.a)}
$('table').onclick=e=>{let i=e.target.dataset.index;if(i!=null)chooseDesign(plan.list[i])}
$('deepTrade').ontoggle=()=>{if($('deepTrade').open&&plan?.list)showPlan()}
$('previewCut').onclick=()=>{
 if(!active.original)active.original=snapshot(active)
 Object.assign(active,alt(plan.s,plan.selected));active.simEdit=true;mode='map';yaw=tilt=0;go('model')
}
$('returnCut').onclick=()=>{Object.assign(active,plan.s);if(!active.sweepUse&&active.original&&JSON.stringify(snapshot(active))===JSON.stringify(active.original)){delete active.simEdit;delete active.original}mode='gem';yaw=tilt=0;go('model')}
function costs(){Economics.build()}
function comparisonMap(p){
 let a=O.mesh(p.s),b=O.mesh(alt(p.s,p.selected)),map={mask:[],cells:[],valid:0,gain:0,loss:0}
 let cam=O.camera(),N=V.N
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let u=(x+.5)*2/N-1,v=(y+.5)*2/N-1,r=O.probe(a,cam,u*a.k,-v),s=O.probe(b,cam,u*b.k,-v)
  let patch=0
  if(r&&s){
   map.valid++
   let prev=r.how===0&&r.dir[2]>0,next=s.how===0&&s.dir[2]>0
   if(!prev&&next){map.gain++;patch=1}
   if(prev&&!next){map.loss++;patch=2}
  }
  map.cells.push({u,v,l:0,c:0,outside:!r||!s});map.mask.push(patch)
 }
 return map
}
$('seeChanges').onclick=()=>{layer='change';go('inspect')}
