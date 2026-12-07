// Refract the source photograph rather than laying strokes over it. A small
// offscreen patch is read once per water polygon, then resampled from that
// cached source; the full 1440×811 frame never requires a pixel readback.
const TAU=2*Math.PI,LUT_SIZE=2048,INDEX_MASK=LUT_SIZE-1;
const sine=new Float32Array(LUT_SIZE);
for(let i=0;i<LUT_SIZE;i++)sine[i]=Math.sin(i/LUT_SIZE*TAU);
const turn=LUT_SIZE/TAU;
const angle=r=>Math.round(r*turn)&INDEX_MASK;
const smooth=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;return c;
}
function edgeDistance(x,y,edge){
  let inside=false,nearest=Infinity;
  for(let i=0,j=edge.length-1;i<edge.length;j=i++){
    const [ax,ay]=edge[j],[bx,by]=edge[i],dx=bx-ax,dy=by-ay;
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
    const l=dx*dx+dy*dy;
    if(!l)continue;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l));
    nearest=Math.min(nearest,(x-ax-t*dx)**2+(y-ay-t*dy)**2);
  }
  return inside?Math.sqrt(nearest):-1;
}
function outlet(map,pool,W,H){
  if(pool.id!=='large')return null;
  const coords=map.outlet?map.outlet:map.id==='outdoor'?[246,383]:map.id==='bathhall-clay'?[300,365]:null;
  return coords&&[coords[0]/1440*W,coords[1]/811*H];
}
function clip(g,edge){
  g.beginPath();
  for(let i=0;i<edge.length;i++){
    const [x,y]=edge[i];if(i)g.lineTo(x,y);else g.moveTo(x,y);
  }
  g.closePath();g.clip();
}
function preparePatch(image,map,pool,W,H){
  if(!Array.isArray(pool.edge)||pool.edge.length<3)return null;
  const edge=pool.edge.map(([x,y])=>[x*W,y*H]);
  // Padding is for source samples only; the painted alpha is inside the mask.
  const padding=Math.max(8,Math.ceil(W/1440*21));
  const x0=Math.max(0,Math.floor(Math.min(...edge.map(p=>p[0])))-padding);
  const y0=Math.max(0,Math.floor(Math.min(...edge.map(p=>p[1])))-padding);
  const sx=Math.min(W,Math.ceil(Math.max(...edge.map(p=>p[0]))+padding))-x0;
  const sy=Math.min(H,Math.ceil(Math.max(...edge.map(p=>p[1]))+padding))-y0;
  if(sx<4||sy<4)return null;
  // A nominal 0.70x patch, downshifted only for unusually large water regions.
  const quality=Math.min(.7,Math.sqrt(54000/(sx*sy)));
  const w=Math.max(2,Math.round(sx*quality)),h=Math.max(2,Math.round(sy*quality));
  const raster=canvas(w,h),g=raster.getContext('2d',{willReadFrequently:true});
  if(!g)return null;
  g.imageSmoothingQuality='high';
  const iw=image.naturalWidth||image.width||W,ih=image.naturalHeight||image.height||H;
  g.drawImage(image,x0/W*iw,y0/H*ih,sx/W*iw,sy/H*ih,0,0,w,h);
  const source=g.getImageData(0,0,w,h).data,output=g.createImageData(w,h),data=output.data;
  const n=w*h,ii=new Uint32Array(n),ax=new Float32Array(n),ay=new Float32Array(n);
  const radialX=new Float32Array(n),radialY=new Float32Array(n);
  const phase0=new Uint16Array(n),phase1=new Uint16Array(n),phase2=new Uint16Array(n),phase3=new Uint16Array(n);
  const imagePerPixel=sx/w,imagePerLine=sy/h;
  const strength=W/1440;
  const impact=outlet(map,pool,W,H);
  const partCenter=pool.center ?? [edge[0][0]/W,edge[0][1]/H];
  const [cx,cy]=impact??[partCenter[0]*W,partCenter[1]*H];
  const ellipticity=map.id==='outdoor'?1.44:1.66;
  const small=pool.id!=='large',gain=small?.77:1;
  let nActive=0;
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    const x=x0+(u+.5)*imagePerPixel,y=y0+(v+.5)*imagePerLine;
    const dist=edgeDistance(x,y,edge);
    if(dist<=2.3*strength)continue;
    const xx=(x-cx)/strength,yy=(y-cy)/strength;
    const radius=Math.hypot(xx,yy*ellipticity);
    let protect=1;
    if(impact&&yy<5){
      // Keep pixels of the real waterfall above its impact undistorted.
      const centerLine=xx-yy*.60;
      protect=1-(1-smooth((Math.abs(centerLine)-8)/17))*(1-smooth((yy+12)/17));
    }
    const feather=smooth((dist/strength-2.3)/15)*protect;
    if(feather<.009)continue;
    const j=nActive++,p=v*w+u;
    ii[j]=p;
    data[p*4+3]=Math.round(255*feather);
    const rim=smooth((dist/strength-2.3)/20);
    ax[j]=gain*strength/imagePerPixel*rim*protect;
    ay[j]=gain*strength/imagePerLine*rim*protect;
    const srcX=x/strength,srcY=y/strength;
    phase0[j]=angle(.048*srcX+.096*srcY+.55*Math.sin(srcY*.028));
    phase1[j]=angle(.121*srcX-.052*srcY+.72*Math.sin(srcX*.024));
    phase2[j]=angle(-radius*.118);
    phase3[j]=angle(.023*srcX+.044*srcY+.65*Math.sin(srcX*.034+srcY*.024));
    const spread=(1-smooth(Math.max(0,radius-58)/300))*smooth(radius/13);
    const pulse=spread*(impact?1:.68);
    radialX[j]=xx/(radius||1)*pulse;
    radialY[j]=yy*ellipticity/(radius||1)*pulse;
  }
  return nActive?{raster,g,source,output,data,w,h,sx,sy,x0,y0,edge,nActive,ii,ax,ay,radialX,radialY,phase0,phase1,phase2,phase3}:null;
}
/** Precompute masked sampling patches using the final room image for this lighting state. */
export function prepareSurface(image,map,W,H){
  if(!image||!map?.water?.length||W<8||H<8)return [];
  return map.water.map(pool=>preparePatch(image,map,pool,W,H)).filter(Boolean);
}
/** Composite the water layer after the lit room and before spouts, foam and actors. */
export function paintSurface(g,cache,seconds){
  if(!cache?.length)return;
  const t=Number.isFinite(seconds)?seconds:0;
  const time0=angle(-t*3.2),time1=angle(t*4.4),time2=angle(t*7.6),time3=angle(-t*2.6);
  for(const ca of cache){
    const {w,h,ii,nActive,ax,ay,phase0,phase1,phase2,phase3,radialX,radialY,source,data}=ca;
    for(let i=0;i<nActive;i++){
      const p=ii[i],rawY=(p/w)|0,rawX=p-rawY*w;
      const a=sine[(phase0[i]+time0)&INDEX_MASK];
      const b=sine[(phase1[i]+time1)&INDEX_MASK];
      const c=sine[(phase2[i]+time2)&INDEX_MASK];
      const d=sine[(phase3[i]+time3)&INDEX_MASK];
      const harmonic=sine[(phase2[i]*2+(time2<<1)+295)&INDEX_MASK];
      const radial=8.4*c+2.8*harmonic;
      const dx=Math.max(0,Math.min(w-1.001,rawX+ax[i]*(4.9*a+3.75*b+2.6*d+radial*radialX[i])));
      const dy=Math.max(0,Math.min(h-1.001,rawY+ay[i]*(4.6*a-2.8*b+2.35*d+radial*radialY[i])));
      const x=dx|0,y=dy|0,f=dx-x,z=dy-y,k=(y*w+x)*4,end=k+w*4,q=p*4;
      const left=(1-f),top=1-z,wa=left*top,wb=f*top,wc=left*z,wd=f*z;
      data[q]=source[k]*wa+source[k+4]*wb+source[end]*wc+source[end+4]*wd;
      data[q+1]=source[k+1]*wa+source[k+5]*wb+source[end+1]*wc+source[end+5]*wd;
      data[q+2]=source[k+2]*wa+source[k+6]*wb+source[end+2]*wc+source[end+6]*wd;
    }
    ca.g.putImageData(ca.output,0,0);
    g.save();
    clip(g,ca.edge);
    g.imageSmoothingEnabled=true;
    g.drawImage(ca.raster,ca.x0,ca.y0,ca.sx,ca.sy);
    g.restore();
  }
}
