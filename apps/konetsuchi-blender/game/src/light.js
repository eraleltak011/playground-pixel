// A paint-once lighting plate for each room and time. All texture and
// silhouette detail stays aligned with the original map projection.
import {blenderLight} from './blender-art.js';
const ROOM_LIGHT={
 home:{window:[.374,.148,.623,.387],lights:[[.103,.348,.064],[.77,.322,.094],[.882,.332,.06]],reflections:[[.44,.548,.29],[.71,.568,.16]]},
 'bath-side':{lights:[[.15,.32,.08],[.55,.34,.075],[.9,.37,.10]],reflections:[[.28,.57,.23],[.74,.62,.21]]},
 'bath-top':{lights:[[.15,.27,.07],[.81,.29,.10],[.50,.82,.10]],reflections:[[.27,.49,.23],[.73,.54,.21]]},
 bath:{window:[.202,.127,.776,.382],lights:[[.095,.340,.049],[.884,.35,.05],[.954,.409,.049]],reflections:[[.185,.553,.23],[.771,.683,.27]]},
 changing:{window:[.265,.129,.759,.426],lights:[[.101,.331,.07],[.875,.330,.07],[.946,.377,.049]],reflections:[[.343,.635,.27],[.814,.638,.21]]},
 lounge:{window:[.225,.129,.745,.407],lights:[[.109,.361,.063],[.886,.364,.068],[.744,.365,.075]],reflections:[[.332,.628,.27],[.812,.630,.28]]},
 sauna:{lights:[[.076,.382,.104],[.924,.38,.104],[.164,.575,.092],[.482,.505,.10]],reflections:[[.318,.583,.28],[.713,.644,.26]]},
 shop:{window:[.263,.213,.755,.397],lights:[[.206,.196,.079],[.893,.251,.093],[.945,.383,.087],[.827,.408,.082]],reflections:[[.391,.594,.25],[.81,.609,.23]]},
 bus:{window:[.11,.20,.89,.45],lights:[[.29,.23,.08],[.63,.24,.10],[.86,.27,.085]],reflections:[[.37,.65,.25],[.76,.57,.22]]},
 'mall-food':{lights:[[.20,.33,.11],[.48,.32,.13],[.80,.29,.10]],reflections:[[.26,.63,.24],[.70,.55,.24]]},
 'mall-style':{lights:[[.19,.33,.11],[.49,.34,.13],[.83,.29,.12]],reflections:[[.29,.63,.22],[.72,.59,.25]]},
 'mall-books':{lights:[[.16,.32,.09],[.44,.27,.12],[.82,.32,.14]],reflections:[[.24,.6,.17],[.73,.62,.24]]},
 lanes:{lights:[[.16,.28,.1],[.50,.31,.1],[.80,.30,.1]],reflections:[[.16,.55,.13],[.51,.58,.18],[.82,.57,.14]]},
 pachinko:{lights:[[.19,.36,.11],[.46,.32,.14],[.81,.37,.12]],reflections:[[.21,.60,.17],[.74,.61,.20]]},
 reuse:{lights:[[.2,.33,.12],[.54,.35,.11],[.84,.31,.12]],reflections:[[.24,.62,.18],[.69,.65,.18]]},
 office:{lights:[[.21,.26,.087],[.51,.21,.11],[.76,.34,.092]],reflections:[[.34,.58,.16],[.72,.61,.15]]},
 station:{lights:[[.21,.33,.14],[.48,.3,.13],[.81,.32,.14]],reflections:[[.25,.59,.21],[.74,.58,.24]]},
 town:{lights:[[.17,.28,.058],[.39,.28,.055],[.112,.394,.077],[.744,.36,.113]],reflections:[[.14,.58,.14],[.718,.585,.19]]},
 market:{lights:[[.18,.30,.10],[.53,.375,.10],[.84,.34,.12]],reflections:[[.255,.61,.24],[.75,.58,.245]]},
 entry:{lights:[[.243,.236,.065],[.767,.235,.067],[.49,.401,.10]],reflections:[[.47,.66,.26],[.76,.54,.16]]},
 courtyard:{lights:[[.051,.317,.07],[.446,.306,.035],[.573,.36,.034],[.945,.317,.065]],reflections:[[.25,.58,.17],[.62,.51,.14],[.89,.54,.20]]},
 outdoor:{lights:[[.057,.338,.066],[.359,.329,.034],[.655,.347,.034],[.913,.343,.052],[.960,.393,.054]],reflections:[[.187,.477,.148],[.320,.529,.135],[.680,.632,.236],[.881,.601,.19]]}
};
Object.assign(ROOM_LIGHT,blenderLight); // Blender rooms: lamp/window positions from the scene
const mix=(a,b,p)=>a+(b-a)*p;
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const ease=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t);};
function skyFromTop(data,w,h,blue=false){
 const size=w*h,seen=new Uint8Array(size),q=new Int32Array(size);
 let tail=0;
 // Only choose sky-coloured pixels connected to the top of the plate;
 // do not paint above trees or change the distant hills and the garden.
 const valid=(i)=>{
  const y=(i/w)|0;
  if(y>h*.32)return false;
  const p=i*4,r=data[p],g=data[p+1],b=data[p+2];
  return (blue&&b>130&&b-r>10&&g>104&&b>=g-3&&g-r<80)||(r>87&&r-g>13&&b-g>-32&&(r>132||b>98));
 };
 for(let x=0;x<w;x++)if(valid(x)){q[tail++]=x;seen[x]=1;}
 for(let head=0;head<tail;head++){
  const p=q[head],x=p%w;
  for(const n of [x===0?-1:p-1,x===w-1?-1:p+1,p-w,p+w]){
   if(n>=0&&n<size&&!seen[n]&&valid(n)){seen[n]=1;q[tail++]=n;}
  }
 }
 return seen;
}
function colorPoolDistance(x,y,items){let strength=0;for(const [u,v,r] of items){
 const dx=(x-u)*.95,dy=(y-v)*1.1,m=(dx*dx+dy*dy)/(r*r);
 if(m<2.9)strength+=Math.exp(-m*1.67);
 }return Math.min(1,strength);}
export function prepareLightPlate(image,slug,mode,W,H){
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});
 g.drawImage(image,0,0,W,H);
 const img=g.getImageData(0,0,W,H),d=img.data,night=mode==='night',outside=(slug==='outdoor'&&!blenderLight.outdoor)||slug==='courtyard'||slug==='town'||slug==='lanes';
 const notes=ROOM_LIGHT[slug]??ROOM_LIGHT.bath,sky=outside?skyFromTop(d,W,H,(slug==='town'||slug==='lanes')):null;
 const [wl,wt,wr,wb]=notes.window??[0,0,0,0],moon=[.729,.082];
 for(let yy=0,p=0;yy<H;yy++){
  const y=yy/H,skyy=clamp(y/.30),edge=clamp((y-.49)*2);
  for(let xx=0;xx<W;xx++,p+=4){
   const x=xx/W,r=d[p],v=d[p+1],b=d[p+2],l=(r*.22+v*.66+b*.12)/255;
   if(!night){
    if(sky?.[p/4]){
     const source=ease(14,45,r-v)*.83+.12;
     const blend=clamp((y-.08)*3.35);
     const glow=Math.max(0,(r-v)/255)*17;
     d[p]=mix(r,mix(119,246,blend)+glow,source);
     d[p+1]=mix(v,mix(179,218,blend)+glow*.75,source*.92);
     d[p+2]=mix(b,mix(224,181,blend),source*.90);
    }else{
     // Daylight lifts the shaded clay and keeps its warm, fired texture.
     d[p]=r*.98+8*l;d[p+1]=v*1.017+7*l;d[p+2]=b*1.04+9*l;
    }
    continue;
   }
   if(sky?.[p/4]){
    const a=ease(14,53,r-v)*.85+.115;
    const moonD=Math.hypot((x-moon[0])*1.77,y-moon[1]);
    const h= Math.max(0,1-moonD/.16)**2*.61;
    const detail=(l-.52)*12;
    let sr=mix(17,51,skyy)+detail+h*30,sg=mix(27,63,skyy)+detail+h*47,sb=mix(60,101,skyy)+detail+h*59;
    const disc=1-ease(.021,.0228,moonD);
    sr=mix(sr,250,disc);sg=mix(sg,241,disc);sb=mix(sb,202,disc);
    d[p]=mix( r*.39,sr,a);d[p+1]=mix(v*.49,sg,a);d[p+2]=mix(b*.62+10,sb,a);
    continue;
   }
   const lamp=colorPoolDistance(x,y,notes.lights), bounce=colorPoolDistance(x,y,notes.reflections)*.61;
   const warm=clamp(lamp*.82+bounce*.63);
   const window=outside?0:ease(wl-.06,wl+.026,x)*(1-ease(wr-.019,wr+.05,x))*ease(wt-.022,wt+.035,y)*(1-ease(wb-.035,wb+.09,y));
   const cool=.76+edge*.08-window*.25;
   const dR=r*(.43+warm*.43-window*.17)+2+warm*21;
   const dG=v*(.55+warm*.36-window*.11)+5+warm*9;
   const dB=b*(cool+warm*.14)+14*l+8+window*12-warm*7;
   d[p]=dR;d[p+1]=dG;d[p+2]=dB;
  }
 }
 g.putImageData(img,0,0);
 if(night&&sky){
  g.fillStyle='#e5e8c1';
  for(let i=0;i<68;i++){
   const x=((i*379+87)%W)|0,y=((i*283+17)%(H*.195))|0;
   if(!sky[y*W+x]||Math.hypot((x/W-moon[0])*1.77,y/H-moon[1])<.035)continue;
   g.globalAlpha=.35+(i%4)*.13;g.fillRect(x,y,i%8===0?2:1,i%8===0?2:1);
  }
  g.globalAlpha=1;
 }
 return c;
}
