'use strict'
const Detail=(()=>{
 let tone='clear',memo=new Map()
 // Bound resident canvas memory on phones. Keep the native crop for all analysis.
 function enhance(image){
  if(memo.has(image))return memo.get(image)
  let raw=image.getContext?image:block(image),w=raw.width,h=raw.height
  if(w*h>1550000)return image
  const k=Math.max(1,Math.min(8,880/Math.max(w,h)))
  let c=canvas(w*k,h*k),d=Clarity.finish(pixels(raw),w,h,c.width,c.height)
  c.getContext('2d').putImageData(new ImageData(d,c.width,c.height),0,0)
  memo.set(image,c)
  while(memo.size>5)memo.delete(memo.keys().next().value)
  return c
 }
 async function prepare(pic,f){
  let stack=f.stack?await loading(f.stack).catch(()=>null):null
  if(stack&&(stack.width!==pic.width||stack.height!==pic.height))stack=null
  return {image:enhance(stack||pic),fused:!!stack}
 }
 async function stack(video,f,end,cancel){
  let [left,top,side,n]=f.boxCrop,c=canvas(n),g=c.getContext('2d',{willReadFrequently:true})
  let raw=pixels(block(await loading(f.src))),other=[]
  for(let dt of [-.067,-.034,.034,.067]){
   if(cancel())return
   if(f.time+dt<0||f.time+dt>end)continue
   await seek(video,f.time+dt)
   if(cancel())return
   g.fillStyle='#162f3c';g.fillRect(0,0,n,n);g.drawImage(video,left,top,side,side,0,0,n,n)
   let p=pixels(c)
   if(![raw,...other].some(prev=>p.every((v,i)=>v===prev[i])))other.push(p)
  }
  let r=Clarity.blend(raw,n,n,f,other)
  if(!r.used||cancel())return
  g.putImageData(new ImageData(r.data,n,n),0,0)
  f.stack=c.toDataURL('image/png');f.used=r.used;f.coverage=r.share
 }
 function describe(p){
  if(!p||!p.processed)return
  let {f,processed}=p,n=Math.round(f.V),source=Math.round(f.nativeV||f.sourceV||f.V)
  if(layer!=='plain'&&tone==='split')tone='clear'
  activate('detailModes','tone',tone);$('detailSlide').hidden=tone!=='split'
  let state=tone==='raw'?'Original crop':processed.fused?(f.used+1)+' frames · blended at '+pct(f.coverage,0)+' of the interior':'Single frame · smoothed'
  let warning=n<90?' · Fine facets unresolved':f.focus<.36?' · Soft focus':f.glare>.025?' · Glare present':''
  txt('detailSource',state+' · '+n+' px across'+(source>n+2?' ('+source+' in source)':'')+warning)
  let tip=n<130?'Fill more of the view. Aim for about '+fmt(150/n,1)+'× the current width using physical distance or an optical macro lens. ':
      'The stone has useful pixel coverage. '
  txt('captureTip',tip+(f.glare>.025?'Move the lamp to the side or diffuse its light. ':'')+'Rest the phone on a support. Lock focus on the rim, hold still for one second, then tilt slowly. Digital zoom cannot replace a closer view.')
 }
 function draw(g,p,ox,oy,k,w,h,held){
  let pic=p.image,W=pic.width*k,H=pic.height*k
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
  if(!p.processed||held||tone==='raw')g.drawImage(pic,ox,oy,W,H)
  else if(tone==='clear')g.drawImage(p.processed.image,ox,oy,W,H)
  else{
   let cut=Math.round(w*+$('comparePic').value/100)
   g.drawImage(pic,ox,oy,W,H);g.beginPath();g.rect(cut,0,w,h);g.clip()
   g.drawImage(p.processed.image,ox,oy,W,H)
   g.fillStyle='#fafffa';g.fillRect(cut,0,Math.max(2,w/340),h)
  }
  g.restore()
 }
 $('comparePic').oninput=drawActual
 $('detailModes').onclick=e=>{
  if(!e.target.dataset.tone)return
  tone=e.target.dataset.tone
  if(tone==='split'&&layer!=='plain'){spot=0;layer='plain';inspect();return}
  describe(projection);drawActual()
 }
 $('saveDetail').onclick=()=>{
  let p=projection
  if(p?.processed)png(p.processed.image,'gem-clear-'+(p.processed.fused?'blend':'single'))
 }
 return {enhance,prepare,stack,describe,draw}
})()
