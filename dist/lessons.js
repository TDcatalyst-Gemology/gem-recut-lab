'use strict'
// The web guide and the pocket reference use the same steps.
const Lessons=[
 {key:'start',label:'First session',path:'Inspect  /  Image',title:'Start with one question',intro:'Does a pale patch stay in the same place when you move the light? Your first session needs just Inspect and Notebook.',
 steps:[
 ['Find a control','Button guide lists the controls on this screen. Search by task and tap a row to highlight a control. Tap the highlighted button to run it.'],
 ['Choose a starting point','Add stone opens a photo or video. Open scanbook restores an exported study. The opening tray contains your recorded stones. For simulations choose Add stone → Try the practice tray.'],
 ['Find one feature','On your stone, tap Highlights and check the patch against Photo. On the example, switch Render to Exits and tap a numbered area.'],
 ['Change one thing','With a clip, open Compare and pick a second view. Watch a pale center, a dark end or a flash. Did it stay or move?'],
 ['Write one sentence','In Notebook, record what you saw and what would help you decide. Tap Save stone and export a copy to keep.']
 ],tip:'A careful observation is a complete session. Use Measure if you need geometry, 3D lab to study light, and Recut to explore a design.',action:'Open Inspect'},
 {key:'capture',label:'Photo or video',path:'Add stone',title:'Get a clean outline',intro:'Start with a sharp, close face-up view. A small stone needs enough pixels for you to separate its rim from the background.',
 steps:[
 ['Frame one stone','Remove the box lid. Use soft light, a matte background and a steady phone. For a ring, choose In jewelry and fill the frame with the center stone.'],
 ['Record a slow tilt','Start directly above the flat top, called the table. Lock focus and exposure if possible. Pause, tilt a little each way, then return face up. Keep the whole rim in view.'],
 ['Choose photo or video','Try Automatic first. In a tray photo, pick the first gem to inspect. Other detections stay in Tray beside the stone name.'],
 ['Correct the edge','Use Refine outline or start again with Mark by hand. Tap at least four points on the edge, including both ends and the widest sides. Avoid prongs and shadows.']
 ],tip:'A face photo gives proportions. For millimeters, include a scale at the same height. For depth, you need additional views.',action:'Add stone'},
 {key:'inspect',label:'Read the image',path:'Inspect  /  Image',title:'Read the marks on a photo',intro:'Pick a sharp face-up view in Frame shortlist. Open Image check for crop width, focus and glare. A reflection can inflate the focus score.',
 steps:[
 ['Read First look','Color comes from the captured pixels. The cut check points to the next observation. Natural or lab and Treatment use report entries only. On an opal, open Opal study to check the colored patches against a second view.'],
 ['Start with Photo','Original shows the recorded crop. Clear smooths the display and may blend aligned frames. Split compares both. Measurements use the original.'],
 ['Turn on Highlights','Amber suggests pale areas, violet suggests dark areas and red flags glare. Tap a number to see what to check. Hold for original hides the overlay.'],
 ['Check the shape','Stone details sets the assumed material and outline. Model overlays an idealized design. Test 27 models, when available, checks how the selected area changes across assumptions.'],
 ['Keep a view','Open Photo tools to pin a spot or save a picture. Select Model first to flip its orientation. Save the full study separately in Notebook.']
 ],tip:'If the stone spans fewer than 55 pixels across its width, move closer. Enlarging the crop cannot recover missing facets or inclusions.',action:'Inspect image'},
 {key:'ideal',label:'Ideal cut in motion',path:'Inspect  /  Ideal cut',title:'Watch the same spot as it moves',intro:'An ideal reference here means the strongest optical result among the tested proportions. It keeps your selected shape, facet family, material index, tint and face-up size.',
 steps:[
 ['Start with a real feature','Select a pale or dark area on Image. Open Ideal cut. Photo + ideal holds the actual crop still. Play rocks only the ideal model. Next recorded view changes the video frame. The ray below the photo illustrates a face-up model. Its starting spot may be chosen to show a difference. It does not diagnose a defect.'],
 ['Switch to Models','Both models rock through the same angles in a fixed studio. Pause and drag the slider. Bright reflections can wash out the fixed tint. A moving purple flash in the amethyst example comes from simulated lighting. Try Change light.'],
 ['Follow the gold spot','Tap either stone. The two strips show where one ray exits at 25 tilts. Mint means top and coral means bottom. Tap a column or See difference to pause. Pin on photo returns the point to Image.'],
 ['Try another ray','In Models or Exit maps, choose Another ray to change the marked spot while keeping the tilt and light fixed. Follow light plays this path. Reset spot returns to the starting comparison.'],
 ['Compare two stones','Open the menu above the right stone and pick a second stone from the tray. Follow light freezes the tilt and traces both paths toward your eye. The models share a relative position and viewing angle. Select Ideal model to return to the matched cut.'],
 ['Check the assumptions','Read Dimensions and fit. The reference may need more depth or a different crown. Check recut options separately before considering material removal.']
 ],tip:'The gold spot follows a position on the outline. It cannot match individual real facets. A single photo cannot recover the hidden cut or predict the actual flashes.',action:'Open Ideal cut'},
 {key:'compare',label:'Compare views',path:'Inspect  /  Compare',title:'Does the patch move?',intro:'Compare matches the size of two views. Use the rim and the ends of the stone to check that they point the same way.',
 steps:[
 ['Choose A and B','Set A to a clear face-up view and B to a slight tilt. With a single photo you can compare only the original and processed versions.'],
 ['Line up the ends','Turn B 90° until the outlines agree. Tap either image. The magnifiers show the same relative position in each. Zoom in, then use Center to return.'],
 ['Read the change','With two real views use Original to check detail. Clear improves legibility, Tone simplifies brightness and Marks shows candidate patches.'],
 ['Choose the reference','Inspect A makes that frame the reference. Track A follows the area across a video when there are enough timed frames.']
 ],tip:'Pins stay with each frame. Changing the reference clears recut trials. If the patch changes with tilt, repeat with only the lamp moving.',action:'Open Compare'},
 {key:'track',label:'Track a patch',path:'Inspect  /  Track',title:'Count the repeats',intro:'Track appears with a video reference and at least three timed views. A simulated example lets you practice the controls.',
 steps:[
 ['Select an area','Tap a patch and choose Pale or Dark. Toggle Photo and Area. Play through the aligned views. Check the outline and use Flip view if the ends are reversed.'],
 ['Read the fraction','A view counts when the tone covers at least 40% of the readable area. The reference is excluded. Glare and unusable views can reduce the count.'],
 ['Check Repeat map','Color marks positions recurring in at least 67% of three or more readable comparisons. Check whether a slight shift in alignment changes the result.'],
 ['Choose a follow-up','Save replay PNG preserves the clip study. If a pale center repeats, use Window test. If the count collapses when the area shifts, retake the clip.']
 ],tip:'A lamp, the camera or the background can produce the same pattern in several frames. Repetition tells you where to look next.',action:'Open Track'},
 {key:'window',label:'Test a window',path:'Inspect  /  Window test',title:'Can you see the backing?',intro:'A window is an area where you can see through the gem. Test the background while keeping the rest of the setup still.',
 steps:[
 ['Try it by eye','Keep a loose transparent stone face up. Slide a dark line underneath. Does it move through the patch? Repeat on a slight tilt. Use Record a line test by eye for your stone.'],
 ['For a recorded test','Select My stone. Fix the phone, stone and light. Slide white, black, then white beneath the stone. Leave fixed white borders. Take 3 or 5 alternating photos or a 2–35 second clip.'],
 ['Check the guides','Choose video or photos. Check that mint circles sit on fixed white borders and gold on moving paper. If needed, tap Trace edge, mark at least five points and tap Use outline.'],
 ['Read the response','Tap Check response. Compare Response with Original. Repeat if anything moved. Add result to notes keeps the finding. Simulator demonstrates the effect.']
 ],tip:'A line seen only on tilt differs from a face-up window. With an obstructed back or unstable setup, leave the result inconclusive.',action:'Open Window test'},
 {key:'identity',label:'Identity & treatments',path:'Inspect  /  Identity & treatments',title:'What do you know for sure?',intro:'Stone details sets a material for simulation. Identity & treatments opens a separate evidence record for a real stone.',
 steps:[
 ['Record the claim','Keep the seller’s description in their own words. Natural or lab-grown describes growth. Heat, filling and other treatments are separate questions.'],
 ['Inspect a close-up','Add a sharp macro photo and mark a feature worth examining. Describe what you can see. Dust, reflections and processing can imitate inclusions.'],
 ['Record a report','Copy the lab, report number, material, growth and treatment wording. Check that the report is genuine and matches the stone before marking it matched.'],
 ['Save the evidence','Apply to this stone keeps the entry for this session. Save in Notebook stores it on the device. Get a qualified examination if a cutting decision depends on it.']
 ],tip:'Phone images cannot establish natural versus laboratory growth, rule out treatment or prove geographic origin. Leave unsupported fields unknown.',action:'Review evidence'},
 {key:'measure',label:'Side profiles',path:'Measure  /  Profiles',title:'Estimate the depth',intro:'Use two side views of a loose faceted gem. The girdle is its outer rim. The pavilion runs from the lower edge of that rim to the tip.',
 steps:[
 ['Start with the face','Check the outline and material. Set scale accepts a visible 5 or 10 mm ruler interval or a US quarter. Mark both ends of the reference in the face-up image.'],
 ['Add Short width','Keep the top level and point the long axis at the camera. Mark the left and right ends of the lower rim, then the bottom tip. Check the triangle.'],
 ['Add Full length','Turn a quarter turn so the long axis spans the image. Mark the same three features. Accepting a new profile replaces any trial geometry or applied card fit.'],
 ['Check agreement','The two depth estimates must agree within 10% and fall in the supported range of 18–80% of width. Recheck the axes, rim and tip if they disagree.']
 ],tip:'Leave a ring mounted. If the rim or tip is hidden, stick with face-up observations. Never force the marks to agree.',action:'Open Profiles'},
 {key:'scan',label:'3D scan',path:'Measure  /  3D scan',title:'Fit a shape from silhouettes',intro:'A printed card gives a scale to several views. Try Example to compare an outer envelope with a fitted design.',
 steps:[
 ['Print at actual size','Tap Print reference card. Verify the 20 mm line and 28 mm span between outer dot centers. Lay the loose stone flat on its table with the tip up.'],
 ['Move only the phone','Show all nine dots, extra dot at upper left. Move around the stone, 25–50° from vertical. Pause at each angle. Add sweep accepts a clip or up to six photos.'],
 ['Correct the outlines','The mint edge should follow the stone. Exclude shadows. If the tip lies inside the silhouette, mark it in two widely separated views.'],
 ['Check the fit','Compare Envelope and Fitted model. Review overlap and error. Three or more distinct angles and a consistent fit unlock Use fit in Recut.']
 ],tip:'The envelope can include space hidden from the camera. Export OBJ captures geometry. Exact facets, inclusions and true weight remain uncertain.',action:'Open 3D scan'},
 {key:'facets',label:'Facet angle',path:'Measure  /  Facet angle',title:'Measure one polished face',intro:'Use this method when you can identify three real corners on one surface. A reflection inside the gem can look like a corner.',
 steps:[
 ['Try the example','Follow the 42° practice facet. For your stone use the same printed card and table-down setup as 3D scan. Keep the stone fixed.'],
 ['Use my photos','Choose two clear, separated views. Check the nine dots. Tap three widely spaced corners on the same facet in matching order. Drag a point to refine it.'],
 ['Read the band','The slope is measured from the table plane. The band shows how the fit changes when marks shift. If wide, recheck the points or add a third view.'],
 ['Keep facet','Save the measurement before marking another. Set Material for the vertical ray check. Angle table exports the values and OBJ exports the patches.']
 ],tip:'One slope describes a local feature. Use Profiles or 3D scan if you need to supply geometry for a whole-stone comparison.',action:'Open Facet angle'},
 {key:'light',label:'Light paths',path:'3D lab',title:'Follow a ray from your eye',intro:'The model traces a viewing path backwards through the stone. A useful path can connect your eye to a bright part of the surroundings.',
 steps:[
 ['Orient the model','Drag to rotate. Face, Side and Base set the view. Rock stone shows movement. Stop it, tap a point and use Follow ray, then Next step, to see each interaction.'],
 ['Read Exit map','Mint leaves through the top, coral through the pavilion, lilac through the girdle and gray is unresolved. A top exit can still lead to a dark object.'],
 ['Test the surroundings','In Studio, switch between Dark, White and Stripe. Move the light. Does the same broad area change with the backing? Check more than one ray.'],
 ['Change one thing','Try a different depth or switch between Single, Split and Steps. Reset model undoes the trial. Render HD creates a detailed simulation. Save 3D file preserves the design.']
 ],tip:'A single coral path cannot grade the cut. Check a large simulated patch against the real gem and a controlled background change.',action:'Open 3D lab'},
 {key:'recut',label:'Compare designs',path:'Recut',title:'Does the result hold up?',intro:'Compare designs explores three layouts at up to nine depths each. Starting geometry matters as much as the proposed design.',
 steps:[
 ['Check the starting model','Review material and depth. A face-only study lets you explore assumptions. Skip optical fitting for mounted, opaque or play-of-color stones.'],
 ['Compare alternatives','Check volume retained before chasing upward exits. Drag the divider in Studio and Paths. The proposal on the right is a simulation.'],
 ['Challenge the result','Set minimum volume and use Show best match. The app varies layout and depth across nine starting assumptions. Check the weakest view and the center.'],
 ['Inspect the trade','Open Compare light, fit and volume for the plot and profiles. All scenarios and assumptions lists individual designs. Export trials keeps a record.']
 ],tip:'A pass needs minimum volume, a 2-point gain in upward exits, at most 2 points lost in the weakest view or center, and a 2-point patch gain if tracked. The count tests sensitivity.',action:'Open Recut'},
 {key:'money',label:'Recut economics',path:'Recut  /  Recut economics',title:'What would break even?',intro:'A smaller stone must earn more per carat to keep the same total value. Use the editable calculator to see how much more.',
 steps:[
 ['Check the weight','Open Adjust prices, weight or cutting costs. An entered weight takes priority over a scaled estimate. Replace any example weight first.'],
 ['Check the yield','Read the expected final weight. By default the app multiplies fitted volume retention by 0.96 for finishing. Without a fit it assumes 80% finished yield.'],
 ['Replace placeholders','Enter an as-is value, a realistic price per carat after cutting and a cutting quote in US dollars. The base case assumes no automatic price premium.'],
 ['Read break-even','Add all costs to today’s value and divide by the final carats. Check the lower case too. Export estimates keeps the scenario.']
 ],tip:'Example only. At 80% finished yield, 0.30 ct becomes 0.24 ct. Even with no fees, the price per carat must rise 25% just to break even.',action:'Open economics'},
 {key:'save',label:'Save & reopen',path:'Notebook',title:'Keep a study you can reopen',intro:'Record the observation, whether it repeats and one next test. Save your work before replacing a tray or changing devices.',
 steps:[
 ['Save stone or Save tray','Keep one entry or a whole tray in this browser. Continue studying opens the latest save, including the last matching Ideal cut view. Search Saved stones by name, shape or material. Clearing browser data can erase local copies.'],
 ['Export stone or Export tray','Save the JSON file in Files for a portable copy. Export individually if a tray exceeds 24 stones or 32 MB. Keep your original videos separately.'],
 ['Pick the format','Track’s Save replay PNG embeds data. Keep the unedited file in Files. A screenshot, Save image only or Print report creates a visual record without replay data.'],
 ['Open scanbook','Choose the JSON, original replay PNG or supported earlier scanbook PDF. Check the notes and save in this browser if needed.']
 ],tip:'Exports can include personal photos and report details. Keep them private. A successful reopen on another device is a good backup check.',action:'Open Notebook'},
 {key:'trouble',label:'Troubleshooting',path:'At the bench',title:'When a step stalls',intro:'Protect your work first. Export the current stone before reloading or opening another tray.',
 steps:[
 ['Clip will not open','Try a single sharp JPEG. For video, try a short H.264 MP4 saved locally. Changing a filename alone does not convert the video.'],
 ['Track is missing','Select a timed video frame. At least three timed views are needed. Two ordinary photos cannot produce a motion study.'],
 ['Outline looks wrong','Use Photo tools → Refine outline. If a mount, glare or lid obscures the edge, retake the photo. A convex outline cannot follow a heart-shaped notch.'],
 ['Recut is unavailable','Read the note above the calculator. Check mounting, optical behavior and depth. Use the practice tray if your gem is unsuitable.']
 ],tip:'Find Practice quiz in the footer. Open Playbook in any workspace to see related steps. Close it to return to your stone.',action:'Open Inspect'}
]
if(typeof module!=='undefined')module.exports=Lessons
