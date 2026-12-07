export const LAB_MODES=Object.freeze({
 'lab-oblique':{code:'A',label:'斜め・固定',camera:'fixed',top:false,hint:'入口と湯船の縁を見比べながら歩く。高さと奥行きを表現しやすい。'},
 'lab-top':{code:'B',label:'完全見下ろし・固定',camera:'fixed',top:true,hint:'全体を真上から。曲がり角やタップ先を見失わないか試す。'},
 'lab-side':{code:'D',label:'真横・左右スクロール',camera:'side',top:false,side:true,hint:'左右に歩くと顔とカメラが進行方向へ。画面をタップするとその横位置まで歩きます。'},
 'lab-follow':{code:'C',label:'完全見下ろし・追従',camera:'follow',top:true,hint:'Bと同じ絵・通路。カメラだけ約1.3倍で寄って、キャラをゆっくり追う。'},
 'lab-center':{code:'E',label:'主人公中心・サイズ固定',camera:'center',top:false,hint:'Aと同じ斜めの大浴場。主人公の大きさは手前も奥も同じで、歩くぶんだけ背景が動きます。'}
});
export const isSide=room=>Boolean(LAB_MODES[room]?.side);
export const isTop=room=>Boolean(LAB_MODES[room]?.top);
const isObliqueLab=room=>room==='lab-oblique'||room==='lab-center';
export const sceneFor=room=>isObliqueLab(room)?'bath':isTop(room)?'bath-top':isSide(room)?'bath-side':room;
export const positionKey=room=>isTop(room)?'bath-top-shared':isObliqueLab(room)?'bath-oblique-shared':room;
export function paintTopVisitor(g,img,pose,{x,y,face='down',night=false}){
 const s=90/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s;
 const f={down:0,left:Math.PI/2,up:Math.PI,right:-Math.PI/2}[face]??0;
 g.save();g.translate(x+(pose.sway||0),y-(pose.lift||0)*.42);
 g.fillStyle='rgba(67,44,42,.33)';g.beginPath();g.ellipse(0,1,24,17,0,0,Math.PI*2);g.fill();
 g.rotate(f+(pose.row===1?-.038:pose.row===2?.038:0));
 if(night)g.filter='brightness(.84) saturate(.88)';
 g.drawImage(img,-w/2,-h/2,w,h);g.restore();
}
