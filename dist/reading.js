'use strict'
// First look uses measured photo samples only. It never consumes a simulated
// exit map, the ideal optimizer, or an enhanced/composited image.
const FirstRead=(()=>{
 function color(rgb){
  if(!Array.isArray(rgb)||rgb.length!==3||!rgb.every(Number.isFinite))return null
  const [r,g,b]=rgb.map(x=>Math.min(255,Math.max(0,x))/255)
  const high=Math.max(r,g,b),low=Math.min(r,g,b),span=high-low
  const light=(high+low)/2,s=span/(1-Math.abs(2*light-1)||1)
  const h=span?(360+60*(high===r?(g-b)/span:high===g?(b-r)/span+2:(r-g)/span+4))%360:0
  const hue=span<.045||s<.075?'neutral':h<13||h>=348?'red':h<40?'orange':h<53?'gold':h<68?'yellow':
   h<95?'yellow-green':h<153?'green':h<176?'blue-green':h<197?'cyan':h<238?'blue':h<262?'blue-violet':
   h<286?'violet':h<323?'purple':'pink'
  const tone=light<.28?'Dark':light>.71?'Light':'Medium'
  return {hue,tone,strength:hue==='neutral'?'':s<.29?'muted':s<.64?'moderate':'strong'}
 }
 function assess(a,f,areas=[]){
  const opal=['Lab opal','Opal'].includes(a.mat),special=opal||a.field?.phenomenon
  const size=Math.round(Math.min(f.V,f.nativeV||f.sourceV||f.V))
  const blur=f.focus<.36,glare=f.glare>.025,badEdge=f.fill<.60
  const low=blur||glare||badEdge||size<90
  const reason=glare?'Glare':blur?'Soft focus':badEdge?'Check outline':size<90?'Small image':''
  const tag=(reason?reason+' · ':'')+size+' px wide'
  const usable=areas.filter(z=>z.tag<3&&z.share>=.025)
  const middle=usable.find(z=>z.tag===1&&Math.hypot(z.u,z.v)<.48)
  const clue=middle||usable[0]
  let cut,next
  if(special){
   cut=opal?'Play-of-color study':'Surface study'
   next=opal?'Compare the color patches in two views. For a closer look, rock the oval against a dark background under one fixed light.':'Check the edge in a side view for joins or layers.'
  }else if(a.ring){
   cut='Setting limits the view'
   next='Change the light while the ring stays still. Compare dark areas with the prongs.'
  }else if(size<55||blur||glare||badEdge){
   cut=clue&&!glare&&!badEdge?(middle?'Pale center':clue.tag===1?'Pale patch':'Dark patch')+' · uncertain':'Inconclusive'
   next=glare?'Diffuse the lamp and retake the same view.':blur?'Refocus on the face of the stone. Hold the camera steady.':badEdge?'Trace the rim in Photo tools before comparing the cut.':'Move closer for a face-up shot. The image is too small to judge individual facets.'
   if(clue&&clue.repeat>=2&&!glare&&!badEdge)next='Similar patch in '+clue.repeat+' of '+clue.total+' nearby frames. '+next
  }else if(clue){
   const repeated=clue.total>=2&&clue.repeat>=2
   cut=middle?'Pale center':clue.tag===1?'Pale area':'Dark area'
   const extent=Math.round(100*clue.share)+'% of the sampled interior'
   const evidence=repeated?'Similar in '+clue.repeat+' of '+clue.total+' nearby frames. ':'About '+extent+'. '
   next=evidence+(clue.tag===1?'Move a thin dark line under the loose stone. If you see it through the patch face up, check for a window.':'Move the phone slightly. A dark patch that follows it may be a reflection.')
  }else{
   cut=low?'Limited detail':'No broad patch flagged'
   next=low?'Try a closer view before judging the cut.':'Check the center through a small tilt. A clean image alone cannot establish good light return.'
  }
  return {tag,low,cut,next}
 }
 function proof(a){
  const x=Evidence.read(a),r=Evidence.result(x)
  txt('firstOrigin',r.linked?'Report entry · '+x.origin:a.mat==='Lab opal'?'Lab label · unverified':'Unverified')
  txt('firstTreatment',r.linked&&x.treat.trim()?'Report entry · '+x.treat.trim():'Unverified')
  const notes=[]
  if(x.seller.trim())notes.push('Seller claim · '+x.seller.trim())
  if(r.linked)notes.push('Entered report · '+x.lab+' '+x.number+' · '+x.reported+'. The app does not authenticate reports.')
  if(x.flags.length)notes.push(x.flags.length+' observation'+(x.flags.length===1?'':'s')+' saved for review.')
  notes.push('A camera image cannot establish growth origin or treatment. '+Evidence.advice(a.mat)[1])
  txt('firstProof',notes.join(' '))
  txt('firstCheck',Evidence.advice(a.mat)[0])
 }
 function render(a,f,areas){
  if(a.demo||!f){$('firstRead').hidden=true;return}
  const c=color(f.rgb),q=assess(a,f,areas)
  txt('firstColor',c?c.hue[0].toUpperCase()+c.hue.slice(1):'Unknown')
  txt('firstTone',c?c.tone+' tone'+(c.strength?' · '+c.strength+' saturation':''):'No recorded color')
  $('firstSwatch').style.background=c?'rgb('+f.rgb.join(',')+')':'transparent'
  txt('firstQuality',q.tag)
  $('firstQuality').classList.toggle('limited',q.low)
  txt('firstCut',q.cut);txt('firstNext',q.next)
  proof(a)
  $('firstRead').hidden=false
 }
 return {color,assess,proof,render}
})()
if(typeof module!=='undefined')module.exports=FirstRead
