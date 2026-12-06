// Rustle the clay leaves and petals, not the silhouette of the branches.
// Each mask is an authored canopy patch intersected with the raw plate hue.
// The lit plate supplies the sample colour, so the same mask works at night.
const clusters=[
 [205,94,36,29,'pink'],[243,78,29,23,'pink'],[276,122,34,24,'pink'],
 [312,89,32,24,'pink'],[348,108,37,23,'pink'],[384,124,18,18,'pink'],
 [155,137,23,20,'green'],[361,186,36,21,'green'],
 [711,100,66,22,'green'],[789,76,63,26,'green'],[811,133,52,26,'green'],
 [642,153,56,23,'green'],[625,199,48,24,'green'],[874,172,60,24,'green'],
];
const ease=(a,b,n)=>{const t=Math.max(0,Math.min(1,(n-a)/(b-a)));return t*t*(3-2*t);};
function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 return c;
}
export function prepareGrove(image,W,H,source=image){
 if(!image||!(W>0&&H>0))return null;
 const base=canvas(W,H).getContext('2d',{willReadFrequently:true});
 base.drawImage(source,0,0,W,H);
 const X=W/1440,Y=H/811;
 const patches=clusters.map(([cx,cy,rx,ry,kind],i)=>{
  const x=Math.round((cx-rx)*X),y=Math.round((cy-ry)*Y),w=Math.round(2*rx*X),h=Math.round(2*ry*Y);
  const raw=base.getImageData(x,y,w,h);
  const mask=canvas(w,h),mg=mask.getContext('2d'),pixels=mg.createImageData(w,h);
  for(let py=0;py<h;py++)for(let px=0;px<w;px++){
   const n=(py*w+px)*4,r=raw.data[n],g=raw.data[n+1],b=raw.data[n+2];
   const v=Math.hypot((px+.5-w/2)/(w/2),(py+.5-h/2)/(h/2));
   const feather=1-ease(.63,1,v);
   const hue=kind==='pink'?
     ease(127,201,r)*ease(8,32,r-g)*ease(-15,5,b-g):
     ease(6,38,g-b)*ease(-52,-5,g-r)*ease(33,90,g);
   pixels.data[n]=pixels.data[n+1]=pixels.data[n+2]=255;
   pixels.data[n+3]=Math.round(feather*hue*218);
  }
  mg.putImageData(pixels,0,0);
  const work=canvas(w,h);return {x,y,w,h,mask,work,c:work.getContext('2d'),i,kind};
 });
 return {image,patches};
}
export function paintGrove(g,grove,t){
 if(!grove)return;
 for(const {x,y,w,h,mask,work,c,i,kind} of grove.patches){
  const gust=Math.sin(t*1.55+i*.61)*.76+Math.sin(t*3.6+i*.83)*.24;
  const dx=gust*(kind==='pink'?5.2:4.4),dy=Math.cos(t*1.75+i*.52)*(kind==='pink'?2.7:1.9);
  c.clearRect(0,0,w,h);
  c.globalCompositeOperation='source-over';
  c.drawImage(grove.image,x+dx,y+dy,w,h,0,0,w,h);
  c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);
  c.globalCompositeOperation='source-over';
  g.drawImage(work,x,y);
 }
}
