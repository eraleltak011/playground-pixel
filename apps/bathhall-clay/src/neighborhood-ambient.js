// Moving light is kept inside actual water and floor on the clay plates.
const fract=n=>n-Math.floor(n);
export function paintNeighborhoodAmbient(g,room,W,H,t,night=false){
 if(room==='river'){
  g.save();g.beginPath();g.moveTo(.05*W,.337*H);g.lineTo(.965*W,.332*H);g.lineTo(.95*W,.394*H);g.lineTo(.052*W,.405*H);g.closePath();g.clip();
  g.lineCap='round';
  for(let i=0;i<13;i++){
   const p=fract(t*.078+i*.618),x=(.06+(.88*fract(i*.416+.085*p)))*W,y=(.341+(i%6)*.0102+.003*Math.sin(t+i))*H;
   const a=(night?.21:.29)*Math.sin(p*Math.PI);
   g.strokeStyle=`rgba(247,223,165,${a})`;g.lineWidth=.85+(i%3)*.45;
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+12,y-2,x+18+(i%3)*4,y);g.stroke();
  }
  g.restore();
 }else if(room==='hallway'){
  g.save();g.beginPath();g.rect(.048*W,.56*H,.905*W,.252*H);g.clip();
  for(const [i,u] of [.128,.319,.496,.678,.868].entries()){
   const a=(night?.19:.10)*(.58+.42*Math.sin(t*(.9+i*.07)+i*1.75));
   g.save();g.translate(u*W,.636*H);g.scale(.04*W,.125*H);
   const glow=g.createRadialGradient(0,0,0,0,0,1);glow.addColorStop(0,`rgba(255,217,151,${a})`);glow.addColorStop(1,'rgba(255,217,151,0)');
   g.fillStyle=glow;g.fillRect(-1,-1,2,2);g.restore();
  }
  g.restore();
 }
}
