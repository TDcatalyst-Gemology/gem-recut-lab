'use strict'
// User observations and reported findings stay separate. Image statistics,
// price, appearance and the simulated design never assign a growth origin.
const Evidence=(()=>{
 const origins=['Unknown','Natural','Laboratory-grown','Imitation','Assembled','Inconclusive']
 const guide={
  corundum:['Heat, diffusion and fracture filling','Curved internal growth bands can prompt a flame-fusion check. Flashes along a fissure or bubbles in it merit a filling check. Reflections can mimic both.','Ask a gemologist to examine growth structures and fractures under magnification. Ask the lab about heat and diffusion separately.','gems-gemology/summer-2019-microworld-curved-banding-flame-fusion-synthetic-sapphires'],
  Emerald:['Clarity enhancement with oil or resin','A fissure that reaches the surface can contain filler. Its appearance alone cannot establish the substance or amount.','Ask about natural versus grown origin and the extent of clarity enhancement.','gia-faq-type-filler-emerald-frature'],
  Aquamarine:['Heating to reduce a green tint','Blue color and a pale center cannot establish heat history or growth origin. A window is a separate optical question.','Check the material first. Ask whether heat is detectable for this specimen. Keep the treatment status open if the lab cannot tell.'],
  Tourmaline:['Heat or irradiation to modify color','Bands of color and dark ends can be part of the crystal or viewing geometry. Neither establishes treatment.','Compare under diffuse light from both ends. Ask what color treatments the lab can assess for this variety.'],
  Topaz:['Irradiation, heat and surface coating','A patch of uneven surface color deserves a closer look at facet junctions. Blue alone cannot establish color history.','Request a coating inspection and ask what can be established about color origin.'],
  quartz:['Heat, irradiation or color added in fractures','Color zones do not distinguish mined from grown quartz on a phone. Heating amethyst can produce citrine.','Ask for quartz identification and whether growth features or spectroscopy can resolve the question.'],
  opal:['Impregnation, smoke or dye, plus possible assembly','A straight join seen from the side can suggest multiple layers. Play-of-color alone does not resolve natural versus synthetic origin.','Inspect a side view for a cap or backing. Ask separately about growth, assembly and treatment.','opal/buyers-guide'],
  Diamond:['Color modification and clarity enhancement','Natural and laboratory-grown diamonds can look identical. A sparkle video cannot distinguish them.','Request a diamond identification or screening test. A referral result means further testing is needed.','gia-news-research/difference-between-natural-laboratory-grown-diamonds'],
  Tanzanite:['Heat to alter color','Color can change with the viewing direction. A blue or violet appearance cannot establish heat history.','Ask what color history, if any, a lab can substantiate.'],
  Peridot:['Material identity first','Surface reflections and internal specks can look similar in a small image. A clean appearance gives no assurance of origin.','Ask a gemologist to establish the material by optical testing before interpreting the inclusions.'],
  Garnet:['Garnet variety and possible fracture filling','Bright red, green and orange colors occur in different materials. A dark end or attractive hue cannot establish a variety.','Ask for a species or variety identification. Have any surface-reaching fractures examined.'],
  generic:['Material identity, imitation and assembly','Look for a surface film, a join visible from the side, or a feature that remains in the same place under different lighting. These are leads only.','Set the assumed material in Stone details. Ask a gemologist to identify the material and choose suitable tests for filling, coatings or color modification.']
 }
 const cues=[
  ['flash','Colored flash along a crack','Ask about glass, resin or oil in that fracture. Internal reflections can also flash.'],
  ['bubble','Round bubble-like feature','Ask whether it is a fluid inclusion, a feature of glass or grown material, or a bubble in filler.'],
  ['band','Curved or repeated bands','Check the feature through more than one facet. A gemologist can distinguish internal growth from polishing lines or reflections.'],
  ['surface','Uneven surface color or wear','Request examination of facet edges for a film or coating.'],
  ['join','Straight seam or backing layer','Ask whether this is an assembled gem, including a doublet or triplet.'],
  ['crack','Fracture reaching the surface','Have its depth and any filler checked before considering a recut.']
 ]
 function advice(mat){
  let key=['Ruby','Sapphire'].includes(mat)?'corundum':['Amethyst','Citrine','Quartz'].includes(mat)?'quartz':['Opal','Lab opal'].includes(mat)?'opal':mat
  return Object.hasOwn(guide,key)?guide[key]:guide.generic
 }
 function read(a){
  let x=a.proof||{},s=k=>typeof x[k]==='string'?x[k].slice(0,500):''
  return {seller:s('seller'),lab:s('lab'),number:s('number'),reported:s('reported'),treat:s('treat'),matched:x.matched===true,origin:origins.includes(x.origin)?x.origin:'Unknown',note:s('note'),flags:cues.filter(t=>Array.isArray(x.flags)&&x.flags.includes(t[0])).map(t=>t[0]),macro:x.macro||null,pt:Array.isArray(x.pt)&&x.pt.length===2&&x.pt.every(t=>Number.isFinite(t)&&t>=0&&t<=1)?x.pt:null,ref:x.ref||''}
 }
 function result(x){
  let linked=!!(x.matched&&x.lab.trim()&&x.number.trim()&&x.reported.trim())
  let status=linked?'Your report entry · '+x.origin:'Growth origin unknown'
  let treat=linked&&x.treat.trim()?x.treat.trim():'Treatment unknown'
  return {status,treat,linked}
 }
 function label(){
  let p=read(active),r=result(p)
  txt('proofStatus',r.linked?'Report entry · '+p.origin:'Unverified')
  $('proofOpen').classList.toggle('hasEvidence',r.linked)
 }
 function caution(a){
  let x=read(a),r=result(x)
  if(x.flags.some(q=>['flash','join','crack','surface'].includes(q)))return 'You flagged a possible fracture, coating or join. Check it with a cutter before relying on this estimate.'
  if(r.linked&&(x.origin==='Imitation'||x.origin==='Assembled'||x.origin==='Laboratory-grown'||x.treat.trim()))return 'Check the material, construction and treatment against your report. Enter comparable prices for that exact material.'
  return 'The scan cannot establish growth origin or treatment. Prices are illustrative.'
 }
 function open(){
  let a=active,x=read(a),f=capture(),[title,what,next,article]=advice(a.mat)
  let material=a.mat==='Lab opal'?'Opal · lab-grown label unverified':a.mat==='Unknown'?'Material unknown':a.mat+' assumed'
  show('Identity & treatments','<div class="tag proofTag">'+esc(a.title)+' · '+esc(material)+'</div>'+
  '<section class=proofCard><b id=originRead></b><div id=treatmentRead></div><p id=reportLimit class=small></p></section>'+
  '<p>Growth and treatment are separate questions. A natural stone can be treated. A lab-grown crystal can also be treated. A phone scan cannot settle either question.</p>'+
  '<h3>What to check</h3><b>'+esc(title)+'</b><p>'+esc(what)+'</p><p>'+esc(next)+'</p>'+
  (a.ring?'<p class=call>The setting may hide the girdle, back and joins. Record what the mounting conceals.</p>':'')+
  '<details class=proofPart id=proofPhoto><summary>Inspect the original or add a macro photo</summary>'+
  '<div id=proofStage><canvas id=proofPic width=620 height=390></canvas><canvas id=proofZoom width=620 height=270></canvas></div>'+
  '<div id=proofPixels class=small></div><div class=actions><button id=chooseMacro>Add close-up</button><button id=discardMacro hidden>Use scan again</button><input hidden id=macroFile type=file accept="image/*"></div>'+
  '<p class=small>Tap the upper photo to magnify a spot. Use a loupe or macro lens with side lighting. Focus inside the stone, then check the same area from another angle. The lower view enlarges original pixels without sharpening.</p></details>'+
  '<details class=proofPart><summary>Record visible clues</summary><p>Choose only what you can see.</p><div class=cueGrid>'+cues.map(([key,name])=>'<label><input type=checkbox data-clue="'+key+'" '+(x.flags.includes(key)?'checked':'')+'>'+esc(name)+'</label>').join('')+'</div>'+
  '<div id=clueResult role=status></div><label>Observation<input maxlength=500 id=proofNote placeholder="Where did the feature appear?"></label></details>'+
  '<details class=proofPart><summary>Seller disclosure and lab report</summary>'+
  '<label>Seller’s description<textarea maxlength=500 rows=2 id=sellerText placeholder="Keep any claims in the seller’s words"></textarea></label>'+
  '<h3>Independent lab report</h3><div class=fields><label>Lab name<input id=labName maxlength=120></label><label>Report number<input id=labNumber maxlength=120></label></div>'+
  '<div class=fields><label>Material on report<input id=reportStone maxlength=160></label><label>Growth or construction<select id=labOrigin>'+opts(origins,x.origin)+'</select></label></div>'+
  '<label>Treatment wording<textarea maxlength=500 id=labTreat rows=2 placeholder="Copy the exact wording, including any limitations"></textarea></label>'+
  '<p class=small>Check the number with the issuing lab. Compare the dimensions, shape, weight and photo with this stone. A database match alone cannot link the report to the stone in your hand.</p>'+
  '<a target=_blank rel=noopener href="https://www.gia.edu/report-check-landing">GIA Report Check ↗</a>'+
  '<label><input id=reportMatch type=checkbox> I checked the report and matched it to this stone</label><p class=small>“No indications” only describes what the lab could detect.</p></details>'+
  '<div class="actions proofActions"><button id=saveProof class=primary>Apply to this stone</button><button id=proofStore>Save in Notebook</button></div>'+
  '<p class=small>Apply keeps the entry in this session. Open Notebook or export the collection to retain it. Images stay on this device.</p>'+
  '<p class="small proofRefs">GIA guidance · <a href="https://www.gia.edu/analysis-grading-sample-report-colored-stone" target=_blank rel=noopener>Reports</a> · <a href="https://www.gia.edu/gem-treatment" target=_blank rel=noopener>Treatments</a> · <a href="https://www.gia.edu/gia-news-research/guide-how-gia-analyzes-colored-stones" target=_blank rel=noopener>Lab methods</a>'+(article?' · <a href="https://www.gia.edu/'+article+'" target=_blank rel=noopener>Material notes</a>':'')+'</p>')
  const ids={sellerText:'seller',labName:'lab',labNumber:'number',reportStone:'reported',labOrigin:'origin',labTreat:'treat',proofNote:'note'}
  for(let [id,key] of Object.entries(ids))$(id).value=x[key]
  $('reportMatch').checked=x.matched
  function update(){
   for(let [id,key] of Object.entries(ids))x[key]=$(id).value
   x.matched=$('reportMatch').checked;x.flags=$$('[data-clue]:checked').map(t=>t.dataset.clue)
   let r=result(x)
   txt('originRead',r.status);txt('treatmentRead',r.treat)
   txt('reportLimit',r.linked?'Transcribed by you · '+x.reported+' · '+x.lab+' '+x.number+'. This app has not authenticated the report.':x.matched?'Add the lab, report number and material for a linked entry.':x.flags.length||x.seller?'Observations and seller claims are leads. No matched report entered.':'No matched lab report entered.')
   $('clueResult').replaceChildren()
   for(let [key,,note] of cues)if(x.flags.includes(key)){let p=mk('p','call');p.textContent=note;$('clueResult').append(p)}
  }
  $('content').oninput=e=>{if(['labName','labNumber','reportStone','labOrigin','labTreat'].includes(e.target.id))$('reportMatch').checked=false;update()}
  update()
  let picture=null,view=null,token=0
  function paint(){
   let c=$('proofPic'),z=$('proofZoom')
   if(!c||!picture)return
   let g=c.getContext('2d'),l=z.getContext('2d'),w=picture.width,h=picture.height,ratio=Math.min(c.width/w,c.height/h)
   let X=(c.width-w*ratio)/2,Y=(c.height-h*ratio)/2
   view={X,Y,W:w*ratio,H:h*ratio}
   let [u,v]=x.pt||[.5,.5],k=Math.max(3*ratio,2)
   g.fillStyle=l.fillStyle='#102837';g.fillRect(0,0,c.width,c.height);l.fillRect(0,0,z.width,z.height)
   g.drawImage(picture,X,Y,w*ratio,h*ratio);circle(g,X+u*w*ratio,Y+v*h*ratio,17,'','#ffe487',3)
   l.drawImage(picture,z.width/2-w*u*k,z.height/2-h*v*k,w*k,h*k)
   txt('proofPixels',(x.macro?'Close-up · '+w+' × '+h+' px':Math.round(f.V)+' px across the gem')+' · '+fmt(k/ratio,1)+'× view'+(!x.macro&&f.V<100?' · Too small for fine inclusion work.':''))
  }
  async function source(){
   let id=++token
   $('discardMacro').hidden=!x.macro;$('proofStage').hidden=!(x.macro||f)
   if(!x.macro&&!f){txt('proofPixels','A rendered example contains no physical inclusions. Add an actual close-up.');return}
   let ref=x.macro?'macro':'frame-'+a.pick
   if(x.ref!==ref){x.ref=ref;x.pt=null}
   try{let im=await loading(x.macro||f.src);if(id===token&&$('proofPic')){picture=im;paint()}}
   catch{if($('proofPixels'))txt('proofPixels','Could not load the view. Try a JPEG.')}
  }
  $('proofPic').onclick=e=>{
   if(!view)return
   let [u,v]=pos(e,$('proofPic'))
   x.pt=[clamp((u-view.X)/view.W),clamp((v-view.Y)/view.H)]
   paint()
  }
  $('chooseMacro').onclick=()=>$('macroFile').click()
  $('discardMacro').onclick=()=>{x.macro=null;x.pt=null;source()}
  $('macroFile').onchange=async e=>{
   let file=e.target.files[0];e.target.value='';if(!file)return
   let url=URL.createObjectURL(file),id=++token
   try{
    let im=await loading(url);if(id!==token||!$('macroFile'))return
    let c=resized(im,1550),src=c.toDataURL('image/jpeg',.97)
    if(src.length>=4000000)src=c.toDataURL('image/jpeg',.90)
    if(!validImage(src))throw Error()
    x.macro=src;x.pt=null;source()
   }catch{if($('proofPixels'))txt('proofPixels','Choose a smaller JPEG or PNG.')}
   finally{images.delete(url);URL.revokeObjectURL(url)}
  }
  source()
  function apply(save){
   update();a.proof=x;label();if(active===a&&screen==='inspect')FirstRead.proof(a);closeBox()
   if(screen==='cut')Economics.update();if(screen==='book')bookPage()
   if(save)saveStone();else toast('Evidence added to this stone for this session.')
  }
  $('saveProof').onclick=()=>apply(false);$('proofStore').onclick=()=>apply(true)
 }
 $('proofOpen').onclick=open
 return {open,label,caution,read,result,advice}
})()
