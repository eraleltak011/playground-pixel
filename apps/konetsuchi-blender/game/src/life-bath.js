import {blenderCaustics,blenderEmbers} from './blender-art.js';
// Small lighting/prop details placed against the original clay scene plates.
// t is the caller's ambient clock in seconds, so global pause stays deterministic.
const tau = Math.PI*2;
const pulse = (t,f,phase=0) => .5+.5*Math.sin(t*f+phase);
const unit = n => n - Math.floor(n);

function bloom(g,x,y,rx,ry,color,alpha) {
 g.save();
 g.translate(x,y);g.scale(rx,ry);
 const p=g.createRadialGradient(0,0,0,0,0,1);
 p.addColorStop(0,`rgba(${color},${alpha})`);
 p.addColorStop(.42,`rgba(${color},${alpha*.62})`);
 p.addColorStop(1,`rgba(${color},0)`);
 g.fillStyle=p;g.fillRect(-1,-1,2,2);g.restore();
}

function shape(g,pts,W,H) {
 g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x*W,y*H):g.moveTo(x*W,y*H));g.closePath();
}

export function paintBathLife(g,slug,W,H,t,{night=false,bellAnchor=null}={}) {
 const warm=night?'255,171,85':'255,218,149';
 const lift=night?1.12:.9;
 const local=(x,y,rx,ry,color,alpha)=>bloom(g,x*W,y*H,rx*W,ry*H,color,alpha*lift);
 g.save();
 switch(slug){
  case 'entry': {
   // Lamp light rolls along the edges of the checkerboard and the low register.
   const breathe=pulse(t,1.25)*.60+pulse(t,2.31,1)*.40;
   local(.235,.574,.104,.035,warm,.10+.22*breathe);
   local(.755,.533,.092,.043,warm,.12+.23*(1-breathe));
   local(bellAnchor?bellAnchor[0]/1440:.743,bellAnchor?(bellAnchor[1]+8)/811:.393,.052,.018,warm,.13+.17*breathe);
   break;
  }
  case 'bath': case 'outdoor': {
   if(blenderCaustics[slug]){
    // Blender rooms: pale caustics on the wet floor along the tub.
    const pts=blenderCaustics[slug],xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    shape(g,pts,W,H);g.clip();
    for(let i=0;i<8;i++){
     const p=unit(t*.22+i/8);
     local(x0+(x1-x0)*unit(i*.37+.1*Math.sin(t*.7+i)),y0+(y1-y0)*(.55+.4*p),.03,.012,'170,241,221',
      (.18+.1*pulse(t,2.3,i))*Math.sin(p*Math.PI));
    }
    break;
   }
   // Moving pale caustics on dry rim/stone; the water renderer owns both pools.
   shape(g,[[.407,.419],[.449,.425],[.461,.726],[.386,.745],[.390,.692]],W,H);g.clip();
   for(let i=0;i<6;i++){
    const p=unit(t*.28+i/6);
    local(.417+.016*Math.sin(t*2.2+i),.464+p*.23,.024,.012,'170,241,221',
     (.20+.11*pulse(t,2.3,i))*Math.sin(p*Math.PI));
   }
   break;
  }
  case 'changing': {
   // Shoji-transmitted highlights slide just across the floor below the window.
   shape(g,[[.266,.482],[.688,.476],[.735,.679],[.238,.693]],W,H);g.clip();
   for(let i=0;i<4;i++) {
    const d=Math.sin(t*.62+i*.74)*.015;
    local(.33+i*.097+d,.530+i*.014,.071,.045,warm,.10+.19*pulse(t,1.02,i*.9));
   }
   break;
  }
  case 'lounge': {
   // A moving reflection in the cooler glass, with cool light at its foot.
   shape(g,[[.697,.278],[.810,.274],[.812,.452],[.699,.458]],W,H);g.clip();
   const p=unit(t*.20);
   local(.703+p*.106,.366,.026,.092,'202,242,218',.34*Math.sin(p*Math.PI));
   local(.754,.434,.047,.019,'204,234,175',.10+.14*pulse(t,1.8));
   break;
  }
  case 'outdoor': {
   // Lamp reflections flicker against wet paving. No tree, foliage or pool displacement.
   shape(g,[[.535,.431],[.882,.409],[.919,.741],[.510,.769]],W,H);g.clip();
   for(let i=0;i<5;i++){
    const amount=pulse(t,1.53,i*1.21)*.55+pulse(t,3.11,i*.83)*.45;
    local(.621+i*.040+Math.sin(t*1.12+i)*.009,.472+i*.052,.025-i*.001,.007+i*.001,
     '255,185,108',.09+.22*amount);
   }
   break;
  }
  case 'sauna': {
   if(blenderEmbers.sauna){
    // Blender sauna: embers roll behind the stove's front vents.
    const pts=blenderEmbers.sauna,xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    shape(g,pts,W,H);g.clip();
    for(let i=0;i<5;i++)local(x0+(x1-x0)*(i+.5)/5,(y0+y1)/2,(x1-x0)/10,(y1-y0)*.6,i%2?'255,130,57':'255,181,70',.13+.40*pulse(t,3.7+i*.2,i*1.4));
    break;
   }
   // Ember roll within the heater vents at lower left.
   shape(g,[[.113,.543],[.198,.534],[.200,.621],[.116,.632]],W,H);g.clip();
   for(let i=0;i<5;i++){
    local(.126+.014*i,.589,.012,.049,i%2?'255,130,57':'255,181,70',
     .13+.40*pulse(t,3.7+i*.20,i*1.4));
   }
   break;
  }
  case 'shop': {
   // Small glints on the three refrigerator shelves rather than extra dust.
   shape(g,[[.788,.248],[.854,.240],[.862,.538],[.794,.550]],W,H);g.clip();
   for(let i=0;i<3;i++){
    const p=unit(t*.29+i*.31);
    local(.795+p*.065,.316+i*.075,.019,.016,'195,244,230',.44*Math.sin(p*Math.PI));
   }
   break;
  }
  case 'courtyard': {
   // Alternating light on the pictured chime's bell and a blue short-paper glint.
   local(.884,.211,.014,.030,'255,218,133',.18+.32*pulse(t,2.35));
   local(.886+Math.sin(t*2.35)*.006,.264,.015,.043,'129,190,226',.08+.18*pulse(t,2.35,1.2));
   // Two fireflies keep to the stone lantern and away from the walking lane.
   for(let i=0;i<2;i++){
    const a=t*(1.12+i*.19)+i*2.13,x=.408+.026*Math.sin(a)+i*.025,y=.343+.046*Math.cos(a*.84+i);
    local(x,y,.014,.024,'252,222,95',.16+.39*pulse(a,tau*.41));
   }
   break;
  }
 }
 g.restore();
}
