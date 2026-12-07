// Use only the three unobstructed scenic panes, never window posts or seats.
export function prepareBusPanes(plate,m,W,H){
 return (m.panes??[]).map(([a,b,c,d])=>{
  const [x,y,ex,ey]=[Math.round(a*W),Math.round(b*H),Math.round(c*W),Math.round(d*H)];
  const w=ex-x,h=ey-y,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d');g.drawImage(plate,x,y,w,h,0,0,w,h);
  g.globalCompositeOperation='destination-in';
  const hx=g.createLinearGradient(0,0,w,0);
  hx.addColorStop(0,'transparent');hx.addColorStop(.14,'#fff');hx.addColorStop(.86,'#fff');hx.addColorStop(1,'transparent');
  g.fillStyle=hx;g.fillRect(0,0,w,h);
  const hy=g.createLinearGradient(0,0,0,h);
  hy.addColorStop(0,'transparent');hy.addColorStop(.16,'#fff');hy.addColorStop(.84,'#fff');hy.addColorStop(1,'transparent');
  g.fillStyle=hy;g.fillRect(0,0,w,h);
  return {canvas,x,y,w,h};
 });
}
export function paintBusPanes(g,panes,time){
 for(const [i,{canvas,x,y,w,h}] of panes.entries()){
  const slide=5.8*Math.sin(time*1.7+i*.15);
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  g.drawImage(canvas,x+slide,y);g.restore();
 }
}
