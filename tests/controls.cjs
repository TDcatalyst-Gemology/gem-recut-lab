const {JSDOM}=require('jsdom'),C=require('@napi-rs/canvas'),fs=require('fs'),assert=require('assert')
const dom=new JSDOM(fs.readFileSync('dist/index.html','utf8'),{url:'https://gem.example.com/#practice/amethyst',runScripts:'outside-only',pretendToBeVisual:true})
const w=dom.window,d=w.document
w.Blob=Blob;w.Image=C.Image;w.ImageData=C.ImageData;w.TextDecoder=TextDecoder;w.TextEncoder=TextEncoder;w.scrollTo=()=>{};w.confirm=()=>true;w.indexedDB=require('fake-indexeddb').indexedDB
w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLElement.prototype.scrollTo=()=>{}
Object.assign(w.HTMLDialogElement.prototype,{showModal(){this.open=true},close(){this.open=false;this.dispatchEvent(new w.Event('close'))}})
Object.defineProperties(w.HTMLElement.prototype,{clientWidth:{get(){return 250}},clientHeight:{get(){return 180}}})
Object.defineProperty(w,'devicePixelRatio',{get(){return 2}})
let nodes=new WeakMap()
function get(c){
 let prev=nodes.get(c);if(!prev||prev.width!==c.width||prev.height!==c.height){
 let v=C.createCanvas(c.width,c.height),g=v.getContext('2d'),draw=g.drawImage.bind(g)
 g.drawImage=(o,...args)=>draw(o instanceof w.HTMLCanvasElement?get(o):o,...args)
 nodes.set(c,v)}
 return nodes.get(c)}
w.HTMLCanvasElement.prototype.getContext=function(){return get(this).getContext('2d')}
w.HTMLCanvasElement.prototype.toDataURL=function(...a){return get(this).toDataURL(...a)}
w.HTMLCanvasElement.prototype.toBlob=function(cb,type){cb(new Blob([get(this).toBuffer('image/png')],{type:'image/png'}))}
w.addEventListener('error',e=>{console.error('Event error',e.error);process.exitCode=1})
const $=s=>d.getElementById(s),click=s=>$(s).click(),wait=ms=>new Promise(ok=>setTimeout(ok,ms))
const E=script=>require('vm').runInContext(script,dom.getInternalVMContext())
const libs={Optics:'optics',Vision:'vision',Solid:'solid',Tracker:'tracking',Stereo:'calibration',Clarity:'clarity',Estimate:'estimate',Background:'background',Portable:'portable'}
for(let [k,v] of Object.entries(libs))w[k]=require(process.cwd()+'/dist/'+v)
for(let file of [...d.scripts].map(s=>s.getAttribute('src').split('?')[0]))if(!Object.values(libs).includes(file.split('.')[0]))E(fs.readFileSync('dist/'+file,'utf8'))
w.HTMLElement.prototype.getBoundingClientRect=function(){return {left:0,top:0,width:this.width||380,height:this.height||275}}
w.HTMLElement.prototype.setPointerCapture=()=>{}
w.HTMLElement.prototype.hasPointerCapture=()=>false
Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent},set(v){this.textContent=v}})
w.URL.createObjectURL=f=>f.src;w.URL.revokeObjectURL=()=>{}
let printCount=0;w.print=()=>printCount++
E('saveAs=(blob,file)=>{window.saved={blob,file}}')
const Q=s=>d.querySelector(s),QQ=s=>[...d.querySelectorAll(s)],G=E('ButtonGuide')
const controls=QQ('button').filter(b=>!b.closest('#chapterList,#chapterBody')),hits=new Set(),fileClicks=new Set()
d.addEventListener('click',e=>{let b=e.target.closest('button');if(b)hits.add(b);if(e.target.type==='file')fileClicks.add(e.target.id)},true)
const audit=()=>{for(const b of QQ('button:not([hidden])').filter(b=>!b.closest('[hidden],#guideList,#manual')&&(!b.closest('dialog')||b.closest('dialog').open)))assert(G.explain(b),'unexplained '+b.outerHTML.slice(0,110))}
function press(b){
 assert(b,'missing button')
 assert(!b.disabled,'disabled '+b.outerHTML.slice(0,160));b.click()
}
const hit=id=>press($(id)),sel=s=>press(Q(s)),nav=k=>sel('[data-view="'+k+'"]')
const by=(root,re)=>[...$(root).querySelectorAll('button')].find(b=>re.test(b.textContent.trim()))
const change=(b,v,evt='change')=>{b.value=v;b.dispatchEvent(new w.Event(evt,{bubbles:true}))}
const tap=(b,x,y,event='click')=>b.dispatchEvent(new w.MouseEvent(event,{clientX:b.width*x,clientY:b.height*y,bubbles:true}))
async function until(f,label,timeout=12000){let end=Date.now()+timeout;do{if(f())return;await wait(35)}while(Date.now()<end);throw new Error('Timeout '+label+' '+$('toast').textContent)}
const model=()=>until(()=>E("screen==='model'&&rayInfo!=null"),'model')
const ideal=async()=>{await until(()=>!$('idealPlay').disabled&&E("screen==='ideal'"),'ideal');if($('idealPlay').textContent==='Pause')hit('idealPlay')}
const photo=()=>until(()=>E("screen==='inspect'&&projection&&(active.demo||projection.f===capture())"),'image')
const saved=async id=>{const t=E('active.when');hit(id);await until(()=>E('!saving&&!!active.id&&active.when')!==t&&E('!!active.id&&!saving'),'save '+id);return await E("operation('get',active.id)")}
const output=async id=>{w.saved=null;hit(id);await until(()=>w.saved?.blob.size>0,'file '+id);return w.saved}
const fakeFiles=async (id,files)=>{let b=$(id);Object.defineProperty(b,'files',{value:files,configurable:true});await b.onchange()}
// Synthetic, local-only controls exercise. An optional seven-stone scanbook
// can replace the synthetic set for a private media regression run.
function syntheticBook(){
 return new Blob([E(`JSON.stringify({gemrecut:1,fieldbook:1,stones:examples.map((a,j)=>{
   const frames=[],m=O.mesh(params(a)),w=270,h=216,step=Math.max(m.k/110,1/88)
   for(let i=0;i<(j===0?6:1);i++){
    const c=canvas(w,h),cam=O.camera(0,0),out=O.render(m,cam,w,h,step,'gem',22+30*i)
    c.getContext('2d').putImageData(new ImageData(out.bytes,w,h),0,0)
    const poly=V.hull(m.p.map(([x,y])=>[x/step+w/2,h/2-y/step]))
    frames.push({...V.box(poly),poly,src:c.toDataURL(),time:i,focus:.83,glare:.01,fill:.77,rgb:a.rgb})
   }
   return {...a,demo:false,frames,...(j===4?{mat:'Lab opal',ri:1.45}:{})}
  })})`)])
}
async function test(){
 await ideal()
 console.log(controls.length,'workspace buttons. Missing descriptions',controls.filter(b=>!G.explain(b)).map(b=>G.key(b)))
 assert(controls.every(b=>G.explain(b)))
 assert.equal($('leftResult').textContent,'Bottom · 0 bounces')
 assert.equal($('rightResult').textContent,'Top · 2 bounces')
 audit()
 hit('buttonGuide');assert($('controlGuide').open);change($('guideSearch'),'another ray','input')
 let b=Q('#guideList button:not([hidden])');assert.equal(b.firstElementChild.textContent,'Another ray')
 press(b);assert(!$('controlGuide').open);assert.equal(d.activeElement,$('anotherRay'));assert.equal($('leftResult').textContent,'Bottom · 0 bounces')
 hit('anotherRay');assert.equal(+$('idealScrub').value,0);assert($('leftResult').textContent.startsWith('Top'))
 hit('idealReset');assert.equal($('leftResult').textContent,'Bottom · 0 bounces')
 console.log('Amethyst reset and guide focus passed')
 hit('rayReplay');assert.equal($('rayReplay').getAttribute('aria-pressed'),'true');hit('rayReplay')
 hit('idealPlay');hit('idealPlay');hit('idealZero')
 sel('#idealModes [data-pair=exits]');assert($('idealLight').hidden)
 sel('#idealModes [data-pair=models]');hit('idealLight');await wait(300);await output('idealSave')
 hit('buttonGuide');hit('guideClose')
 hit('openManual');assert($('manual').open);hit('closeGuide')
 for(const b of QQ('[data-guide]')){press(b);assert($('manual').open);hit('closeGuide')}
 hit('method');assert($('modal').open);hit('closeModal')
 hit('newStone');audit();hit('modalGuide');assert($('controlGuide').open);hit('guideClose');assert($('modal').open)
 hit('pickMedia');hit('fromReport');assert(fileClicks.has('sourceFile')&&fileClicks.has('importFile'))
 hit('samples');await photo();hit('trayToggle');audit();assert.equal(QQ('#tray button').length,7);hit('trayToggle')
 hit('tryGarnet');await ideal();assert.equal(+$('idealScrub').value,5);hit('idealZero');await wait(200);hit('findContrast');await wait(250);assert(+$('idealScrub').value>0)
 hit('restoreIdeal');await ideal();assert(!$('idealCard').hidden)
 nav('inspect');await photo();hit('tryLight');await ideal();nav('inspect');await photo()
 hit('topImport');hit('how');hit('closeModal')
 hit('detailsBtn');audit();hit('closeModal')
 hit('startQuiz');await until(()=>Q('#quizBody .answers button'),'quiz');audit()
 for(let i=0;i<10&&Q('#quizBody .answers');i++){
  sel('#quizBody .answers button');press(by('quizBody',/Next question|See score/));await wait(100)
 }
 hit('quizReview');await until(()=>!$('pairInspect').disabled,'pair')
 hit('pairRotate');hit('pairZoom');hit('pairClear');assert($('pairClear').disabled)
 hit('openLab');await wait(280);audit()
 hit('stripePlay');hit('stripePlay');hit('stripeCenter')
 for(const b of QQ('#simLayers button'))press(b)
 hit('simShallow');assert.equal($('simAngle').value,35);hit('simDeep');assert.equal($('simAngle').value,43);hit('simReset')
 hit('testStart');assert(!$('stripeReal').hidden);hit('pickStripe');assert(fileClicks.has('stripeFiles'))
 for(const b of QQ('#testModes button'))press(b)
 console.log('Playbook, tools, quiz and simulation passed')
 nav('model');await model();nav('profiles');audit();hit('reviewModel');await model();audit()
 for(const b of QQ('#poses [data-pose],#surfaces button,#modes button,#lessons button')){press(b);await model()}
 hit('spin');assert($('stepRay').disabled);hit('spin');await model()
 hit('stepRay');assert($('rayStory').textContent.includes('Step 1 of'))
 hit('reset');await model();assert(!E('active.simEdit'))
 for(const fn of ['onpointerdown','onpointerup'])$('render')[fn]({target:$('render'),clientX:0,clientY:0})
 await until(()=>$('rayStory').textContent.includes('outside'),'miss');assert($('stepRay').disabled)
 sel('[data-pose=face]');await model();hit('hd');await until(()=>!$('hdSave').hidden,'render HD',35000)
 assert($('hd').hidden);await output('hdSave');await output('obj')
 nav('facets');await until(()=>!$('pieceF').hidden,'example');audit()
 hit('practiceF');await wait(250);hit('resetPoseF');hit('materialF');hit('applyF');await output('csvF');await output('exportF')
 hit('thirdF');await wait(390);audit()
 hit('addF');assert($('modal').open);hit('closeModal')
 nav('sweep');await until(()=>!$('objScan').disabled&&!$('objScan').closest('[hidden]'),'sweep');audit()
 for(const b of QQ('#solidModes button'))press(b)
 hit('resetScan');await output('objScan');hit('scanLoad');hit('closeModal')
 console.log('3D poses, misses, HD, stepper, angles and mesh exports passed')
 w.blob=process.argv[2]?new Blob([fs.readFileSync(process.argv[2])]):syntheticBook();await E('openStudy(window.blob)');await photo()
 assert(!E('active.demo'));audit()
 hit('buttonGuide');change($('guideSearch'),'refine outline','input');sel('#guideList button:not([hidden])');assert($('imgtools').open);assert.equal(d.activeElement,$('boundary'));assert(!$('modal').open)
 hit('proofOpen');audit();let db=await saved('proofStore');assert(db.proof)
 hit('compareOpen');await until(()=>!$('pairInspect').disabled,'frames');audit()
 for(const b of QQ('#pairLayers button'))press(b)
 let point=Q('#pairPics canvas')
 tap(point,.59,.53);assert($('pairInspect').textContent.includes('spot'));hit('pairInspect');await photo()
 let target=E('active.pins.at(-1)')
 assert(Math.abs(target.u-.18*512/Math.min(.81*512,.89*458))<.01)
 assert(E('areas[spot]?.tag===4'));hit('compareOpen');await until(()=>!$('pairMotion').disabled,'track')
 tap(Q('#pairPics canvas'),.59,.53);hit('pairMotion')
 await until(()=>!$('movPanels').hidden,'tracking');audit();assert(E("screen==='motion'"))
 for(const b of QQ('#movLayers button,#movKinds button'))press(b)
 hit('movPlay');hit('movPlay');sel('#movTimeline button:not(.on)');hit('movFlip');hit('movFlip');hit('movReset')
 await output('movExport');await output('movSave');hit('movUse');await photo()
 assert(Math.abs(E('active.pins.at(-1).u')-target.u)<.03)
 hit('movOpen');await until(()=>!$('movPanels').hidden,'patch');hit('movMatch');await ideal();hit('idealNext');hit('photoPin');await photo()
 hit('idealHere');await ideal();sel('#idealModes [data-pair=models]');hit('idealPhoto');await wait(160)
 hit('photoPin');await photo();hit('pinMode');tap($('actual'),.5,.5);await photo()
 $('hold').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter'}));assert(E('held'));hits.add($('hold'));$('hold').dispatchEvent(new w.KeyboardEvent('keyup',{key:'Enter'}));assert(!E('held'))
 for(const b of QQ('#detailModes button,#layers button')){press(b);await photo()}
 hit('align');await photo();await output('exportImage');await output('exportClean');await output('saveDetail')
 hit('boundary');await until(()=>$('acceptFace'),'outline');audit();assert($('undoPt').disabled&&$('restartPt').disabled)
 tap($('markCanvas'),.25,.25);hit('undoPt');assert($('undoPt').disabled);hit('closeModal')
 hit('action');await model();hit('onPhoto');await photo()
 nav('profiles');sel('#measureTabs [data-view=profiles]');audit();hit('calibrate');await until(()=>$('useScale'),'scale');hit('closeModal')
 console.log('Photo pin, track, ideal, hold, crops and evidence save passed')
 E('active.facetSession={views:[],points:[],saved:[]};for(let i=0;i<3;i++){let p=canvas(1),ref=Reference.draw(p,i),info=Stereo.findDots(pixels(p),p.width,p.height);active.facetSession.views.push({src:p.toDataURL(),w:p.width,h:p.height,...info});active.facetSession.points.push(ref.pts)}')
 nav('facets');await until(()=>!$('saveF').closest('[hidden]'),'facet save');audit()
 db=await saved('saveF');assert.equal(db.facetSession.views.length,3);assert(db.proof)
 nav('sweep');await wait(130);hit('scanExample');await wait(350);hit('scanLoad');await wait(90);hit('scanPair')
 await until(()=>by('sweep',/^Save stone$/),'sweep save');await wait(100);audit()
 const then=db.when;press(by('sweep',/^Save stone$/))
 await until(()=>!E('saving')&&E('active.when')>then,'saving sweep')
 db=await E("operation('get',active.id)");assert.equal(db.sweep.views.length,3);assert.equal(db.facetSession.views.length,3)
 console.log('All three saves survived database readback')
 nav('inspect');await photo();hit('movOpen');await until(()=>!$('movPanels').hidden,'open clip');hit('movTest')
 assert(!$('stripeReal').hidden)
 const lineFrame=dark=>{
  let c=C.createCanvas(380,300),g=c.getContext('2d')
  g.fillStyle='#dcdcdc';g.fillRect(0,0,380,300)
  g.fillStyle=dark?'#222':'#ddd';g.fillRect(122,0,136,300)
  g.fillStyle='#327caa';g.beginPath();g.ellipse(190,150,96,63,0,0,7);g.fill()
  g.fillStyle=dark?'#1b3855':'#85cae0';g.fillRect(170,121,40,58)
  return {type:'image/png',name:'test.png',src:c.toDataURL()}
 }
 const white=lineFrame(false),black=lineFrame(true)
 await fakeFiles('stripeFiles',[white,black,white,black,white])
 if(by('edgeActions',/Trace/))press(by('edgeActions',/Trace/))
 for(let j=0;j<16;j++)tap($('recordPic'),.5+.245*Math.cos(j*Math.PI/8),.5+.203*Math.sin(j*Math.PI/8))
 press(by('edgeActions',/Use outline/));press(by('edgeActions',/Check response/))
 assert(!$('testResult').hidden,$('recordMsg').textContent);audit()
 for(const b of QQ('#recordSwitch button'))press(b)
 hit('toNotes');assert(E("active.notes.includes('Background check')"))
 await output('saveTest')
 console.log('White / black / white response and export passed')
 nav('book');await wait(110);audit();change($('notes'),'Testing edits','input')
 await saved('saveNotes');await saved('keepTray');assert.equal(E('tray.length'),7)
 const ex=await output('backup'),all=await output('saveCollection')
 assert.equal(JSON.parse(await all.blob.text()).stones.length,7)
 assert.equal(JSON.parse(await ex.blob.text()).stones[0].notes,'Testing edits')
 E("HTMLImageElement.prototype.decode=async()=>{}")
 hit('print');await until(()=>printCount===1,'print')
 hit('restore');await fakeFiles('importFile',[all.blob]);await photo();assert.equal(E('active.notes'),'Testing edits')
 assert.equal(E('active.sweep.views.length'),3);assert.equal(E('active.facetSession.views.length'),3)
 console.log('Tray restored with photos, measured patches, sweep and notes')
 nav('inspect');await photo();hit('movOpen');await until(()=>!$('movPanels').hidden,'track');hit('movRecut')
 const result=()=>until(()=>E("screen==='cut'&&plan?.list?.length>0&&!plan.busy")&&!$('saveWipe').disabled,'cut',45000)
 await result();assert(E('!!plan.target'));hit('returnMotion');assert(E("screen==='motion'"));nav('cut')
 hit('clearPatch');await result();assert(!E('plan.target'))
 nav('inspect');await photo();hit('idealHere');await ideal();hit('idealRecut');await result()
 audit();await output('exportCases')
 change($('minKeep'),50,'input');sel('#scenarios button');if(!$('useRobust').disabled)hit('useRobust')
 sel('#scenarios button');if(!$('compareValue').disabled&&!$('compareValue').hidden)hit('compareValue')
 if(E('plan.selected.current'))sel('#scenarios button:not(:first-child):enabled')
 for(const b of QQ('#revealModes button')){press(b);await result()}
 sel('#revealModes [data-reveal=gem]');await result();hit('rotateWipe');await result();change($('wipe'),30,'input');await output('saveWipe')
 change(Q('[data-cash=cost]'),167,'input');hit('resetCash');assert(!E('active.prices.cost'));hit('undoCash');assert.equal(E('active.prices.cost'),167)
 await output('econCSV')
 hit('previewCut');await model();assert(E('active.simEdit'))
 sel('#model [data-view=cut]');await result();hit('returnCut');await model()
 nav('cut');await result();hit('seeChanges');await photo();assert.equal(E('layer'),'change');hit('action');await result()
 console.log('Patch versus whole-stone, fit, value, reset, 3D and recut paths passed')
 nav('inspect');await photo();hit('trayToggle')
 const oi=E('tray.findIndex(x=>x.field?.phenomenon)');press(QQ('#tray button')[oi]);await photo()
 sel('#inspectTabs [data-view=ideal]');assert(!$('idealBlocked').hidden)
 hit('idealViews');await until(()=>!$('pairInspect').disabled,'opal');hit('pairInspect');await photo();assert($('align').hidden);assert($('idealHere').hidden)
 hit('newStone');hit('samples');await photo();await until(()=>!$('resumeCard').hidden,'resume');hit('resumeCard');await until(()=>!E('active.demo'),'resume real stone')
 await photo();sel('#inspectTabs [data-view=inspect]');await photo()
 E('resetSearch()');nav('cut');hit('runCut');await result()
 // Verify detail forms and the controls created after media selection.
 nav('inspect');await photo();hit('newStone');change($('findMode'),'manual');hit('pickMedia')
 const menuFile={name:'manual.png',type:'image/png',size:1,src:white.src,arrayBuffer:async()=>new ArrayBuffer(0)}
 await fakeFiles('sourceFile',[menuFile])
 await until(()=>$('markCanvas')&&$('acceptFace'),'manual outline')
 tap($('markCanvas'),.35,.4);hit('restartPt')
 for(const [x,y] of [[.25,.5],[.36,.31],[.64,.31],[.75,.5],[.64,.69],[.36,.69]])tap($('markCanvas'),x,y)
 hit('acceptFace');await photo();assert(E('!!capture().manual'))
 hit('detailsBtn');change($('identity'),'Tourmaline');$('stoneTitle').value='Trial stone';hit('detailSave');await photo()
 assert.equal(E('active.mat'),'Tourmaline')
 hit('proofOpen');change($('labName'),'Observation only','input');hit('saveProof');assert(E('!!active.proof'))
 nav('profiles');hit('calibrate');await until(()=>$('markCanvas')?.onclick,'measurement')
 tap($('markCanvas'),.22,.5);tap($('markCanvas'),.78,.5);change($('refLength'),'5');hit('useScale')
 assert(E('active.width>0'))
 for(let i of [0,1]){
  press(QQ('#checks button')[i]);await fakeFiles('sourceFile',[menuFile])
  await until(()=>$('profileOK')&&$('markCanvas').onclick,'profile '+i)
  if(!$('resetProfile').disabled)hit('resetProfile')
  const k=i?E('active.k'):1
  tap($('markCanvas'),.2,.25);tap($('markCanvas'),.8,.25);tap($('markCanvas'),.5,.25+.6*380/300*.42/k)
  hit('profileOK')
 }
 assert(E('active.checked.ok&&Math.abs(active.depth-.42)<.02'))
 hit('detailsBtn');$('isRing').checked=true;hit('detailSave')
 assert($('calibrate').hidden&&$('checks').hidden)
 nav('cut');assert($('runCut').hidden);hit('openLab');assert($('testStart').hidden)
 nav('inspect');await photo();hit('newStone');change($('setting'),'In jewelry');hit('pickMedia')
 // The browser's decoder is outside the DOM harness. Exercise both the
 // failure path and the ready state without manufacturing a successful scan.
 Object.assign(w.HTMLMediaElement.prototype,{pause(){},load(){},play(){return Promise.resolve()}})
 const clip={name:'demo.mp4',type:'video/mp4',src:'blob:test'}
 await fakeFiles('sourceFile',[clip]);let video=Q('#mediaHolder video')
 assert($('mediaActions').hidden);video.onerror();assert(!$('retryMedia').hidden)
 hit('retryMedia');await fakeFiles('sourceFile',[clip]);video=Q('#mediaHolder video')
 Object.defineProperty(video,'readyState',{get(){return 2}})
 video.onloadeddata();assert(by('mediaActions',/Mark this frame/));assert(!by('mediaActions',/Find clearest/))
 hit('closeModal');hit('openManual');for(const b of QQ('#chapterList button')){press(b);assert(Q('#chapterBody .primary'))}hit('closeGuide')
 console.log('Manual outline, scale, two profiles, ring limits, video recovery and all chapters passed.')
 // These are the private study crops included with the app. Confirm that
 // the real image and its path stay fixed past the old eight-tick rollover.
 hit('newStone');hit('myTray');await photo()
 assert.equal($('firstColor').textContent,'Blue')
 assert.equal($('firstOrigin').textContent,'Unverified')
 assert.equal($('firstTreatment').textContent,'Unverified')
 assert(E("parseFile(JSON.stringify({gemrecut:1,stones:tray.map(withoutSource)})).stones.length===7"))
 hit('idealHere');await ideal()
 const frame=id=>get($(id)).toBuffer('image/png')
 const left=frame('leftGem'),ray=frame('leftRay'),right=frame('rightGem')
 hit('idealPlay');await until(()=>+$('idealScrub').value>=9,'advance nine tilts',25000);hit('idealPlay')
 assert(left.equals(frame('leftGem'))&&ray.equals(frame('leftRay')))
 assert(!right.equals(frame('rightGem')))
 hit('idealNext');assert(!left.equals(frame('leftGem')))
 hit('trayToggle');press(QQ('#tray button')[4])
 assert.equal(QQ('#opalStudy img').length,2)
 assert($('idealGrid').hidden&&Q('#tabs [data-view=model]').hidden)
 nav('inspect');await photo();assert.equal($('firstColor').textContent,'Green')
 assert.equal($('firstOrigin').textContent,'Lab label · unverified')
 hit('newStone');hit('samples');await photo();hit('trayToggle');press(QQ('#tray button')[4]);await photo()
 assert(E('!active.demo&&active.field.phenomenon&&capture()!==undefined'))
 console.log('Fixed photo, independent model playback, manual stepping and both opal routes passed.')
 console.log('Exercised',controls.filter(b=>hits.has(b)).length,'of',controls.length,'remaining',controls.filter(b=>!hits.has(b)).map(b=>b.id||b.textContent))

 assert.equal(controls.filter(b=>hits.has(b)).length,controls.length)
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await wait(110);dom.window.close()})
