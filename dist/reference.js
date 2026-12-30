'use strict'
const Reference=(()=>{
const S=typeof Stereo!=='undefined'?Stereo:require('./calibration.js')
const base=1.68
const rim=[[-3.65,-4.65],[3.65,-4.65],[6.2,-2.1],[6.2,2.1],[3.65,4.65],[-3.65,4.65],[-6.2,2.1],[-6.2,-2.1]].map(p=>[...p,base])
function camera(eye,w=1440,h=1260,f=1640){
 let front=S.unit(S.mul(eye,-1)),right=S.unit(S.cross(front,[0,1,0])),down=S.cross(front,right)
 return {cx:w/2,cy:h/2,pos:eye,axes:eye.map((_,i)=>[right[i],down[i],front[i]]),t:[0,0,Math.hypot(...eye)],f}
}
function draw(c,index,angle=42){
 const eye=[[-25,-14,45],[25,-14,45],[0,-29,45]][index]
 const cam=camera(eye),proj=p=>S.project(cam,p),w=c.width=1440,h=c.height=1260,g=c.getContext('2d')
 let target=[[...rim[0]],[...rim[1]],[.18,0,base+4.65*Math.tan(angle*Math.PI/180)]]
 const tip=target[2]
 function poly(points,fill,stroke,width=2){
  g.beginPath();for(let p of points)g.lineTo(...proj(p));g.closePath()
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 let paper=g.createLinearGradient(0,0,w,h)
 paper.addColorStop(0,'#e4e8e6');paper.addColorStop(.6,'#fbfaf4');paper.addColorStop(1,'#c8d5d9')
 g.fillStyle=paper;g.fillRect(0,0,w,h)
 S.board.forEach(([x,y])=>poly(Array.from({length:96},(_,j)=>[x+Math.cos(j*Math.PI/48),y+Math.sin(j*Math.PI/48),0]),'#0a1921'))
 let lower=rim.map(([x,y])=>[x,y,1.38]),table=rim.map(([x,y])=>[.62*x,.62*y,0])
 g.save();g.shadowColor='#04182852';g.shadowBlur=30;g.shadowOffsetX=26;g.shadowOffsetY=19;poly(lower,'#5296ad');g.restore()
 const colors=['#4ab8cb','#0d546f','#48afbc','#0e557c','#b4ebf1','#217295','#3380a3','#134964']
 for(let j=0;j<8;j++){
  let k=(j+1)%8
  poly([table[j],table[k],lower[k],lower[j]],'#4091a8','#96cfd9')
  poly([lower[j],lower[k],rim[k],rim[j]],'#0b435a','#e9ffff',2)
 }
 let order=rim.map((_,j)=>j).sort((i,j)=>S.dot(rim[i],eye)+S.dot(rim[(i+1)%8],eye)-S.dot(rim[j],eye)-S.dot(rim[(j+1)%8],eye))
 for(let j of order){
  let a=rim[j],b=rim[(j+1)%8]
  if(S.dot(S.cross(S.sub(b,a),S.sub(tip,a)),S.sub(eye,a))<0)continue
  let [x,y]=proj(a),[u,v]=proj(tip),grad=g.createLinearGradient(x,y,u,v)
  grad.addColorStop(0,colors[j]);grad.addColorStop(.76,colors[(j+1+index)%8]);grad.addColorStop(1,colors[(j+4+index)%8])
  poly([a,b,tip],grad,'#d4fcff',2)
  let mix=(a,b,t)=>S.plus(S.mul(a,1-t),b,t)
  poly([mix(a,tip,.05),mix(b,tip,.35),mix(tip,a,.6)],'#ffffff23')
 }
 return {cam,pts:target.map(proj),dots:S.board.map(proj),rim:rim.map(proj),target}
}
return {draw,camera}
})()
if(typeof module!=='undefined')module.exports=Reference
