'use strict'
// The guide takes its contents from the controls the user actually has.
// Finding a control is deliberately separate from activating it.
const ButtonGuide=(()=>{
 const copy=Object.fromEntries(`
view-inspect|See the current stone face up. Choose a patch or tap an unmarked spot to pin it.
view-profiles|Estimate pavilion depth from two side views. Start with a loose stone photographed face up.
view-model|Rotate a simulated stone. Tap a facet and follow its light path one step at a time.
view-cut|Compare possible recuts and their trade-offs in light, retained volume and cost.
view-book|Write observations, save on this device or open a previous study.
view-ideal|Match the shape and material to a reference cut. Tap the same spot on either side to compare paths.
view-sweep|Reconstruct the outer shape from views taken around a stone on the printed card.
view-facets|Measure one facet by matching three corners in two or three calibrated photos.
guide|Read the illustrated steps for this task and jump back to the tool.
buttonGuide modalGuide|Find controls on this screen and see how to use them.
guideClose|Return to your work without selecting anything.
openManual|Open the chapter for this screen or choose another lesson.
newStone|Choose a photo, video, saved scanbook or practice stone. Save important work before replacing the tray.
trayToggle|Show or hide the stones in this session. Pick a thumbnail to switch stones.
detailsBtn|Edit the name, outline and assumed material. This changes the simulation.
proofOpen|Record a report, close-up or seller claim. A photo alone cannot establish origin or treatment.
compareOpen|Line up two frames, or compare one photo before and after processing. Tap either to magnify the same location.
movOpen|Follow a patch through a clip. Check whether pale or dark areas persist as the angle changes.
openLab movTest|Move a dark line behind the stone to test whether you see the background through it.
method|Review what the app can measure and what stays on your device.
startQuiz|Test your interpretation of the current stone with short questions and explanations.
layers-plain|Remove marks from the main view. Photo tools controls how the crop is processed.
layers-flags|Show pale areas, shadow and glare on a photo, or simulated exits on a practice model.
layers-predict|Overlay simulated exits on your photo. Coral suggests where to check for a window.
hold|Keep a finger or the space bar down to hide processing and marks. Release to compare.
detailModes-raw|Show the original crop underneath any marks.
detailModes-clear|Use the enhanced crop. Verify fine lines against the original pixels.
detailModes-split|Slide the divider to compare the original and enhanced crop.
boundary|Redraw the rim by tapping at least four points. Applying it resets scale, profiles and pins.
pinMode|Turn on precise placement, then tap even inside a highlighted patch. The latest three pins stay with each frame.
align|Turn the model end for end when its tip and the photo point in opposite directions. The photo stays still.
exportImage|Download a labeled PNG of the current inspection, including visible marks.
exportClean|Save the original cropped image without any marks or processing.
saveDetail|Download a processed crop without the inspection overlay.
resumeCard|Reopen the last locally saved study with its stored frame and settings.
tryLight|Compare this practice cut with a reference using the same outline and material.
tryGarnet|See an aquamarine and garnet at the same tilt, with a point chosen to show different paths.
topImport restore fromReport|Open a saved JSON study, replay PNG or companion scanbook PDF. A screenshot works only as an image.
how|Decode each mark and learn which observations need a second view.
action|Trace the selected area in the 3D lab. The path comes from assumed facets.
idealHere|Compare the fixed photo and the ideal model at the same relative position. Practice uses two models.
idealViews|Compare actual views when this material is unsuitable for transparent ray tracing.
idealPhoto|Put the recorded crop next to the reference. The two ray sketches remain simulations.
idealModes-models|Show both cuts with the same tilt and lighting. Play rocks them together.
idealModes-exits|Replace simulated color with exit surfaces. Mint reaches the top and coral reaches the bottom.
idealPlay|In Photo + ideal, tilt only the model on the right. In Models and Exit maps, tilt both together.
idealZero|Stop at 0° to see which patches remain visible straight on.
rayReplay|Hold the tilt still and watch light travel from the environment toward the viewer. Tap again to stop.
anotherRay|Choose a different point on both stones at this tilt. The app looks for a different exit on the left.
findContrast|Jump to a tilt where the two rays leave through different surfaces. The marker stays fixed.
idealNext|Step to the next aligned crop from the clip. The camera angle is unknown.
photoPin|Transfer this relative spot to the recorded frame and open Inspect. Save in Notebook to keep it.
idealReset|Go back to the starting spot, or the shared example point when comparing two stones.
idealLight|Rotate the studio lighting by 60° without changing the cut, marker or tilt.
idealSave|Download a still of the two views and their simulated ray paths.
restoreIdeal|Replace the second stone with a matched reference for the stone on the left.
idealRecut|Check which alternatives could fit inside the starting model. The ideal reference can need more material.
pairLayers-color|See the views in color. With one photo, A is original and B is enhanced.
pairLayers-raw|Compare unprocessed crops to check detail that may come from sharpening.
pairLayers-tone|Remove color to compare bright and dark areas side by side.
pairLayers-flags|Show detected pale, dark and glare patches. Check if they move between views.
pairRotate|Turn B clockwise a quarter turn to line up a recognizable feature with A.
pairZoom|Enlarge both views around the marker. Tap again to see the full outlines.
pairClear|Center both markers, undo rotation and restore full size. Your saved pins are unchanged.
pairInspect|Open A in Inspect. A spot you chose on the photo becomes a pin.
pairMotion|Track the spot on A through other video frames. Practice uses an example sequence.
quizReview|Leave the quiz and inspect the two views together.
testModes-demo|Try the moving-line experiment on a simulated stone first.
testModes-record testStart|Open the real line test. Keep the stone and camera still and move the paper behind the stone.
simLayers-line|Show the line through the simulated stone and move it with the slider.
simLayers-motion|Reveal which regions change when the simulated line moves.
simLayers-exit|Highlight rays that escape below. Compare this map with the line response.
stripePlay|Start or stop the moving dark line. Watch the center of the stone.
stripeCenter|Stop the line at the middle of the stone.
simShallow|Set a shallow 35° pavilion in this experiment. Look for the paper showing through.
simDeep|Test a steeper 43° pavilion and compare the response with 35°.
simReset|Reload the starting model for the line experiment. This leaves the stone unchanged.
pickStripe|Choose a fixed-camera clip or sequence with only the background moving.
recordSwitch-mask|See where the image changed with the line. Glare or movement can imitate a response.
recordSwitch-clean|Hide the test overlay and check the unmarked image.
recordSwitch-guide|Check whether the four reference circles and the outline are in the right place.
toNotes|Copy the finding to the current notes. Use Save stone in Notebook to keep it.
saveTest|Download the response map with the test result and its limitations.
movLayers-photo|Hide tracking marks and study just the recorded colors.
movLayers-mark|Outline the patch being tracked. Tap the image to move it.
movLayers-repeat|See how often each region shows the selected pattern across aligned views. Needs three other views.
movPlay|Play or pause the accepted frames in sequence. Drag the slider for one frame.
movFlip|Turn a misaligned view 180° to match the reference. The reference itself stays fixed.
movUse|Pin the tracked patch on this frame and open it in Inspect.
movMatch|Compare the tracked region on a matched optical reference.
movReset|Return to the original reference frame and starting patch.
movExport|Save a still report for viewing. It does not contain a reopenable study.
movSave|Save an image with embedded study data. Reopen the original file using Open scanbook.
movKinds-1|Check how often the selected area looks pale relative to the rest of the stone.
movKinds-2|Check how often the selected area stays dark. Try changing the lighting before judging the cut.
movRecut|Test alternatives for this patch or run a full simulation in practice mode.
calibrate|Set the scale from a known length in the same plane as the gem. Without it dimensions are relative.
reviewModel|View the current proportions in 3D. Check whether depth was measured or assumed.
scanLoad|Choose photos or a video sweep of the table-down stone with the reference card visible.
scanPair|Reuse the calibrated images from Facet angle as the start of a scan.
scanExample|Try the generated sweep. Exclude a view or reveal the tips to see how the shape changes.
solidModes-hull|Show the largest shape consistent with the traced outlines.
solidModes-model|Compare a faceted template fitted inside the estimated shape.
resetScan resetPoseF|Reset the 3D viewing angle without changing your measurements.
objScan|Download the reconstructed geometry as an OBJ file for a 3D viewer.
practiceF|Try matching corners on generated reference photos with known measurements.
addF|Work from your own card photos. Start with a face-up photo of a loose stone.
materialF|Choose the assumed material for the critical angle test. The measured corners stay fixed.
exportF|Download measured facet patches as a 3D OBJ mesh.
csvF|Download the measured angles, uncertainty and matching errors as a CSV table.
saveF saveNotes|Save this stone, its settings and your notes in this browser. Export a copy to move devices.
thirdF|Add another calibrated view to cross-check the same three corners.
modes-gem|Render the cut under studio lighting. Use the light slider to move the reflections.
modes-map|Color each point by the surface the ray exits. Tap a color to inspect one path.
modes-wire|See facet edges without shading. Tap a facet to read its slope.
poses-face|Look straight down through the top facet.
poses-side|See the height of the crown and the depth below the rim.
poses-base|Look up at the pavilion from underneath the stone.
spin|Rock the model through a short tilt. Stop it before stepping through a ray.
hd|Render one high-resolution still. Save HD PNG appears when it is ready.
hdSave|Download the completed high-resolution render. Changing the view clears it.
obj|Download the current simulated cut as a 3D OBJ file.
surfaces-0|Place a dark background under the studio model to check for dark patches.
surfaces-1|Switch to a white backing. Look for changes in the same area.
surfaces-2|Put a stripe behind the model to see where background light can come through.
stepRay|Step from the viewer into the stone, one interaction at a time. Show full path resets the sequence.
reset|Restore the model’s starting proportions after trial edits.
onPhoto|Project the current model’s exit map onto the selected photo. Alignment is approximate.
runCut|Search for alternative cuts and compare upward light, bottom exits and how much material might remain.
clearPatch|Remove the tracked-area constraint and rerun the search for the whole stone.
returnMotion|Reopen the tracked frames and the selected patch.
exportCases|Download the tested optical and fit scenarios as a CSV table.
useRobust|Select the highest-ranked qualifying alternative at the current volume threshold.
revealModes-gem|Compare appearance in simulated studio light. Slide the divider across the stone.
revealModes-map|Compare exit surfaces at the same scale, using the divider.
previewCut|Load the selected alternative in 3D. Return to Recut to see the results again.
seeChanges|Overlay the predicted change on the current outline. This is a model comparison.
returnCut|Put the starting cut back into the 3D lab.
rotateWipe|Move the simulated light to see which modeled facets flash. The photograph is unchanged.
saveWipe|Download the current split view with its labels and assumptions.
compareValue|Select the best estimated net result among designs passing the optical screen.
econCSV|Export the cost and value assumptions and estimated outcomes as a CSV spreadsheet.
resetCash|Clear your pricing overrides for this stone. Undo reset restores the previous entries.
undoCash|Restore the amounts from before this stone’s most recent reset.
keepTray|Save every stone in this session to this browser’s Notebook.
backup|Download this study as JSON. Reopen it through Open scanbook on another device.
saveCollection|Download all the stones in the tray together as one JSON file.
print|Open the device print dialog for a report. Use Export stone for a reopenable file.
closeModal|Close this panel without applying pending form changes.
closeGuide|Close the Playbook and go back to your study.
pickMedia|Choose a photo or video with these settings. Use Mark by hand for a hard-to-see edge.
myTray|Open the seven recorded stones. Save any changes to your current tray first.
samples|Replace the session tray with six simulated examples and your opal photos. Save your current studies first.
cancelRank|Stop scanning and return to the video so you can choose one frame yourself.
retryMedia|Open the file picker again with the same capture settings.
acceptFace|Apply the marked boundary. Use at least four well-spaced points around the rim.
fixFace|Ignore the suggested outlines and draw your own on the original image.
undoPt|Remove your last outline point. Tap the rim to replace it.
restartPt|Clear the points in this draft and start the outline again.
detailSave|Update the current study. Save stone in Notebook to keep changes after closing.
profileOK|Apply these rim and tip marks to the depth estimate.
resetProfile|Remove the three profile marks so you can place them again.
back3|Leave this measurement and return to the profiles.
useScale|Apply the length between the two marks to estimate the stone’s width.
applyF|Use this material’s index to recalculate the reflection test.
newFaceF loadFaceF|Start with a face-up photo, then return to measure a facet.
chooseMacro|Attach a close-up of a feature to the evidence for this stone.
discardMacro|Remove the attached close-up from the draft.
saveProof|Apply the evidence to this session. You can save the study later in Notebook.
proofStore|Apply these observations and save the whole stone in this browser.
closeArea|Return to the selected patch without using a trial model.
loadArea|Open the selected trial proportions and trace this relative spot in 3D.
`.trim().split('\n').flatMap(row=>{
  const [ids,s]=row.split('|')
  return ids.split(' ').map(id=>[id,s])
 }))
 const tasks=[
  [/^Try a shallow/,'Reduce pavilion depth in a trial model and check for more coral at the center.'],
  [/^Compare a step/,'Try parallel tiers and look for long bands of brightness or leakage.'],
  [/^Change the material/,'Toggle the example material between sapphire and aquamarine and compare critical angles.'],
  [/^Save stone$/,copy.saveNotes],
  [/^Use frame$|^Use this frame/,'Take the currently paused frame as your source image.'],
  [/^Mark this frame/,'Pause the video here and trace the rim by hand.'],
  [/^Find clearest/,'Search this clip for sharp, large views with less glare.'],
  [/^See light/,copy.idealHere],
  [/^Review$/,'Jump to the observations on this area to decide what to test next.'],
  [/^Remove pin/,'Remove the selected marker from this frame. Other pins stay in place.'],
  [/^Find detail/,'Compare the same patch across the clip to find a clearer view.'],
  [/^Inspect here/,'Open this crop with the corresponding spot marked.'],
  [/^Test 27/,'See whether this patch behaves consistently across 27 assumed facet designs.'],
  [/^Use fit/,'Seed the recut search with the proportions estimated from this sweep.'],
  [/^Inspect photos/,'Return to the main image for this stone.'],
  [/^Trace edge/,'Tap successive points around the visible rim, then choose Use outline.'],
  [/^Use outline/,'Use your traced edge instead of the detected boundary. Add points until the button is enabled.'],
  [/^Auto outline/,'Revert to the automatically detected boundary for this frame.'],
  [/^(Move|Mark) tip/,'Tap the lowest pavilion point in this view to constrain the reconstruction.'],
  [/^Clear tip/,'Remove this tip measurement and recompute the shape.'],
  [/^(Include|Exclude)$/,'Toggle whether this view contributes to the shape estimate.'],
  [/^(Reveal|Hide) known/,'Rebuild the example with or without the exact tip positions.'],
  [/^Check response|^Run again/,'Measure how each area responds as the background line moves.'],
  [/^Confirm card/,'Calibrate this view using the nine marked reference dots.'],
  [/^Check dots/,'Check the nine reference dots in order before matching corners.'],
  [/^Clear dots/,'Discard the draft reference marks and start again.'],
  [/^Clear this view/,'Clear the corners in this view only.'],
  [/^Undo/,'Remove the most recent mark and keep the earlier ones.'],
  [/^Cancel/,'Discard this unfinished edit and return to the previous view.'],
  [/^Zoom to stone|^Show full card/,'Switch between the complete card and a close-up for precise corner placement.'],
  [/^(Hide|Show) targets/,'Toggle the suggested corners in this example.'],
  [/^Clear pair/,'Start a new set of facet photos. Save the study first to keep your work.'],
  [/^Remove third/,'Go back to using the first two camera views.'],
  [/^Keep facet/,'Add this matched triangle to the measured patches for this session.'],
  [/^Clear corners/,'Discard the current set of three marks across the views.'],
  [/^Test a mismatch|^Restore matches/,'Compare a deliberately misplaced corner with the correct example to see how the check works.'],
  [/^Facet \d/,'Load the three corners of this saved facet for review.'],
  [/^Remove$/,'Remove this measured patch from the list.'],
  [/^Choose photo/,'Select a clear view of the stone and its calibration card.'],
  [/^Continue to/,'Mark the same three corners in the next image, in the same order.'],
  [/^Delete$/,'Delete this saved study from this browser after confirmation.'],
  [/^Back to compare$/,copy.quizReview],
  [/^Try again/,'Restart the quiz for the current stone.'],
  [/^Next question|^See score|^See result|^Finish/,'Continue after reading the explanation.']
 ]
 function key(b){
  if(b.id)return b.id
  const ds=b.dataset
  if(ds.guide)return 'guide'
  if(ds.view)return 'view-'+ds.view
  return b.parentElement.id+'-'+Object.values(ds)[0]
 }
 function label(b){
  return b.getAttribute('aria-label')||b.textContent.trim().replace(/\s+/g,' ').slice(0,70)||b.title
 }
 function explain(b){
  if(b.id==='tryLight'&&active===examples[6])return 'Watch an amethyst ray exit through the bottom and compare two reflections in the matched reference.'
  if(b.id==='action'&&!areas[spot]&&layer!=='change'&&!active.field?.phenomenon)return 'Open the 3D lab with the current model. Tap a facet there to start a ray.'
  if(b.id==='action'&&layer==='change')return 'Return to the current recut comparison and its assumptions.'
  if(b.id==='action'&&active.field?.phenomenon)return copy.compareOpen
  if(['addF','scanLoad'].includes(b.id)){
   if(label(b).includes('Back to'))return 'Leave practice and return to the photos for your own stone.'
   if(label(b).includes('Start a loose'))return 'Open Add stone to start from a face-up view of a loose gem.'
   if(label(b)==='Stop')return 'Stop importing the sweep and keep the previous scan.'
  }
  if(b.id==='pairMotion'&&active.demo)return 'Open an example sequence and practice tracking a changing patch.'
  if(b.id==='hold'&&active.demo)return 'Hold to hide the exit overlay and see the modeled appearance.'
  const direct=copy[key(b)]
  if(direct)return direct
  const name=label(b),rule=tasks.find(([re])=>re.test(name))
  if(rule)return rule[1]
  return ([
   ['#tray,#photoTray','Select this stone. Other candidates stay in the session tray.'],
   ['#checks','Choose this side view. Mark the two ends of the lower rim, then the bottom tip.'],
   ['#entries','Reopen this saved study with its images, settings and notes.'],
   ['#spots,.spot','Select the numbered area to read its interpretation and available tests.'],
   ['#frameBox','Open this frame with its own saved pins and outline.'],
   ['#motion','Pause the sequence and review the selected frame.'],
   ['#sweep','Inspect this view and correct the silhouette or tip if necessary.'],
   ['#facets','Switch camera views and match the corners in the same order.'],
   ['#fieldTest','Inspect this recorded frame and check the reference circles.'],
   ['#fieldQuiz','Choose an answer to see the explanation.'],
   ['#cut','Select this design to update the light, fit and cost comparison.'],
   ['#chapterList','Open this chapter of the Playbook.'],
   ['#chapterBody','Continue the lesson or open its tool.'],
   ['#casesArea,#content table,#content .scenarios','Choose this trial to review the effect on the selected patch.']
  ].find(([selector])=>b.closest(selector))||[])[1]
 }
 function cue(text){txt('nextTip',text)}
 function sync(where,lesson){
  const special=active.field?.phenomenon,blocked=active.ring||special
  const prompts={
   inspect:layer==='change'?'Mint shows predicted gain. Red shows loss. Select Highlights to mark a new spot.':active.demo?'Tap the gem to trace light, or choose Add stone.':special?'Compare how the surface changes in different views. Record any evidence under Identity & treatments.':'Choose Highlights to find patches or Ideal cut to compare your photo with a model.',
   ideal:special?'Use Compare to check the surface in recorded images.':'Select a spot and compare its simulated paths.',
   profiles:blocked?'Use Inspect to study the visible face. Depth needs an unobstructed underside.':active.demo?'For a hands-on example choose 3D scan or Facet angle. Profiles needs your own photo.':'Choose Short width, mark the two rim ends and tip, then repeat from the other side.',
   sweep:'Start with Example. Select a view, trace its edge and see how the 3D shape changes.',
   facets:'Try the example first. Match the same three corners in each view, in the same order.',
   model:'Drag to rotate. Tap a facet, then choose Follow ray below the model to step through the path.',
   cut:blocked||active.checked&&!active.checked.ok?'Read the limitation below before using any estimates.':plan?.list?'Pick a design, slide the divider and compare light, retained volume and cost.':'Choose Compare designs. Check the estimated volume left before comparing costs.',
   book:'Save stone keeps this study in this browser. Export stone makes a file you can reopen elsewhere.',
   motion:'Tap the patch you want to track. Press Play to check whether it stays pale or dark.',
   learn:lesson==='test'?(blocked?'Practice only. Use a loose transparent stone to test a moving line.':'Move a line behind the stone. Does it move inside the outline?'):lesson==='quiz'?'Choose one answer. Read the explanation before moving on.':'Tap either image to align the magnifiers. Look for the same detail in both.'
  }
  cue(prompts[where]||'Use the button guide to find an action on this screen.')
 }
 const guide=$('controlGuide'),list=$('guideList'),search=$('guideSearch')
 const fields={
  rayPartner:'Compare the left stone with a second stone from your tray, or switch back to its ideal reference.',
  idealScrub:'Drag to set both modeled cuts to a fixed tilt between −12° and +12°.',
  comparePic:'Move the split between raw and enhanced pixels.',
  jumpFrame:'Choose another capture without discarding pins on this one.',
  light:'Change the studio light direction. This switches back to Studio.',
  minKeep:'Set the minimum retained volume for the design comparison.',
  movSeek:'Pause on a specific point in the clip.',
  wipe:'Slide to compare the starting and proposed cut at the same scale.',
  simAngle:'Change the simulated pavilion slope to see its effect on the backing.',
  simTilt:'Tilt the virtual stone without changing its cut.',
  paperAt:'Move the line behind the stone while holding the model still.',
  setting:'Select In jewelry to mark only the visible stone and exclude prongs.',
  findMode:'Use Mark by hand when the app selects the wrong object.',
  findSaved:'Filter the studies saved in this browser by name or shape.',
  fieldSeen:'Choose the observation to keep with your notes.',
  fieldStays:'Record whether the patch remained as you changed the view.',
  notes:'Type your observation, then select Save stone to keep it on this device.'
 }
 const names={rayPartner:'Compare with another stone',idealScrub:'Tilt',comparePic:'Split position',jumpFrame:'Frame shortlist',light:'Light direction',minKeep:'Minimum volume',movSeek:'Frame slider',wipe:'Compare cuts',simAngle:'Pavilion angle',simTilt:'Tilt',paperAt:'Line position',setting:'Setting',findMode:'Detection',findSaved:'Find a saved stone',fieldSeen:'Observation',fieldStays:'Persistence',notes:'Notes'}
 const reason=b=>{
  if(!b.disabled)return ''
  if(b.closest('#ideal'))return 'Wait for both models to finish, or choose another spot if unresolved.'
  if(b.closest('#scenarios'))return 'No alternative qualifies for this choice.'
  if(b.closest('#movLayers'))return 'At least four aligned views are needed.'
  if(b.closest('#fieldQuiz'))return 'This question is complete. Read the explanation below.'
  return ({pairClear:'Already centered at full size.',movFlip:'Choose a frame other than the reference.',compareValue:'This design is already selected.',useRobust:'The best match is selected or no trial meets the threshold.',stepRay:'Stop rocking and tap a visible facet.',acceptFace:'Place four or more points around the stone.',profileOK:'Mark both ends of the rim and the tip.',useScale:'Mark two points and supply a known length.',runCut:'Check the comparison status before starting again.',pickStripe:'Check the capture requirements or wait for import.'})[b.id]||'Currently unavailable. Check the nearby instructions.'
 }
 const groups=['#casesArea','#table','#tray','#frameBox','#photoTray','#entries .savedItem','#movBars','#movTimeline','#scanStrip','#scenarios','#fieldQuiz .answers','#recordStrip','#spots']
 let highlighted
 function locate(target){
  let b=target.isConnected?target:target.id?$(target.id):null
  if(!b||b.closest('[hidden]')){txt('guideContext','This control changed. Close the guide and reopen it to refresh the list.');return}
  guide.close()
  for(let node=b.parentElement;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true
  highlighted?.classList.remove('locateControl')
  b.classList.add('locateControl');highlighted=b
  b.focus({preventScroll:true})
  b.scrollIntoView({block:'center',inline:'nearest'})
  setTimeout(()=>b.classList.remove('locateControl'),3200)
 }
 function open(){
  if(screen==='motion'&&!$('movPanels').hidden)Motion.stop()
  if(screen==='model'&&rock){stopRock();renderModel()}
  const panel=$('modal').open
  const scopes=panel?[$('modal')]:[$(screen),document.querySelector('main'),document.querySelector('header'),document.querySelector('footer')].filter(Boolean)
  search.value='';list.replaceChildren()
  txt('guideContext','Select a row to highlight the control on this screen. It won’t run until you tap it.')
  const seen=new Set()
  for(const scope of scopes)for(const b of scope.querySelectorAll('button,input,select,textarea')){
   if(b.closest('[hidden],#controlGuide,#manual')||b.id==='buttonGuide'||b.id==='modalGuide'||seen.has(b)||b.type==='file'||b.type==='hidden')continue
   if(!b.closest('details:not([open])')&&(getComputedStyle(b).display==='none'||b.checkVisibility&&!b.checkVisibility()))continue
   const body=fields[b.id]||(b.tagName==='BUTTON'&&explain(b))
   if(!body)continue
   const category=groups.find(k=>b.closest(k))
   const name=names[b.id]||({'#tray':'Choose a stone','#photoTray':'Select a detected stone','#frameBox':'Choose a frame','#movBars':'Frame comparison','#movTimeline':'Frame thumbnails','#scanStrip':'Choose a scan view','#casesArea':'Test a design','#recordStrip':'Review the line test','#scenarios':'Choose a design','#table':'All designs','#entries .savedItem':'Reopen a saved stone','#spots':'Choose a numbered area'})[category]||label(b)||'Select a view'
   const k=category?category+'|'+body:(b.id||name+'|'+body)
   if(seen.has(k))continue
   seen.add(k);seen.add(b)
   const row=button('',()=>locate(b),'guideRow'),title=mk('strong'),summary=mk('span')
   title.textContent=name;summary.textContent=body;row.append(title,summary)
   if(b.disabled){const t=mk('small');t.textContent=reason(b);row.append(t)}
   list.append(row)
  }
  const empty=mk('p');empty.id='guideEmpty';empty.hidden=true;empty.textContent='No match on this screen. Try a shorter word or use the Playbook for other tasks.';list.append(empty)
  guide.showModal();guide.scrollTop=0
 }
 search.oninput=()=>{
  const query=search.value.toLowerCase().trim(),terms=query.split(/\s+/)
  let n=0
  const candidates=[...list.querySelectorAll('button')]
  const match=b=>b.firstElementChild.textContent.toLowerCase().includes(query)
  if(query)candidates.sort((a,b)=>Number(match(b))-Number(match(a)))
  for(const b of candidates){
   list.append(b)
   const words=[...b.children].map(n=>n.textContent).join(' ').toLowerCase().split(/[^a-z0-9°]+/)
   b.hidden=!!query&&!match(b)&&!terms.every(t=>words.some(word=>word.startsWith(t)))
   if(!b.hidden)n++
  }
  list.append($('guideEmpty'));$('guideEmpty').hidden=!!n;guide.scrollTop=0
 }
 $('guideClose').onclick=()=>guide.close()
 $('buttonGuide').onclick=$('modalGuide').onclick=open
 // Provide the same explanations on hover for mouse users.
 document.addEventListener('mouseover',e=>{
  const b=e.target.closest('button')
  if(!b||b.closest('#controlGuide,#manual')||b.title&&!b.hasAttribute('data-hint'))return
  const text=explain(b)
  if(text){b.title=text;b.dataset.hint=''}
 })
 return {key,explain,cue,sync}
})()

