let seed=null;let target=41,previous,cacheKey='',scores=[],faceData=null,sideData=null,photo=null,srcURL='',selected='',ghost=false;
function scoreCut(){
 let parts=[];
 for(let tilt of [0,5,10]){
 let good=0,total=0;
 for(let az of (tilt?[0,Math.PI/4]:[0])){
 let v=[Math.sin(tilt*D)*Math.cos(az),Math.sin(tilt*D)*Math.sin(az),-Math.cos(tilt*D)];
 for(let i=0;i<23;i++)for(let j=0;j<23;j++){
 let x=(i-11+.19)*R*aspect/10,y=(j-11+.31)*R/10,r=trace(x,y,false,v);
 if(r){total+=r.weight;if(!r.exit)good+=r.weight}
 }}
 parts.push(100*good/total)
 }
 return {a:P,parts,v:parts.reduce((a,b)=>a+b)/3}
}
function recommend(){
 const key=[kind,aspect,N,C,T,G,n].join(),old=P;
 if(cacheKey!==key){
 scores=[];
 for(let a=35;a<=47;a++){
 $('P').value=a;geometry();scores.push(scoreCut())}
 $('P').value=old;geometry();cacheKey=key}
 let now=scores.find(s=>s.a===old)||scoreCut();
 let best=[...scores,now].sort((x,y)=>y.v-x.v||Math.abs(x.a-old)-Math.abs(y.a-old))[0];
 target=best.a;
 $('best').textContent=target+'° · '+best.v.toFixed(1)+'% average top exit';
 $('comparison').innerHTML='<div><b>Incidence</b><b>0°</b><b>5°</b><b>10°</b><b>Mean</b></div>'+[now,best].map((s,i)=>'<div><b>'+(i?'Target':'Current')+' '+s.a+'°</b>'+[...s.parts,s.v].map(v=>'<span>'+v.toFixed(1)+'%</span>').join('')+'</div>').join('');
 $('chart').innerHTML=scores.map(s=>'<button aria-label="'+s.a+' degrees, '+s.v.toFixed(1)+' percent" data-angle="'+s.a+'" class="'+(s.a===target?'winner ':'')+(s.a===old?'current':'')+'"><span style="height:'+Math.max(2,s.v*.34)+'px"></span>'+s.a+'°</button>').join('');
 let difference=best.v-now.v;
 $('reason').textContent=(difference<.05?'Keep the current angle in this simulation.':difference<1?'Under 1 percentage point separates the cuts. Treat them as close.':'Target gains '+difference.toFixed(1)+' percentage points on average.')+' Target depth ≈ '+(50*Math.tan(target*D)).toFixed(1)+'% of width.';
 $('apply').disabled=old===target;$('undo').hidden=previous==null;
 $('oP').textContent=old+'°  /  target '+target+'°';report()
}
function tryAngle(v){previous=+$('P').value;$('P').value=v;update()}
$('chart').onclick=e=>{let b=e.target.closest('button');if(b)tryAngle(+b.dataset.angle)};
$('apply').onclick=()=>tryAngle(target);
$('undo').onclick=()=>{$('P').value=previous;previous=null;update()};
$('openFilm').onclick=()=>{$('scanGem').value=$('gem').value;$('sideLabel').hidden=!!guided||!faceData||$('mount').value==='ring';$('film').hidden=false;$('film').scrollIntoView({block:'start'})};
const movie=$('movie'),frame=$('frame'),msg=$('msg'),buf=document.createElement('canvas'),gc=buf.getContext('2d',{willReadFrequently:true});
let timer=0,epoch=0,pending=false;
const fallback='Try a cropped screenshot of a sharp frame, or select a browser-compatible MP4.';
function clearSource(){$('track').hidden=false;$('tray').replaceChildren();
 if(!$('stopScan').hidden)$('stopScan').onclick();
 epoch++;pending=false;clearTimeout(timer);clearReview();$('retry').hidden=true;
 for(const k of ['onloadedmetadata','onloadeddata','oncanplay','onplaying','onseeked','onerror','ontimeupdate'])movie[k]=null;
 if(photo)photo.onload=photo.onerror=null;
 movie.pause();movie.removeAttribute('src');movie.load();movie.hidden=true;photo=null;if(srcURL)URL.revokeObjectURL(srcURL);srcURL='';
 $('zoom').value='1';$('file').value=''
}
function clearAll(){clearSource();faceData=sideData=null;frame.hidden=true;$('film').hidden=true;$('coin').value='0';msg.textContent='Choose a video or photo.';report()}
$('clearFilm').onclick=clearAll;
$('coin').onchange=()=>{clearReview();faceData=sideData=null;frame.hidden=true;msg.textContent='Scale changed. Estimate the face again.';report()}
function finishLoad(){clearTimeout(timer);pending=false;$('retry').hidden=true}
function loadMedia(f,demo=false){
 clearSource();let token=epoch;frame.hidden=true;
 let sideFile=!guided&&faceData&&$('nextSide').checked&&!demo&&$('mount').value==='loose';$('nextSide').checked=false;if(!sideFile)faceData=sideData=null;else {sideData=null;unstable=!!faceData.uncertain}
 report();
 let image=!demo&&(f.type.startsWith('image/')||/\.(jpg|jpeg|png|heic|webp|avif)$/i.test(f.name));
 function fail(message){if(token!==epoch)return;finishLoad();msg.textContent=message;$('retry').hidden=image}
 function ready(){
 if(token!==epoch||!pending||(!image&&(movie.readyState<2||!movie.videoWidth)))return;
 finishLoad();movie.pause();
 if(image&&!sideFile&&$('mount').value==='loose'&&!+$('coin').value){try{if(trayPhoto())return}catch(e){$('tray').replaceChildren()}}
 if(!image&&!demo&&!sideFile&&!+$('coin').value&&movie.duration>=.5){$('track').onclick();return}if(!faceData)capture(false);else msg.textContent='Your previous face estimate is retained. Choose Estimate side for the same stone or Estimate face for a new one.';
 if(demo&&faceData)msg.textContent='Synthetic ring · known L/W 1.34. Try Check 5 video frames.'
 }
 pending=true;msg.textContent=image?'Opening photo…':'Opening video on your device…';
 timer=setTimeout(()=>{if(token!==epoch||!pending)return;
 if(image){fail('Photo did not open. Try a JPEG or PNG screenshot.');return}
 ready();if(pending){$('retry').hidden=false;msg.textContent='No frame yet. Tap Play or retry. '+fallback}},8000);
 try{
 if(!demo)srcURL=URL.createObjectURL(f);
 if(image){$('track').hidden=true;photo=new Image();photo.onload=ready;photo.onerror=()=>fail('Photo could not be decoded. Try a JPEG or PNG screenshot.');photo.src=srcURL;return}
 movie.hidden=false;movie.muted=true;movie.playsInline=true;movie.preload='auto';
 movie.onloadedmetadata=()=>{if(pending&&token===epoch){msg.textContent='Video recognized. Waiting for a picture. Tap Play if paused.';ready()}};
 movie.onloadeddata=movie.oncanplay=movie.onplaying=movie.onseeked=movie.ontimeupdate=ready;
 movie.onerror=()=>fail('Could not decode this video. '+fallback);
 movie.src=demo?'ring.mp4':srcURL;movie.load();kick(token)
 }catch(err){fail('Could not open the selected file. '+fallback)}
}
function kick(token){
 let p=movie.play();if(p)p.catch(()=>{if(token===epoch&&pending){$('retry').hidden=false;msg.textContent='Tap Play or retry to start the clip. '+fallback}})
}
$('file').onchange=()=>{let f=$('file').files[0];if(f)loadMedia(f)}
$('retry').onclick=()=>{if(movie.hidden)return;if(movie.readyState>=2){capture(false);return}pending=true;if(movie.error)movie.load();msg.textContent='Tap Play to show the first frame. '+fallback;kick(epoch)}
$('zoom').onchange=()=>{if(photo||movie.readyState>=2)capture(false)}
$('front').onclick=()=>capture(false);$('profile').onclick=()=>capture(true);
function capture(side,batch=false){if(side&&guided){$('guide3').hidden=false;go3(1);return}$('tray').replaceChildren();if(!batch&&!side)clearReview();
if(!photo&&!movie.hidden&&movie.readyState<2){msg.textContent='No frame yet. Tap Play or retry. '+fallback;$('retry').hidden=false;return}
seed=null;movie.pause();let src=photo||movie,w=src.videoWidth||src.naturalWidth||src.width,h=src.videoHeight||src.naturalHeight||src.height;
if(!w||!h){msg.textContent='Choose a clip or try the demo first.';return}
finishLoad();let z=+$('zoom').value,k=540/Math.max(w,h);buf.width=Math.max(1,Math.round(w*k));buf.height=Math.max(1,Math.round(h*k));
try{gc.drawImage(src,(w-w/z)/2,(h-h/z)/2,w/z,h/z,0,0,buf.width,buf.height)}catch(e){msg.textContent='Could not read the frame. '+fallback;if(batch)throw Error(msg.textContent);return}
if(side)sideData=null;else faceData=sideData=null;
try{scan(side)}catch(e){msg.textContent=e.message}report()
}
function scan(side){
let W=buf.width,Ht=buf.height,L=W*Ht,pix=gc.getImageData(0,0,W,Ht).data;
frame.width=W;frame.height=Ht;frame.hidden=false;let g=frame.getContext('2d');g.drawImage(buf,0,0);
let edge=[[],[],[]];for(let i=0;i<L;i+=3){let x=i%W,y=i/W|0;if(x<6||x>W-7||y<6||y>Ht-7)for(let j=0;j<3;j++)edge[j].push(pix[4*i+j])}
let bg=edge.map(a=>a.sort((a,b)=>a-b)[a.length>>1]),mask=new Uint8Array(L),parts=[];
for(let i=0;i<L;i++)mask[i]=Math.hypot(pix[i*4]-bg[0],pix[i*4+1]-bg[1],pix[i*4+2]-bg[2])>58?1:0;
for(let i=0;i<L;i++){if(!mask[i])continue;
let list=[i],l=W,r=0,t=Ht,b=0;mask[i]=0;
for(let j=0;j<list.length;j++){let q=list[j],x=q%W,y=q/W|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
for(let u of [q-1,q+1,q-W,q+W])if(mask[u]){list.push(u);mask[u]=0}}
let w=r-l+1,h=b-t+1,cx=(r+l)/2,cy=(b+t)/2;
if(w>=18&&h>=16&&l>1&&r<W-2&&t>1&&b<Ht-2&&list.length>.22*w*h)parts.push({l,r,t,b,w,h,cx,cy,list,dist:Math.hypot(cx-W/2,cy-Ht/2)})}
let scale=0,coin;
if(+$('coin').value){coin=parts.filter(o=>o.cx<W*.42&&Math.abs(o.w/o.h-1)<.1&&o.list.length/o.w/o.h>.55).sort((a,b)=>b.w-a.w)[0];if(!coin)throw Error('Quarter not detected. Show the full coin at left or choose proportions only.');scale=24.26*2/(coin.w+coin.h);g.strokeStyle='#ffa845';g.lineWidth=2;g.beginPath();g.arc(coin.cx,coin.cy,coin.w/2,0,7);g.stroke()}
if($('mount').value==='ring')return mounted(pix,W,Ht,g,scale);
let o=parts.filter(x=>x!==coin).sort((a,b)=>a.dist-b.dist)[0];
if(!o||o.dist>Math.min(W,Ht)*.35)throw Error('No clear centered outline. Move closer and use a plain contrasting background.');
let {w,h,l,r,t,b,cx,cy,list}=o,rows={},rgb=[0,0,0],xx=0,xy=0,yy=0;
for(let q of list){let x=q%W,y=q/W|0;xx+=(x-cx)**2;xy+=(x-cx)*(y-cy);yy+=(y-cy)**2;for(let j=0;j<3;j++)rgb[j]+=pix[4*q+j];let z=rows[y]||[W,0];rows[y]=[Math.min(z[0],x),Math.max(z[1],x)]}
g.fillStyle='#00ffb0';for(let y in rows)for(let x of rows[y])g.fillRect(x-1,y,3,2);
if(side){
 if(!faceData)throw Error('Estimate a face first, then pause on the side.');
 let band=Object.keys(rows).map(Number).filter(y=>rows[y][1]-rows[y][0]>=.965*(w-1)),gy=Math.max(...band),d=b-gy;
 if(d/w<.15||d/w>.82||gy-t<.03*w||Math.abs((rows[b][0]+rows[b][1])/2-cx)>.18*w)throw Error('Side profile unclear. Keep the girdle horizontal and the tip down.');
 g.strokeStyle='#ffad36';g.lineWidth=2;g.beginPath();g.moveTo(l,gy);g.lineTo(r,gy);g.lineTo(cx,b);g.stroke();
 sideData={ratio:d/w,angle:Math.atan(2*d/w)/D,mm:w*scale};
}else{
 let a=.5*Math.atan2(2*xy,xx-yy),c=Math.cos(a),s=Math.sin(a),u=0,v=0;
 for(let q of list){let x=q%W-cx,y=(q/W|0)-cy;u=Math.max(u,Math.abs(c*x+s*y));v=Math.max(v,Math.abs(c*y-s*x))}
 faceData={ratio:Math.max(u,v)/Math.min(u,v),length:2*Math.max(u,v)*scale,width:2*Math.min(u,v)*scale,rgb:rgb.map(z=>Math.round(z/list.length))};
}
msg.textContent=side?'Check the orange line against the lower girdle. A mismatch invalidates depth.':'Check the mint edges. Pause on another frame and re-estimate if they miss the outline.'
}
function report(){
 if(window.gemGuideReady){
 if(guided&&guided.face!==faceData){if(sideData?.guided)sideData=null;reset3()}
 $('return3').hidden=$('guide3').hidden||!faceData||!!guided
 if(!$('guide3').hidden&&!faceData)render3()
 }
 if($('scanGem'))$('scanGem').value=$('gem').value;$('sideLabel').hidden=!!guided||!faceData||$('mount').value==='ring';
$('useScan').hidden=!faceData||!!guided&&!sideData?.guided;
let m=$('measurements'),d=$('decision');m.textContent=d.textContent='';$('visual').hidden=!faceData;$('showLab').hidden=!faceData;if(!faceData)return;
 if(!faceData.shape){faceData.shape=$('scanShape').value==='Round'&&faceData.ratio>1.1?'Oval':$('scanShape').value;$('scanShape').value=faceData.shape}
 if(!$('guide3').hidden)render3();
 replica();
let f=faceData,s=sideData;
m.textContent=f.shape+' · Estimated L/W '+f.ratio.toFixed(2)+(f.width?' · '+f.length.toFixed(1)+' × '+f.width.toFixed(1)+' mm':' · no scale')+(s?' · pavilion ≈ '+(100*s.ratio).toFixed(0)+'% of side span · effective slope '+s.angle.toFixed(1)+'°'+(s.mm?' · depth ≈ '+(s.mm*s.ratio).toFixed(1)+' mm':''):'');
let g=frame.getContext('2d'),w=frame.width,h=frame.height;
if(unstable){d.textContent='Retake before evaluating the cut. The chart is a separate simulation.';return}if(f.ring){d.textContent='Mounted stone · low confidence. '+(f.ratio>1.10?'Elongated visible outline. Preserve the long axis when comparing designs. ':'Near-equal visible axes. Check symmetry across several frames. ')+'Prongs may hide the perimeter. Depth, carats and recut yield unknown. Keep in setting for now. The angle chart below is independent of this scan.';return}
if(f.ratio>3.5){d.textContent='Beyond the 3.5 model limit. Check the outline.';return}
 if(f.shape==='Round'&&f.ratio>1.10){d.textContent='The scan looks elongated. Confirm a different outline or retake straight down.';return}
 if(f.shape!=='Round'){d.textContent=f.shape+' · '+(s?'Compare the short width only. Confirm the profile spans the short axis.':'Keep the outline for now. Add a side view across the short width to compare depth.')+' '+(['Oval','Pear','Marquise','Heart'].includes(f.shape)?'Watch the center while rocking the stone. A moving dark band may be a reflection.': 'Check the corners and edges for chips before planning a recut.')+' The simulation assumes one tier. Confirm the actual facet layout before cutting.';return}
if(!s){d.textContent='Near-equal axes. Add a level side frame to assess depth. No recut recommendation yet.';return}
let keep=Math.min(1,2*s.ratio/Math.tan(target*D));
d.textContent='If round and '+materials[$('gem').value][0].toLowerCase()+', the '+target+'° model '+(keep<.999?'would sacrifice at least about '+(100*(1-keep)).toFixed(1)+'% of width. Compare a shallower design before cutting.':'fits the estimated depth. Check zoning and crown clearance before considering a recut.')+' Assumes straight facets and a fixed girdle plane. Confirm with calipers.'
}
$('sample').onclick=()=>{$('mount').value='ring';$('profile').hidden=true;$('coin').value='0';loadMedia(null,true)}
let hits=[],picked=null,progress=-1,anim;
$('glass').onclick=()=>{ghost=!ghost;$('glass').classList.toggle('on',ghost);view()}
$('play').onclick=()=>{cancelAnimationFrame(anim);let start=performance.now();function tick(t){progress=(t-start)/2600;if(progress>1)progress=-1;else anim=requestAnimationFrame(tick);view()}anim=requestAnimationFrame(tick)}
$('model').onpointerup=e=>{if(!drag||Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>5)return;let c=$('model'),g=c.getContext('2d'),r=c.getBoundingClientRect();for(let [f,pts] of hits){path(g,pts);if(g.isPointInPath((e.clientX-r.left)*2,(e.clientY-r.top)*2)){picked=f;$('part').textContent=f.type+' · '+(Math.acos(Math.min(1,Math.abs(f.normal[2])))/D).toFixed(1)+'°';view();break}}}
var azimuth=.38,elevation=.74
function replica(canvasId='replica'){
 let [g,a,b]=ctx(canvasId),f=faceData,k=f.ratio,size=Math.min(a/(k*2.5),b/(2.5+Math.max(0,k-1)*1.8)),co=Math.cos,si=Math.sin
 let contour=polygon(f.shape,k),ring=(i,r,z)=>[r*contour[i%contour.length][0],r*contour[i%contour.length][1],z],proj=([x,y,z])=>{let q=x*si(azimuth)+y*co(azimuth);return [(x*co(azimuth)-y*si(azimuth))*size,-(q*si(elevation)+z*co(elevation))*size,-q*co(elevation)+z*si(elevation)]}
 function face(pts){let pp=pts.map(proj),[o,p,q]=pp,u=add(p,o,-1),v=add(q,o,-1),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);if(n[2]>=0)return;let l=Math.abs(dot(n,[.42,-.28,-.86])/len);path(g,pp);g.closePath();g.fillStyle='rgb('+f.rgb.map(x=>Math.round(x*(.46+l*.8)+70*l**18)).join(',')+')';g.fill();g.strokeStyle='#ffffff66';g.stroke()}
 let table=[];for(let i=0;i<contour.length;i++){let j=i+1,t=ring(i,.55,.54),a=ring(i,1,.25),b=ring(j,1,.25),c=ring(i,1,.19),d=ring(j,1,.19);table.push(t);face([a,b,ring(j,.55,.54),t]);face([c,d,b,a]);face([[0,0,.19-2*(sideData?.ratio||.42)],d,c])}face(table)
}
let hold;
$('replica').onpointerdown=e=>{hold=[e.clientX,e.clientY,azimuth,elevation];e.target.setPointerCapture(e.pointerId)}
$('replica').onpointermove=e=>{if(hold){azimuth=hold[2]+(e.clientX-hold[0])*.015;elevation=hold[3]+(e.clientY-hold[1])*.015;replica()}}
$('replica').onlostpointercapture=()=>hold=null
function mounted(pix,W,H,g,scale){
 let x0=seed?seed[0]*W:W/2,y0=seed?seed[1]*H:H/2,S=Math.min(W,H),radius=.065*S;
 function chrom(i){let r=pix[4*i],v=pix[4*i+1],b=pix[4*i+2],a=r-v,c=b-v;return [a,c,Math.hypot(a,c)]}
 let sx=0,sy=0,num=0;
 for(let y=Math.max(0,Math.floor(y0-radius));y<Math.min(H,y0+radius);y++)for(let x=Math.max(0,Math.floor(x0-radius));x<Math.min(W,x0+radius);x++){
 let [a,b,k]=chrom(y*W+x);if(k>24){sx+=a/k;sy+=b/k;num++}}
 let strength=Math.hypot(sx,sy);
 if(strength<.47*num||num<radius*radius*.3)throw Error('Insufficient color separation. Tap the colored center or use softer light. Clear stones and matching metals may need professional measurement.');
 sx/=strength;sy/=strength;
 let m=new Uint8Array(W*H);
 for(let i=0;i<m.length;i++){let [a,b,k]=chrom(i);m[i]=+(k>22&&(a*sx+b*sy)>.79*k)}
 let rays=[],step=Math.PI/90;
 for(let j=0;j<180;j++){
 let c=Math.cos(j*step),s=Math.sin(j*step),last=0,gap=0;
 for(let d=1;d<S*.65;d++){let x=Math.round(x0+c*d),y=Math.round(y0+s*d);if(x<1||x>=W-1||y<1||y>=H-1)break;
 if(m[y*W+x]){last=d;gap=0}else if(++gap>S*.036&&d>radius)break}
 rays.push(last)}
 let med=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)],mid=med(rays);
 if(mid<13||mid>S*.48)throw Error('Boundary unclear. Center the stone and leave room around it.');
 let pts=[],rgb=[0,0,0],count=0;
 for(let j=0;j<180;j++){let d=med([-2,-1,0,1,2].map(k=>rays[(j+k+180)%180]));if(d<mid*.38||d>mid*2.3)continue;
 let x=Math.cos(j*step),y=Math.sin(j*step);pts.push([x*d+x0,y*d+y0]);
 for(let u=1;u<d;u+=3){let i=Math.round(y0+u*y)*W+Math.round(x0+u*x);if(m[i]){count++;for(let k=0;k<3;k++)rgb[k]+=pix[4*i+k]}}}
 if(pts.length<125||!count)throw Error('Too many blocked edges. Try another frame.');
 let q=(a,f)=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length*f)],span=a=>{let p=pts.map(([x,y])=>x*Math.cos(a)+y*Math.sin(a));return q(p,.97)-q(p,.03)};
 let axes=Array.from({length:90},(_,i)=>span(i*Math.PI/90)),L=Math.max(...axes),A=axes.indexOf(L)*Math.PI/90,V=span(A+Math.PI/2);
 g.strokeStyle='#52ffd1';g.lineWidth=2;path(g,pts);g.closePath();g.stroke();
 if(V<16||L/V>2.35||pts.some(([x,y])=>x<3||x>=W-3||y<3||y>=H-3))throw Error('Unreliable boundary. Recenter or change angle.');
 faceData={ratio:L/V,length:L*scale,width:V*scale,rgb:rgb.map(v=>Math.round(v/count)),ring:true};
 msg.textContent='Check the mint contour. Tap the center of the gem in the analyzed frame to retry. Reject any outline that includes metal, halo or adjacent stones.'
}

$('profile').hidden=$('mount').value==='ring'
$('mount').onchange=()=>{$('profile').hidden=$('mount').value==='ring';$('coin').onchange();if(photo||movie.readyState>=2)capture(false)}
frame.onclick=e=>{if(faceData?.auto||$('mount').value!=='ring')return;clearReview();let r=frame.getBoundingClientRect(),k=Math.min(r.width/frame.width,r.height/frame.height);seed=[.5+(e.clientX-r.left-r.width/2)/(frame.width*k),.5+(e.clientY-r.top-r.height/2)/(frame.height*k)];faceData=null;try{scan(false)}catch(err){msg.textContent=err.message}report()}
function summarize(rows){
 let valid=rows.filter(Boolean).sort((a,b)=>a.ratio-b.ratio);
 if(valid.length<4)return {text:valid.length+'/5 usable frames. Retake face-up with a steady camera and softer light.',ok:false}
 let low=valid[0].ratio,high=valid.at(-1).ratio,median=valid.length===5?valid[2].ratio:(valid[1].ratio+valid[2].ratio)/2;
 let dims=valid.map(o=>o.width).filter(Boolean),spread=high/low-1;
 let stable=spread<=.05&&(!dims.length||Math.max(...dims)/Math.min(...dims)<=1.08);
 return {text:valid.length+'/5 usable · median L/W '+median.toFixed(2)+' · range '+low.toFixed(2)+'–'+high.toFixed(2)+(dims.length?' · width '+Math.min(...dims).toFixed(1)+'–'+Math.max(...dims).toFixed(1)+' mm':'')+'. '+(stable?'Repeatable in this clip. Check the outlines for consistent errors.':'Unstable outline or scale. Retake before using the estimate.'),ok:stable}
}
function clearReview(){$('optics').hidden=true;$('strip').replaceChildren();$('review').textContent='';unstable=false}
let unstable=false
function seekAt(time){
 if(Math.abs(movie.currentTime-time)<.001&&movie.readyState>=2)return Promise.resolve();
 return new Promise((ok,no)=>{
 let id=setTimeout(()=>finish(false),4500);
 function finish(pass){clearTimeout(id);movie.removeEventListener('seeked',done);if(pass)ok();else no(Error('Cannot seek through this clip. Try a shorter MP4.'))}
 function done(){finish(true)}
 movie.addEventListener('seeked',done);movie.currentTime=time
 })
}
$('series').onclick=async()=>{
 if(movie.hidden||!Number.isFinite(movie.duration)||movie.duration<.5){msg.textContent='Choose a video at least half a second long. Pause at the start of a steady face-up view.';return}
 movie.pause();let start=movie.currentTime,span=Math.min(1,movie.duration-.06),base=Math.min(start,movie.duration-.06-span),rows=[];
 clearReview();$('film').inert=true;movie.controls=false;let results=[];
 try{
 for(let i=0;i<5;i++){
 msg.textContent='Checking frame '+(i+1)+' of 5…';
 let t=base+span*i/4;await seekAt(t);capture(false,true);rows.push(faceData);
 let fig=document.createElement('figure'),pic=document.createElement('canvas');pic.width=140;pic.height=120;
 let k=Math.min(140/frame.width,120/frame.height);
 pic.getContext('2d').drawImage(frame,(140-k*frame.width)/2,(120-k*frame.height)/2,k*frame.width,k*frame.height);
 let caption=document.createElement('figcaption');caption.textContent=faceData?faceData.ratio.toFixed(2):'Miss';fig.append(pic,caption);$('strip').append(fig);
 if(faceData)results.push({t,ratio:faceData.ratio})
 }
 let summary=summarize(rows);$('review').textContent=summary.text;unstable=!summary.ok;
 if(results.length){results.sort((a,b)=>a.ratio-b.ratio);await seekAt(results[Math.floor(results.length/2)].t);capture(false,true);msg.textContent='Showing a representative frame. Mint edges should follow only the stone.'}
 else msg.textContent='No reliable contour found.'
 }catch(e){unstable=true;msg.textContent=e.message}
 finally{$('film').inert=false;movie.controls=true;report()}
}

function explainRay(r){
 const pts=r.points,deg=r.exit===3?null:Math.acos(Math.max(-1,Math.min(1,(pts.at(-1)[2]-pts.at(-2)[2])/(.24*R))))/D;
 const near=r.exit===0&&deg<=15;
 const color=near?'#78e5bd':r.exit===0?'#ffda87':r.exit===3?'#ddd':'#ffad98';
 const label=r.exit===3?'Trace limit':r.exit===1?'Bottom leakage':r.exit===2?'Rim leakage':near?'Useful face-up return':deg>=90?'Top exit directed sideways or down':'Angled return';
 $('labelRay').textContent='GOLD RAY  /  '+(deg===null?'UNRESOLVED':deg.toFixed(1)+'° FROM VERTICAL');
 $('headingRay').textContent=label;$('headingRay').style.color=color;
 $('whyRay').textContent=r.exit===3?'The simulation stopped before an exit. Move the entry point to try another path.':r.exit===1?'The ray escapes through the pavilion. Even if it then points upward, it has already left through the bottom. Look for a broad coral patch on the map before suspecting a window.':r.exit===2?'The ray escapes through the girdle, the narrow rim. It contributes little to this face-up view.':near?'The ray exits through the '+r.end.toLowerCase()+' within the shaded 15° zone. It can contribute to brightness if the source and eye line up.':'The ray leaves through the '+r.end.toLowerCase()+' outside the shaded 15° zone. The map counts a top exit, but the ray misses this viewing zone. It may flash from another angle.';
 let a=(deg||0)*D;
 $('compass').innerHTML='<svg viewBox="0 0 112 130" role="img" aria-label="Exit direction relative to an overhead observer"><path d="M24 72L11 24Q24 20 37 24Z" fill="#61dfad55" stroke="#7adcc5"/><path d="M24 20V122M4 72H98" stroke="#adcaca" stroke-dasharray="3 4"/><path d="M10 11Q24 -2 38 11Q24 24 10 11Z" fill="none" stroke="white"/><circle cx="24" cy="11" r="4" fill="white"/><text x="44" y="15" fill="white" font-size="11">Eye</text><text x="43" y="36" fill="#91e8cc" font-size="11">15°</text><circle cx="24" cy="72" r="4" fill="white"/>'+(deg===null?'':'<g transform="translate(24 72) rotate('+deg+')"><path d="M0 0V-40" stroke="#ffd376" stroke-width="3"/><path d="M0 -48L-5 -37H5Z" fill="#ffd376"/></g>')+'</svg>';
 $('steps').textContent='Entry → '+r.bounces+' internal '+(r.bounces===1?'reflection':'reflections')+' → '+(r.exit===3?'unresolved':r.end.toLowerCase()+' exit');
 $('pathInfo').textContent=r.first+'. The critical angle is '+(Math.asin(1/n)/D).toFixed(1)+'°. At the first internal hit, angles above this threshold reflect completely. Measure from the perpendicular to the facet.';
}
function lesson(i,p){
 previous=null;preset(i);$('P').value=p;update();$('play').click()
}
$('direct').onclick=()=>lesson(0,41);$('leak').onclick=()=>lesson(0,49);
$('sapphireQuick').onclick=()=>lesson(0,38);$('quartzQuick').onclick=()=>lesson(5,38)

let scanNumber=0, lastFace=null, lastPacket='', hadScan=false;
function sendScan(force=false){
 let win=$('cases').contentWindow;
 if(!win||typeof win.importScan!=='function')return;
 let f=faceData;
 if(!f){if(hadScan)win.importScan(null);lastPacket='';hadScan=false;return}
 if(f!==lastFace){lastFace=f;scanNumber++}
 let p={id:scanNumber,shape:f.shape,ratio:f.ratio,width:f.width,length:f.length,ring:!!f.ring,side:sideData,unstable:unstable||!!guided&&!sideData?.guided,material:materials[+$('gem').value][0],angle:kind===f.shape&&Math.abs(aspect-f.ratio)<.055?target:null,review:(sideData?.guided?'Two profiles checked · ':'')+$('review').textContent,demo:movie.getAttribute('src')==='ring.mp4'};
 let key=JSON.stringify(p);
 if(force||key!==lastPacket){win.importScan(p);lastPacket=key;hadScan=true}
}
$('cases').addEventListener('load',()=>{if(!$('cases').hidden)sendScan()})
$('useScan').onclick=()=>{tab(false);sendScan(true)}

$('scanGem').innerHTML=$('gem').innerHTML
$('scanGem').value=$('gem').value
$('scanGem').onchange=()=>{$('gem').value=$('scanGem').value;update();report()}
function locate(W,H,p,t,prev){
 const mask=new Uint8Array(W*H),S=Math.min(W,H)
 for(let i=0;i<mask.length;i++){
 let j=i*4,r=p[j],g=p[j+1],b=p[j+2],high=Math.max(r,g,b)
 mask[i]=high-Math.min(r,g,b)>Math.max(24,high*.30)
 }
 let best=null
 for(let i=0;i<mask.length;i++){
 if(!mask[i])continue
 let q=[i],l=W,r=0,u=H,b=0;mask[i]=0
 for(let k=0;k<q.length;k++){
 let a=q[k],x=a%W,y=a/W|0;l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);b=Math.max(b,y)
 for(let z of [a-1,a+1,a-W,a+W])if(mask[z]){mask[z]=0;q.push(z)}
 }
 let w=r-l+1,h=b-u+1,x=(r+l)/2,y=(b+u)/2,size=Math.max(w,h),fill=q.length/w/h
 if(l<3||u<3||r>=W-3||b>=H-3||Math.min(w,h)<14||size>S*.85||fill<.36||fill>.96)continue
 if(prev&&(Math.hypot(prev.x-x,prev.y-y)>S*.36||Math.abs(Math.log(size/prev.size))>.4))continue
 let rgb=[0,0,0],edge=0,center=0,rim=0,nc=0,nr=0
 const light=a=>(p[a*4]+2*p[a*4+1]+p[a*4+2])/4
 for(let a of q){for(let j=0;j<3;j++)rgb[j]+=p[4*a+j];edge+=Math.abs(light(a+1)-light(a-1))+Math.abs(light(a+W)-light(a-W))}
 for(let j=u;j<=b;j++)for(let k=l;k<=r;k++){
 let d=Math.hypot((k-x)/w,(j-y)/h)
 if(d<.17){center+=light(j*W+k);nc++}else if(d>.30&&d<.41){rim+=light(j*W+k);nr++}
 }
 let span=a=>{let c=Math.cos(a),s=Math.sin(a),lo=Infinity,hi=-Infinity
 for(let z of q){let v=(z%W)*c+(z/W|0)*s;lo=Math.min(lo,v);hi=Math.max(hi,v)}return hi-lo+1}
 let V=Infinity,A=0
 for(let j=0;j<45;j++){let a=j*Math.PI/45,v=span(a);if(v<V){V=v;A=a}}
 let ratio=span(A+Math.PI/2)/V
 if(ratio>2.15)continue
 let score=Math.sqrt(q.length)*Math.min(85,edge/q.length)*fill/(1+Math.hypot(x-W/2,y-H/2)/S)
 if(!best||score>best.score)best={x,y,size,score,ratio,rgb:rgb.map(v=>Math.round(v/q.length)),delta:center/nc-rim/nr,t,q}
 }
 return best
}
let run=0
$('stopScan').onclick=()=>{run++;$('film').querySelectorAll('[data-busy]').forEach(e=>{e.disabled=false;delete e.dataset.busy});movie.controls=true;$('stopScan').hidden=true;msg.textContent='Scan stopped. Use manual controls or try again.'}
$('track').onclick=async()=>{
 if(movie.hidden||!Number.isFinite(movie.duration)||movie.duration<.5||movie.readyState<2){msg.textContent='Choose a video of at least half a second first.';return}
 if(+$('coin').value){msg.textContent='Use Estimate face for coin scale or select Proportions only for tracking.';$('manual').open=true;return}
 clearReview();faceData=sideData=null;frame.hidden=true;report();movie.pause();movie.controls=false
 const id=++run,end=movie.duration-.06,k=Math.min(1,640/Math.max(movie.videoWidth,movie.videoHeight)),W=buf.width=Math.round(movie.videoWidth*k),H=buf.height=Math.round(movie.videoHeight*k)
 $('film').querySelectorAll('input,select,button:not(#stopScan):not(#clearFilm)').forEach(e=>{if(!e.disabled){e.disabled=true;e.dataset.busy=1}})
 $('stopScan').hidden=false
 async function read(t,prev){
 await seekAt(t);if(id!==run)throw Error('Stopped')
 gc.drawImage(movie,0,0,W,H)
 return locate(W,H,gc.getImageData(0,0,W,H).data,t,prev)
 }
 function draw(o,c){
 let s=Math.round(o.size*1.6),l=Math.round(o.x-s/2),u=Math.round(o.y-s/2)
 c.width=c.height=s;let g=c.getContext('2d');g.drawImage(buf,-l,-u)
 let rows={}
 for(let a of o.q){let x=a%W,y=a/W|0,z=rows[y]||[W,0];rows[y]=[Math.min(x,z[0]),Math.max(x,z[1])]}
 g.fillStyle='#43ffb9';for(let y in rows)for(let x of rows[y])g.fillRect(x-l,y-u,Math.ceil(s/120),1)
 }
 try{
 let best=null
 let candidates=[];for(let j=0;j<17;j++){
 msg.textContent='Looking for a sharp colored outline · '+(j+1)+'/17'
 let o=await read(end*j/16)
 if(o)candidates.push(o)
 }
 if(candidates.length){let median=candidates.map(o=>o.ratio).sort((a,b)=>a-b)[Math.floor(candidates.length/2)],rank=o=>o.score/(1+6*Math.abs(o.ratio-median));best=candidates.sort((a,b)=>rank(b)-rank(a))[0]}
 if(!best)throw Error('No distinct colored edge. Move closer, use neutral light or try Estimate face under Manual controls.')
 let span=Math.min(.8,end),start=Math.max(0,Math.min(end-span,best.t-span/2)),rows=[],prev=best
 for(let j=0;j<5;j++){
 msg.textContent='Following the outline · '+(j+1)+'/5'
 let o=await read(start+j*span/4,prev);rows.push(o)
 let fig=document.createElement('figure'),cap=document.createElement('figcaption'),pic=document.createElement('canvas')
 if(o){prev=o;draw(o,pic)}
 cap.textContent=o?o.ratio.toFixed(2):'Miss';fig.append(pic,cap);$('strip').append(fig)
 }
 let summary=summarize(rows);unstable=!summary.ok;$('review').textContent=summary.text
 let valid=rows.filter(Boolean),bright=valid.filter(o=>o.delta>18).length,dark=valid.filter(o=>o.delta< -18).length
 $('optics').hidden=false
 $('optics').textContent=(unstable?'Outline uncertain. Skip the light comparison.':bright>=4?'The center stays brighter than the inner rim. Check for a window by sliding a dark line beneath the loose stone. If you see the line clearly face-up, light may be passing through the bottom.':dark>=4?'The center stays darker than the inner rim. Move the phone slightly to check whether its reflection is blocking light.':'No consistent strong center contrast in these samples. Watch for flashes that move as you tilt the stone.')+' Camera brightness alone cannot establish light leakage or justify a recut.'
 await seekAt(best.t);if(id!==run)return
 gc.drawImage(movie,0,0,W,H);draw(best,frame);frame.hidden=false
 faceData={uncertain:unstable,ratio:best.ratio,rgb:best.rgb,width:0,length:0,ring:$('mount').value==='ring',auto:true}
 faceData.shape=$('scanShape').value==='Round'&&best.ratio>1.10?'Oval':$('scanShape').value
 $('scanShape').value=faceData.shape;setDesign(faceData.shape,best.ratio);update()
 msg.textContent='Selected '+best.t.toFixed(2)+' s · Verify the mint edges and face-up angle below. For a different view, pause the video and use Manual controls.'
 }catch(e){if(id===run){msg.textContent=e.message;$('manual').open=true}}
 finally{if(id===run){let message=msg.textContent;$('stopScan').onclick();msg.textContent=message;report()}}
}

function stones(p,W,H){
 let M=new Uint8Array(W*H),out=[]
 for(let i=0;i<M.length;i++){
 let r=p[4*i],g=p[4*i+1],b=p[4*i+2]+22,hi=Math.max(r,g,b)
 M[i]=hi-Math.min(r,g,b)>26
 }
 for(let i=0;i<M.length;i++){
 if(!M[i])continue
 let q=[i],l=W,r=0,t=H,b=0;M[i]=0
 for(let a=0;a<q.length;a++){
 let j=q[a],x=j%W,y=j/W|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 for(let v of [j+1,j-1,j-W,j+W,j-2,j+2,j-2*W,j+2*W])if(M[v]){M[v]=0;q.push(v)}
 }
 let w=r-l+1,h=b-t+1,x=(l+r)/2,y=(b+t)/2
 if(Math.min(w,h)<16||Math.max(w,h)>.8*Math.min(W,H)||l<2||t<2||r>=W-2||b>=H-2||q.length<.20*w*h)continue
 let rgb=[0,0,0],cells=[]
 for(let j of q){cells.push([j%W-x,(j/W|0)-y]);for(let k=0;k<3;k++)rgb[k]+=p[4*j+k]}
 function span(a){let c=Math.cos(a),s=Math.sin(a),lo=Infinity,hi=-Infinity;for(let [u,v] of cells){let d=u*c+v*s;lo=Math.min(lo,d);hi=Math.max(hi,d)}return hi-lo+1}
 let area=Infinity,L,V,angle
 for(let j=0;j<90;j++){
 let a=j*Math.PI/180,u=span(a),v=span(a+Math.PI/2)
 if(u*v<area){area=u*v;L=Math.max(u,v);V=Math.min(u,v);angle=u>=v?a:a+Math.PI/2}
 }
 let ratio=L/V,fill=q.length/area
 if(ratio>3.5||fill<.53)continue
 let glare=0
 for(let j=t;j<=b;j++)for(let k=l;k<=r;k++){let a=(j*W+k)*4;if(Math.min(p[a],p[a+1],p[a+2])>246)glare++}
 out.push({x,y,L,V,ratio,angle,fill,glare:glare/area,rgb:rgb.map(v=>Math.round(v/q.length)),q})
 }
 return out.sort((a,b)=>b.q.length-a.q.length).slice(0,18).sort((a,b)=>a.y-b.y)
}
for(let name in designs){
 for(let id of ['shape','scanShape'])$(id).add(new Option(name,name))
 let btn=document.createElement('button'),pts=polygon(name,designs[name])
 btn.innerHTML='<svg width="54" height="34" viewBox="-2.2 -1.3 4.4 2.6"><polygon points="'+pts.join(' ')+'" fill="#74ccbc" stroke="#215a56" stroke-width=".07"/><polygon points="'+pts.map(([x,y])=>[x*.57,y*.57]).join(' ')+'" fill="#d4f8ef"/></svg>'+name
 btn.onclick=()=>{setDesign(name,designs[name]);update()}
 $('gallery').append(btn)
}
function setDesign(name,k){$('scale3').textContent='';
 $('shape').value=name;$('aspect').value=name==='Round'?1:k
 previous=null
 for(let btn of $('gallery').children)btn.classList.toggle('on',btn.textContent===name)
}
$('shape').onchange=()=>{setDesign($('shape').value,designs[$('shape').value]);update()}
$('aspect').oninput=()=>{$('aspectLabel').textContent=(+$('aspect').value).toFixed(2)+' × width'}
$('aspect').onchange=()=>{previous=null;update()}
$('scanShape').onchange=()=>{if(faceData){faceData.shape=$('scanShape').value;faceData.confirmed=true}setDesign($('scanShape').value,faceData?.ratio||designs[$('scanShape').value]);update()}
$('showLab').onclick=()=>{if(!faceData)return;setDesign(faceData.shape,faceData.ratio);update();$('shapeBox').scrollIntoView()}
function trayPhoto(){
 let img=photo,k=Math.min(1,1500/Math.max(img.naturalWidth,img.naturalHeight)),W=buf.width=Math.round(img.naturalWidth*k),H=buf.height=Math.round(img.naturalHeight*k)
 gc.drawImage(img,0,0,W,H)
 let options=stones(gc.getImageData(0,0,W,H).data,W,H)
 if(!options.length)return false
 let tray=$('tray')
 function select(o,btn,index){
 clearReview();sideData=null
 for(let b of tray.children)b.classList.toggle('on',b===btn)
 let {x,y,L,V,angle,ratio,fill,rgb,glare}=o
 let size=Math.ceil(L*1.7)
 frame.width=frame.height=size;frame.hidden=false
 let g=frame.getContext('2d')
 g.drawImage(buf,size/2-x,size/2-y);g.translate(size/2,size/2);g.rotate(angle);g.strokeStyle='#41ffc5';g.lineWidth=size/90;g.strokeRect(-L/2,-V/2,L,V)
 unstable=glare>.04||fill<.62
 faceData={uncertain:unstable,ratio,rgb,length:0,width:0,auto:true,shape:fill>=.80?(ratio>1.15?'Emerald':'Princess'):(ratio<1.06?'Round':'Oval')}
 $('scanShape').value=faceData.shape
 $('review').textContent='Stone '+index+' · '+(unstable?'Glare or incomplete color boundary. Retake before calculating.':'Single photo · check the mint box against the edges. Verify the suggested outline and material.')
 msg.textContent=options.length+' candidate'+(options.length===1?'':'s')+' · Choose a thumbnail. Shape suggestions are approximate. No material identification.'
 setDesign(faceData.shape,ratio);update()
 }
 options.forEach((o,i)=>{
 let b=document.createElement('button'),c=document.createElement('canvas'),z=o.L*1.55
 c.width=c.height=112;c.getContext('2d').drawImage(buf,o.x-z/2,o.y-z/2,z,z,0,0,112,112)
 b.append(c,'#'+(i+1));b.onclick=()=>select(o,b,i+1);tray.append(b)
 })
 tray.firstChild.click();return true
}
setDesign('Round',1)

const stages=['Face','Width','Length','Underside','Tilt','Light']
const prompts=[
 'Place one loose stone face-up on matte paper in soft daylight. Shoot straight down. Use the photo or video picker, select a stone if needed, then check its outline and material in the camera panel before accepting.',
 'Show the short width from the side. Point the long axis toward the camera. Keep the rim level, flat table up and bottom tip down. Use a plain bright background. Leave both ends of the rim visible.',
 'Rotate the stone a quarter turn about its vertical axis. The long dimension now runs across the screen. Keep the camera level. We’ll compare this depth with the width view.',
 'Optional · Turn the stone upside down. Look straight at the bottom tip. Inspect the meeting points and whether the tip looks centered. Saved for visual comparison only.',
 'Optional · Rock the face gently under diffuse light with a thin dark line below. Pause where the pale area is clearest. Check whether the line appears through both lobes of a figure eight.',
 'Optional · Hold the camera and stone still. Move a small light from side to side. Save a frame to compare moving reflections with the tilt view. These images do not change the geometry.'
]
let guided=null,step3=0,source3='',marks3=[],picking3=false,ready3=false,version3=0
const raw3=document.createElement('canvas'),view3=$('preview3')
function solveProfile(points){
 let [a,b,c]=points
 if(!c)return null
 if(a[0]>b[0])[a,b]=[b,a]
 let dx=b[0]-a[0],dy=b[1]-a[1],square=dx*dx+dy*dy
 if(dx<20||Math.abs(dy)>dx*.16)return null
 let r=((c[1]-a[1])*dx-(c[0]-a[0])*dy)/square
 let offset=((c[0]-a[0])*dx+(c[1]-a[1])*dy)/square
 return r>.065&&r<.95&&offset>.12&&offset<.88?{r,offset}:null
}
function suggest3(p,w,h){
 let lum=i=>(p[4*i]+2*p[4*i+1]+p[4*i+2])/4,border=[],rows=[]
 for(let i=0;i<w*h;i+=5)if(i%w<5||i%w>w-6||i<5*w||i>(h-5)*w)border.push(lum(i))
 border.sort((a,b)=>a-b);let bg=border[border.length>>1]
 if(bg<110)return []
 for(let y=1;y<h-1;y++){
 let l=w,r=0,count=0
 for(let x=1;x<w-1;x++)if(lum(y*w+x)<bg-46){l=Math.min(l,x);r=x;count++}
 if(count>=3&&l>w*.01&&r<w*.99)rows.push({y,l,r,w:r-l})
 }
 let max=Math.max(...rows.map(a=>a.w))
 if(max<w*.12||rows.length<12)return []
 let band=rows.filter(a=>a.w>=max*.975),rim=band.at(-1),tip=rows.at(-1)
 if(!rim||tip.w>max*.32||rim.y-rows[0].y<max*.025||tip.y>=h-3)return []
 let pts=[[rim.l,rim.y],[rim.r,rim.y],[(tip.l+tip.r)/2,tip.y]]
 return solveProfile(pts)?pts:[]
}
function combine3(f,a,b){
 if(!a||!b)return null
 let u=a.r,v=b.r*f.ratio,gap=Math.abs(u-v)/Math.max(u,v)
 return {u,v,gap,ok:gap<=.10,ratio:(u+v)/2}
}
function cleanup3(){
 version3++;let m=$('mov3');m.pause();m.onloadeddata=m.onerror=null;m.removeAttribute('src');m.load()
 if(source3)URL.revokeObjectURL(source3);source3=''
 $('input3').value='';marks3=[];ready3=picking3=false
 for(let id of ['mov3','freeze3','preview3','mark3','save3'])$(id).hidden=true
 $('msg3').textContent=''
}
function reset3(){
 cleanup3();guided=null;step3=0;$('guide3').hidden=true
}
function render3(){
 let on=!!guided
 $('face3').hidden=on;$('work3').hidden=!on
 $('title3').textContent=(step3+1)+' · '+stages[step3]+(step3===1||step3===2?' profile':'')
 $('help3').textContent=prompts[step3]
 $('steps3').replaceChildren()
 stages.forEach((label,i)=>{
 let b=document.createElement('button');b.textContent=(on&&(i===0||guided[i])?'✓ ':'')+label
 b.disabled=!on&&i!==0;b.className=step3===i?'on':''
 b.onclick=()=>{if(!i&&on){if(!confirm('Start a new face and clear the guided views?'))return;guided=null;sideData=null;report()}go3(i)}
 $('steps3').append(b)
 })
 if(!on){$('hint3').textContent=faceData?faceData.shape+' · L/W '+faceData.ratio.toFixed(2)+' · '+materials[+$('gem').value][0]+' selected. Verify the mint edges below.':'No face yet. Choose a photo or video first.';return}
 let f=guided.face,pair=combine3(f,guided[1],guided[2]),v=$('views3')
 v.replaceChildren()
 for(let j=1;j<=5;j++)if(guided[j]){let bt=document.createElement('button');bt.append(guided[j].pic,stages[j]);bt.onclick=()=>go3(j);v.append(bt)}
 let pc=x=>(100*x).toFixed(1)+'%'
 $('read3').textContent=f.shape+' · '+materials[+$('gem').value][0]+' assumed · L/W '+f.ratio.toFixed(2)+(f.width?' · '+f.width.toFixed(2)+' mm wide':' · no scale')+' | Depth as a share of width · short view '+(guided[1]?pc(guided[1].r):'pending')+' · long view '+(guided[2]?pc(guided[2].r*f.ratio):'pending')
 $('verdict3').textContent=(!pair?'Capture both profiles. Depth is illustrative until they agree.':pair.ok?'Profiles agree within the 10% screening tolerance. Estimated pavilion depth '+pc(pair.ratio)+' of width'+(f.width?' ≈ '+(pair.ratio*f.width).toFixed(2)+' mm':'')+'.':'Depth estimates differ by '+pc(pair.gap)+'. Retake a level profile. The model shows placeholder depth.')+' Crown, girdle and facet pattern are assumed.'
 $('calc3').disabled=!(pair?.ok);$('lab3').disabled=!(pair?.ok)
 replica('twin3')
}
function go3(i){cleanup3();step3=i;render3();$('guide3').scrollIntoView({block:'start'})}
$('start3').onclick=()=>{$('guide3').hidden=false;render3();$('return3').hidden=!faceData||!!guided;$('guide3').scrollIntoView()}
$('end3').onclick=()=>{$('guide3').hidden=true;$('return3').hidden=true;$('mov3').pause()}
$('choose3').onclick=()=>{$('openFilm').click();$('file').click()}
$('accept3').onclick=()=>{
 if(!faceData||faceData.ring||unstable||faceData.ratio>3.5||faceData.shape==='Round'&&faceData.ratio>1.1){$('hint3').textContent='Choose a clear, stable loose face and confirm a matching outline. Mounted stones need a visible pavilion.';return}
 guided={face:faceData};sideData=null;$('nextSide').checked=false;step3=1;report();go3(1)
}
function paint3(){
 let c=view3,g=c.getContext('2d'),s=Math.max(2,c.width/220)
 g.drawImage(raw3,0,0);g.strokeStyle='#00ffc1';g.lineWidth=s
 if(marks3.length){path(g,marks3);if(marks3.length===3)g.closePath();g.stroke()}
 for(let [x,y] of marks3){g.beginPath();g.arc(x,y,2*s,0,7);g.fillStyle='#ffb731';g.fill();g.stroke()}
 let valid=solveProfile(marks3)
 $('mark3').hidden=step3>2;$('save3').hidden=!ready3||step3<=2&&!valid
 $('msg3').textContent=step3>2?'Save this reference frame for visual review.':valid?'Check both lower rim endpoints and the bottom tip. Depth ≈ '+(100*valid.r).toFixed(1)+'% of this span.':picking3?['Tap the left end of the lower rim.','Tap the right end of the lower rim.','Tap the bottom tip.'][marks3.length]:'No reliable profile. Tap Mark three points or retake with the rim level.'
}
function freeze3(src){
 let w=src.videoWidth||src.naturalWidth,h=src.videoHeight||src.naturalHeight
 if(!w||!h)return
 let k=Math.min(1,1100/Math.max(w,h))
 view3.width=raw3.width=Math.round(w*k);view3.height=raw3.height=Math.round(h*k)
 let g=raw3.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,raw3.width,raw3.height)
 ready3=true;view3.hidden=false;picking3=false
 marks3=step3<=2?suggest3(g.getImageData(0,0,raw3.width,raw3.height).data,raw3.width,raw3.height):[]
 paint3()
}
$('mark3').onclick=()=>{marks3=[];picking3=true;paint3()}
view3.onclick=e=>{if(!picking3)return;let r=view3.getBoundingClientRect()
 marks3.push([(e.clientX-r.left)*view3.width/r.width,(e.clientY-r.top)*view3.height/r.height])
 if(marks3.length===3)picking3=false
 paint3()
}
$('input3').onchange=()=>{
 let f=$('input3').files[0];if(!f)return
 cleanup3();let id=version3,video=f.type.startsWith('video/')||/\.(mov|mp4|m4v)$/i.test(f.name),src=video?$('mov3'):new Image()
 source3=URL.createObjectURL(f);$('msg3').textContent='Opening view…'
 let fail=()=>{if(id===version3&&!ready3)$('msg3').textContent='Try Play and Use paused frame, or choose a still JPEG.'}
 setTimeout(fail,8000);src.onerror=fail
 if(video){src.hidden=false;src.onloadeddata=()=>{if(id===version3)$('msg3').textContent='Pause on a sharp frame and tap Use paused frame.'};$('freeze3').hidden=false}
 else src.onload=()=>{if(id===version3)freeze3(src)}
 src.src=source3
}
$('freeze3').onclick=()=>{$('mov3').pause();freeze3($('mov3'))}
$('save3').onclick=()=>{
 if(!ready3||!guided)return
 let m=solveProfile(marks3);if(step3<=2&&!m)return
 let pic=document.createElement('canvas');pic.width=160;pic.height=130;let k=Math.min(160/view3.width,130/view3.height)
 pic.getContext('2d').drawImage(view3,(160-view3.width*k)/2,(130-view3.height*k)/2,view3.width*k,view3.height*k)
 guided[step3]={...m,pic}
 let pair=combine3(faceData,guided[1],guided[2])
 sideData=pair?.ok?{ratio:pair.ratio,angle:Math.atan(2*pair.ratio)/D,mm:faceData.width||0,guided:true}:null
 report();go3(!guided[1]?1:!guided[2]?2:!pair.ok?step3:Math.min(5,step3+1))
}
function match3(){
 setDesign(faceData.shape,faceData.ratio)
 let a=sideData.angle
 if(a<28||a>55){$('verdict3').textContent='Profile outside the 28–55° optical slider range. Keep the measured depth in the calculator.';return false}
 $('P').value=Math.round(2*a)/2
 if(!faceData.width||faceData.width<4||faceData.width>16)$('w').value=8
 if(faceData.width>=4&&faceData.width<=16)$('w').value=faceData.width
 update();$('scale3').textContent='Guided profile applied · '+$('P').value+'° equivalent depth angle. '+(faceData.width>=4&&faceData.width<=16?'Width transferred from face reference.':'Width set to 8 mm for illustration only.');return true
}
$('lab3').onclick=()=>{if(match3())$('shapeBox').scrollIntoView()}
$('calc3').onclick=()=>{if(!match3()){setDesign(faceData.shape,faceData.ratio);update()}$('useScan').click()}
$('twin3').onpointerdown=e=>{hold=[e.clientX,e.clientY,azimuth,elevation];e.target.setPointerCapture(e.pointerId)}
$('twin3').onpointermove=e=>{if(hold){azimuth=hold[2]+(e.clientX-hold[0])*.015;elevation=hold[3]+(e.clientY-hold[1])*.015;replica('twin3')}}
$('twin3').onlostpointercapture=()=>hold=null

window.gemGuideReady=true
$('return3').onclick=()=>{$('guide3').hidden=false;render3();$('guide3').scrollIntoView()}
startLab()
