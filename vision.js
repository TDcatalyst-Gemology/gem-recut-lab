'use strict';
const Vision=(()=>{
const rad=Math.PI/180,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]||0
function hull(a){
 a.sort((p,q)=>p[0]-q[0]||p[1]-q[1])
 let res=[]
 for(let i=0;i<2;i++){
 let start=res.length
 for(let p of a){
  while(res.length>start+1){
   let b=res.at(-1),c=res.at(-2)
   if((b[0]-c[0])*(p[1]-c[1])-(b[1]-c[1])*(p[0]-c[0])>0)break
   res.pop()
  }
  res.push(p)
 }
 res.pop();a.reverse()
 }
 return res
}
function contains(poly,x,y){
 let odd=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
 let a=poly[i],b=poly[j]
 if((a[1]>y)!=(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])odd=!odd
 }
 return odd
}
function box(h){
 let A=Infinity,ret
 for(let i=0;i<180;i++){
 let a=i*.5*rad,c=Math.cos(a),s=Math.sin(a),l=Infinity,r=-l,t=l,b=r
 for(let [x,y] of h){
  let u=x*c+y*s,v=-x*s+y*c
  if(u<l)l=u;if(u>r)r=u;if(v<t)t=v;if(v>b)b=v
 }
 let w=r-l+1,H=b-t+1
 if(w*H<A){A=w*H;let angle=a+(w>=H?0:Math.PI/2)
 ret={x:((l+r)*c-(t+b)*s)/2,y:((l+r)*s+(t+b)*c)/2,L:Math.max(w,H),V:Math.min(w,H),angle:angle>Math.PI/2?angle-Math.PI:angle}}
 }
 return ret
}
function ellipse(x,y,L,V,angle=0){
 let c=Math.cos(angle),s=Math.sin(angle)
 let poly=Array.from({length:32},(_,i)=>{let a=i*Math.PI/16,u=L/2*Math.cos(a),v=V/2*Math.sin(a);return [x+c*u-s*v,y+s*u+c*v]})
 return {x,y,L,V,angle,poly,manual:true,fill:.78}
}
function detect(p,W,H,mode='normal',seed){
 let len=W*H,M=new Uint8Array(len),out=[],S=Math.min(W,H)
 let bg=[],bias=mode==='warm'?22:0
 if(mode==='outline'){
 for(let i=0;i<len;i+=7)if(i%W<5||i%W>=W-5||i<5*W||i>len-5*W)bg.push((p[i*4]+2*p[i*4+1]+p[i*4+2])/4)
 bg=median(bg)
 }
 let rg=0,bg0=0
 if(mode==='color'&&seed){
 let n=0
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
 let k=(Math.floor(seed[0]+i)+Math.floor(seed[1]+j)*W)*4
 if(k<0||k>=4*len)continue
 rg+=p[k]-p[k+1];bg0+=p[k+2]-p[k+1];n++}
 if(n){rg/=n;bg0/=n}
 }
 for(let i=0;i<len;i++){
 let j=4*i,r=p[j],g=p[j+1],b=p[j+2]+bias,hi=Math.max(r,g,b),ch=hi-Math.min(r,g,b)
 M[i]=mode==='outline'?Math.abs((r+g*2+b)/4-bg)>46:mode==='color'?ch>14&&((r-g)*rg+(b-g)*bg0)>.72*Math.hypot(r-g,b-g)*Math.hypot(rg,bg0):mode==='warm'?ch>26:ch>Math.max(24,hi*.3)
 }
 let q=new Int32Array(len)
 for(let i=0;i<len;i++){
 if(!M[i])continue
 let n=1,l=W,r=0,t=H,b=0;q[0]=i;M[i]=0
 for(let a=0;a<n;a++){
 let j=q[a],x=j%W,y=j/W|0;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 for(let off=1;off<=(mode==='normal'?1:2);off++){
 for(let v of [j+off,j-off,j-off*W,j+off*W])if(M[v]){M[v]=0;q[n++]=v}
 }}
 let w=r-l+1,h=b-t+1
 if(Math.min(w,h)<13||l<2||t<2||r>=W-2||b>=H-2||n<.19*w*h||n>.75*len)continue
 let left=new Int32Array(h).fill(W),right=new Int32Array(h),pts=[]
 for(let j=0;j<n;j++){let x=q[j]%W,y=(q[j]/W|0)-t;left[y]=Math.min(left[y],x);right[y]=Math.max(right[y],x)}
 for(let y=0;y<h;y++)if(left[y]<W)pts.push([left[y],y+t],[right[y],y+t])
 let poly=hull(pts);if(poly.length<4)continue
 let rect=box(poly),fill=n/rect.L/rect.V
 if(rect.L/rect.V>3.5||rect.V<11||fill<(mode==='warm'?.53:.39)||Math.max(w,h)>S*1.6)continue
 out.push({...rect,poly,fill,mode})
 }
 return out.sort((a,b)=>b.L*b.V-a.L*a.V).slice(0,24).sort((a,b)=>a.y-b.y)
}
function local(f,x,y){
 let c=Math.cos(f.angle),s=Math.sin(f.angle),u=x*f.L/2,v=y*f.V/2
 return [f.x+u*c-v*s,f.y+u*s+v*c]
}
function normalized(f,x,y){
 let u=x-f.x,v=y-f.y,c=Math.cos(f.angle),s=Math.sin(f.angle)
 return [2*(u*c+v*s)/f.L,2*(v*c-u*s)/f.V]
}
// Sample native detail only inside a contracted stone mask. The Laplacian to gradient ratio
// discounts scene contrast. Edge energy and scale prevent featureless noise dominating.
function quality(p,W,H,f,area=null){
 const luma=i=>.25*(p[i*4]+2*p[i*4+1]+p[i*4+2])
 let n=0,clipped=0,grad=0,lap=0,mean=0,sum=0,rgb=[0,0,0],edge=0
 let step=area?1:Math.max(1,Math.floor(f.L/240))
 let scales=0,detail=0,coherent=0,weights=0
 // Match gradient directions at two pixel scales to suppress noise.
 const center=area?local(f,area.u,area.v):null,rad2=(.19*f.V)**2
 let startX=Math.max(2,Math.floor(f.x-f.L*.69)),startY=Math.max(2,Math.floor(f.y-f.L*.69))
 for(let y=startY;y<Math.min(H-2,f.y+.69*f.L);y+=step)for(let x=startX;x<Math.min(W-2,f.x+.69*f.L);x+=step){
 if(area&&(x-center[0])**2+(y-center[1])**2>rad2)continue
 if(!contains(f.poly,f.x+(x-f.x)*1.15,f.y+(y-f.y)*1.15))continue
 let i=y*W+x,Y=luma(i),a=luma(i-1),b=luma(i+1),c=luma(i-W),d=luma(i+W)
 n++;if(Y>243||Math.min(p[4*i],p[4*i+1],p[4*i+2])>234)clipped++
 mean+=Y;sum+=Y*Y
 let strength=Math.hypot(a-b,c-d),delta=Math.abs(4*Y-a-b-c-d)
 grad+=Math.min(160,strength);lap+=Math.min(160,delta);if(strength>=26)edge++
 let gx=a-b,gy=c-d,xx=luma(i-2)-luma(i+2),yy=luma(i-2*W)-luma(i+2*W)
 let e1=gx*gx+gy*gy,e2=xx*xx+yy*yy
 if(e1+e2>14*14){
  let agreement=clamp((gx*xx+gy*yy)/Math.sqrt(1+e1*e2))
  let wt=Math.min(1,16000/(e1+e2))
  detail+=wt*e1*agreement;scales+=wt*e2
  coherent+=wt*(e1+e2)*agreement;weights+=wt*(e1+e2)
 }
 for(let k=0;k<3;k++)rgb[k]+=p[4*i+k]
 }
 let observed=n;n=n||1
 let glare=clipped/n,contrast=Math.sqrt(Math.max(0,sum/n-(mean/n)**2))
 let detailRatio=detail/(scales+32*n),coherence=coherent/(weights+1)
 let raw=clamp((lap/(grad+3*n)-.08)*1.65)*.50+.30*clamp(grad/n/44)+.20*clamp(edge/n/.46)
 let focus=clamp((.55*raw+.45*clamp((detailRatio-.205)/.25))*clamp((coherence-.32)/.46))
 let size=clamp(Math.sqrt(f.V/135)),score=100*focus**.77*(.50+.50*size)*(.85+.15*clamp(contrast/50))*(1-Math.min(.92,glare*3.5))*(f.manual?1:clamp(f.fill/.63,.42,1))
 return {focus,detailRatio,coherence,observed,glare,contrast,score,rgb:rgb.map(v=>Math.round(v/n)),mean:mean/n,n}
}
function rank(items){
 if(!items.length)return []
 let ratios=items.map(o=>o.L/o.V),mid=median(ratios)
 for(let f of items){
  let err=Math.abs(f.L/f.V/mid-1)
  let consistency=items.length>2?1-clamp(err*2,0,.48):1
  f.rank=f.score*consistency
 }
 return items.sort((a,b)=>b.rank-a.rank)
}
function shortlist(frames,limit=7){
 const ordered=rank(frames.slice())
 if(!ordered.length)return []
 const best=ordered[0]
 const good=ordered.filter(t=>t===best||(
   t.focus>=Math.max(.28,best.focus*.78)&&t.rank>=best.rank*.68&&t.glare<Math.max(.07,best.glare+.025)))
 const biggest=good.reduce((a,b)=>b.V>a.V?b:a,best)
 const sharpest=good.reduce((a,b)=>b.focus>a.focus?b:a,best)
 const out=[...new Set([best,sharpest,biggest])]
 for(let dt of [.7,.16,0])for(let f of good){
  if(out.length>=limit)break
  if(out.includes(f)||out.some(t=>Math.abs(f.time-t.time)<dt))continue
  out.push(f)
 }
 return out.slice(0,limit)
}
function photos(p,W,H,mode='auto'){
 let a=mode==='auto'?detect(p,W,H,'warm'):detect(p,W,H,mode)
 if(mode==='auto'&&a.length<2){
  let b=detect(p,W,H,'normal'),c=detect(p,W,H,'outline')
  if(b.length&&(!a.length||b.some(f=>f.L>Math.min(W,H)*.24)))a=b
  if(c.length&&!a.length)a=c
 }
 let ranked=a.map(f=>({...f,...quality(p,W,H,f)}))
 if(mode==='auto'&&ranked.length>2){
 let floor=Math.min(40,median(ranked.map(f=>f.score))*.65)
 ranked=ranked.filter(f=>f.score>floor||f.V>Math.min(W,H)*.09)
 }
 return ranked
}
function video(p,W,H){
 let a=detect(p,W,H,'normal')
 if(!a.length)a=detect(p,W,H,'outline')
 return a.slice(0,16).map(f=>({...f,...quality(p,W,H,f)})).filter(f=>f.fill<.985&&f.V>13&&f.L/f.V<3.3)
}
function matching(a,b){
 let x=a.rgb,y=b.rgb,dx=x[0]-x[1],dy=x[2]-x[1],ex=y[0]-y[1],ey=y[2]-y[1]
 let chr=(dx*ex+dy*ey)/(Math.hypot(dx,dy)*Math.hypot(ex,ey)+1)
 return Math.abs(Math.log((a.L/a.V)/(b.L/b.V)))<.19&&Math.abs(Math.log(a.L/b.L))<.6&&(chr>.64||Math.hypot(dx,dy)<12&&Math.hypot(ex,ey)<12)
}
function choose(groups){
 let candidates=groups.flat(),best,val=-1
 for(let f of candidates){
 let similar=candidates.filter(g=>matching(f,g))
 let support=new Set(similar.map(g=>g.time)).size
 let s=f.score*(.44+.56*clamp(support/5))*(.55+.45*clamp(f.V/48))
 if(s>val){val=s;best=f}
 }
 if(!best)return []
 let out=groups.map(g=>g.filter(t=>matching(best,t)).sort((a,b)=>b.score-a.score)[0]).filter(Boolean)
 return rank(out)
}
const N=52
function evidence(p,W,H,f){
 let cells=new Array(N*N).fill(null),Y=[],C=[],rgb=f.rgb
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
 let u=(i+.5)*2/N-1,v=(j+.5)*2/N-1,[x,y]=local(f,u,v)
 if(!contains(f.poly,f.x+(x-f.x)*1.09,f.y+(y-f.y)*1.09))continue
 let radius=Math.floor(f.V/(N*1.6)),avg=[0,0,0],n=0
 for(let b=-radius;b<=radius;b++)for(let a=-radius;a<=radius;a++){
 let X=Math.round(x)+a,Y=Math.round(y)+b;if(X<0||Y<0||X>=W||Y>=H)continue
 for(let k=0;k<3;k++)avg[k]+=p[4*(Y*W+X)+k];n++
 }
 if(!n)continue
 let [r,g,b]=avg.map(t=>t/n),l=(r+2*g+b)/4,c=(Math.max(r,g,b)-Math.min(r,g,b))/(Math.max(r,g,b)+10)
 Y.push(l);C.push(c)
 cells[j*N+i]={l,c,u,v}
 }
 let level=median(Y),sat=median(C),sigma=median(Y.map(y=>Math.abs(y-level)))
 let mask=cells.map(z=>{
 if(!z)return 0
 if(z.l>239||z.l>209&&z.c<.10&&z.l>level+42)return 3
 if(z.l<level-Math.max(24,sigma*1.3)&&z.l<level*.77)return 2
 if(sat>.12&&((z.c<sat*.72&&z.l>=level-7)||(z.c<sat*.93&&z.l>level+Math.max(48,sigma*1.8))))return 1
 return 0
 })
 return {mask,level,sat,cells,valid:Y.length}
}
function regions(maps,f){
 const map=maps[0],seen=new Uint8Array(N*N),areas=[],a=map.mask
 let min=clamp(Math.ceil(map.valid*.009),12,45)
 for(let j=0;j<a.length;j++){
 if(!a[j]||seen[j])continue
 let q=[j],tag=a[j];seen[j]=1
 for(let i=0;i<q.length;i++){
 let k=q[i];for(let z of [k-1,k+1,k+N,k-N])if(!seen[z]&&a[z]===tag){seen[z]=1;q.push(z)}
 }
 if(q.length<(tag===3?7:min))continue
 let u=0,v=0,l=0,c=0
 for(let z of q){let t=map.cells[z];u+=t.u;v+=t.v;l+=t.l;c+=t.c}
 let n=q.length;u/=n;v/=n;l/=n;c/=n
 let point=q.reduce((k,z)=>Math.hypot(map.cells[z].u-u,map.cells[z].v-v)<Math.hypot(map.cells[k].u-u,map.cells[k].v-v)?z:k,q[0])
 let repeat=maps.filter(m=>q.filter(z=>m.mask[z]===tag).length>=.4*n).length
 areas.push({tag,q,u:map.cells[point].u,v:map.cells[point].v,n,share:n/map.valid,repeat,total:maps.length,l,c,level:map.level,sat:map.sat})
 }
 return areas.sort((a,b)=>b.n-a.n).slice(0,4)
}
return {detect,box,ellipse,hull,contains,quality,local,normalized,photos,video,matching,rank,shortlist,choose,evidence,regions,N,median}
})()
if(typeof module!=='undefined')module.exports=Vision
