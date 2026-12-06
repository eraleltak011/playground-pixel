import Phaser from 'phaser';
import {Navigation,advance} from './navigation.ts';
import {adaptBathMap,toWorld,type BathData,type Viewpoint} from './map.ts';
import type {Actor,Point,LobbyMap} from './types.ts';

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const keyDirs:Record<string,[number,number]>={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
const pads:Record<string,[number,number]>={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const clamp=(number:number, min:number, max:number)=>Math.min(max,Math.max(min,number));
function failure(message:string){
  $('loading').hidden=true;$('error').hidden=false;$('error').textContent=message;$('position').textContent='起動エラー';
}

class BathScene extends Phaser.Scene {
  private nav:Navigation;
  private map:LobbyMap;
  private actor:Actor;
  private path:Point[]=[];
  private keyInput=new Set<string>();
  private pointerInput=new Map<number,string>();
  private focus:Viewpoint|null=null;
  private overview=false;
  private night=false;
  private debugMode=false;
  private face:'down'|'up'|'left'|'right'='up';
  private player!:Phaser.GameObjects.Sprite;
  private poolFx!:Phaser.GameObjects.Graphics;
  private midnight!:Phaser.GameObjects.Image;
  private shadow!:Phaser.GameObjects.Ellipse;
  private target!:Phaser.GameObjects.Ellipse;
  private debug!:Phaser.GameObjects.Graphics;
  private glow!:Phaser.GameObjects.Image;
  private mapLabels:Phaser.GameObjects.Text[]=[];
  private reduced=matchMedia('(prefers-reduced-motion: reduce)');
  private cleanups:(()=>void)[]=[];
  constructor(private source:BathData){
    super('Shiranami Bath');
    this.map=adaptBathMap(source);this.nav=new Navigation(this.map);
    this.actor={...this.map.spawn,facing:1,walkTime:0};
  }
  preload(){
    for(const key of ['evening','midnight','glow'])this.load.image(key,'./render/'+key+'.png');
    this.load.spritesheet('visitor','./character/visitor.png',{frameWidth:48,frameHeight:64});
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR,()=>failure('マップ素材を読み込めませんでした。'));
  }
  create(){
    const webgl=this.game.renderer.type===Phaser.WEBGL;
    for(const key of ['evening','midnight','glow','visitor']){
      if(!this.textures.exists(key)){failure('マップ素材を読み込めませんでした。');return;}
      if(key!=='glow')this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    const {width,height}=this.map;
    this.cameras.main.setBounds(0,0,width,height).setRoundPixels(true);
    this.add.image(0,0,'evening').setOrigin(0).setDepth(-20);
    this.midnight=this.add.image(0,0,'midnight').setOrigin(0).setDepth(-19).setAlpha(0);
    this.poolFx=this.add.graphics().setDepth(-12);
    this.glow=this.add.image(307,172,'glow').setDisplaySize(220,165).setTint(0x83cbd5)
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(-11).setAlpha(.09);
    this.shadow=this.add.ellipse(0,0,14,4,0x183638,.52).setDepth(-1);
    this.target=this.add.ellipse(0,0,12,6).setStrokeStyle(1,0xf4dea8,.9).setDepth(0).setVisible(false);
    this.player=this.add.sprite(this.actor.x,this.actor.y,'visitor',2).setOrigin(.5,1).setScale(31/64).setDepth(1);
    for(const [label,x,y] of [['主浴槽',19,10.2],['ジェット湯',14.1,20.1],['ぬる湯・浅座',26,19.4],['洗い場',5.5,16],['洗い場',32.5,16],['浴室入口',19,27.6]] as const){
      const t=this.map.tileSize;
      this.mapLabels.push(this.add.text(x*t,y*t,label,{fontFamily:'system-ui, sans-serif',fontSize:'11px',fontStyle:'bold',color:'#f2ebd5',backgroundColor:'#20393b',padding:{x:6,y:3}})
      .setOrigin(.5,.5).setDepth(3).setVisible(false));
    }
    this.debug=this.add.graphics().setDepth(10);
    this.input.on(Phaser.Input.Events.POINTER_UP,(pointer:Phaser.Input.Pointer)=>{
      if(Phaser.Math.Distance.Between(pointer.downX,pointer.downY,pointer.x,pointer.y)>20)return;
      const point=this.cameras.main.getWorldPoint(pointer.x,pointer.y);
      const b=this.map.walkable;
      if(point.x<b.left||point.x>b.right||point.y<b.top||point.y>b.bottom)return;
      const path=this.nav.findPath(this.actor,point);
      if(path.length){const end=path.at(-1)!;this.setFocus(null);this.path=path;this.target.setPosition(end.x,end.y).setVisible(true);}
    });
    this.bind();
    this.game.canvas.setAttribute('aria-label','白波の大浴場。床をタップすると歩きます。');
    $('loading').hidden=true;
    $('engine').dataset.renderer=webgl?'webgl':'canvas';
    $('engine').textContent=webgl?'Phaser 4.2.1 / WebGL · 608×464':'Phaser 4.2.1 / Canvas互換表示（このブラウザはWebGL未対応）';
    this.events.once(Phaser.Scenes.Events.SHUTDOWN,()=>this.cleanups.forEach(fn=>fn()));
  }
  private on(el:EventTarget,name:string,fn:EventListener){
    el.addEventListener(name,fn);this.cleanups.push(()=>el.removeEventListener(name,fn));
  }
  private clearMotion(){this.keyInput.clear();this.pointerInput.clear();this.path=[];this.target.setVisible(false);}
  private setFocus(view:Viewpoint|null){
    this.focus=view;
    document.querySelectorAll<HTMLElement>('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view?.id)));
  }
  private setOverview(value:boolean){
    this.overview=value;
    $('overview').setAttribute('aria-pressed',String(value));$('overview').textContent=value?'歩行表示':'全体図';
    this.mapLabels.forEach(label=>label.setVisible(value));
  }
  private bind(){
    this.on($('overview'),'click',()=>{this.setFocus(null);this.setOverview(!this.overview);});
    this.on($('light'),'click',()=>{
      this.night=!this.night;$('light').setAttribute('aria-pressed',String(this.night));$('light').textContent=this.night?'夕暮れ':'深夜';
    });
    this.on($('reset'),'click',()=>{Object.assign(this.actor,this.map.spawn,{walkTime:0});this.face='up';this.clearMotion();this.setFocus(null);this.setOverview(false);});
    this.on($('photo'),'click',()=>this.capture());
    this.on($('collision'),'click',()=>{this.debugMode=!this.debugMode;$('collision').setAttribute('aria-pressed',String(this.debugMode));});
    document.querySelectorAll<HTMLElement>('[data-view]').forEach(b=>this.on(b,'click',()=>{
      const view=this.source.viewpoints.find(x=>x.id===b.dataset.view);
      if(!view)return;
      const point=toWorld(view,this.map.tileSize);
      if(this.nav.isWalkable(point.x,point.y)){this.clearMotion();Object.assign(this.actor,point);this.face='up';this.setOverview(false);this.setFocus(view);}
    }));
    this.on(window,'keydown',event=>{
      const e=event as KeyboardEvent,k=e.key.toLowerCase();if(!keyDirs[k]||e.altKey||e.ctrlKey||e.metaKey)return;
      e.preventDefault();this.keyInput.add(k);
    });
    this.on(window,'keyup',event=>{this.keyInput.delete((event as KeyboardEvent).key.toLowerCase());});
    this.on(window,'blur',()=>this.clearMotion());
    document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(button=>{
      const d=button.dataset.dir;
      if(!d||!pads[d])return;
      this.on(button,'pointerdown',event=>{const e=event as PointerEvent;e.preventDefault();button.setPointerCapture(e.pointerId);this.pointerInput.set(e.pointerId,d);});
      for(const type of ['pointerup','pointercancel','lostpointercapture'])this.on(button,type,event=>this.pointerInput.delete((event as PointerEvent).pointerId));
      this.on(button,'click',event=>{if((event as MouseEvent).detail===0){
        this.path=[];this.target.setVisible(false);
        const [dx,dy]=pads[d];const next={x:this.actor.x+dx*5,y:this.actor.y+dy*5};
        if(this.nav.lineClear(this.actor,next)){Object.assign(this.actor,next);this.face=d as typeof this.face;}
      }});
    });
  }
  private capture(){
    this.game.renderer.snapshot(result=>{
      if(!(result instanceof HTMLImageElement)){$('photo-status').textContent='PNGを作れませんでした。';return;}
      const visible=$<HTMLAnchorElement>('photo-link');
      visible.href=result.src;visible.download='shiranami-phaser-'+(this.night?'midnight':'evening')+'.png';visible.hidden=false;
      visible.click();$('photo-status').textContent='PNGを用意しました。';
    },'image/png');
  }
  private updateMovement(dt:number){
    const before={x:this.actor.x,y:this.actor.y};
    const input=[...this.keyInput].map(k=>keyDirs[k]).concat([...this.pointerInput.values()].map(d=>pads[d]));
    if(input.length){
      this.path=[];this.target.setVisible(false);
      const rawX=input.reduce((sum,[x])=>sum+x,0),rawY=input.reduce((sum,[,y])=>sum+y,0);
      const norm=Math.hypot(rawX,rawY)||1,step=this.map.player.speed*dt/norm;
      const x=this.actor.x+rawX*step,y=this.actor.y+rawY*step;
      if(this.nav.lineClear(this.actor,{x,y:this.actor.y}))this.actor.x=x;
      if(this.nav.lineClear(this.actor,{x:this.actor.x,y}))this.actor.y=y;
    }else if(this.path.length)advance(this.actor,this.path,dt,this.nav,this.map.player.speed);
    if(!this.path.length)this.target.setVisible(false);
    const dx=this.actor.x-before.x,dy=this.actor.y-before.y;
    const moved=Math.hypot(dx,dy)>.01;
    if(moved)this.face=Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down';
    if(this.focus&&Phaser.Math.Distance.Between(this.actor.x,this.actor.y,this.focus.x*this.map.tileSize,this.focus.y*this.map.tileSize)>54)this.setFocus(null);
    return moved;
  }
  update(time:number,delta:number){
    if(!this.player)return;
    const dt=Math.min(delta/1000,.04),walk=this.updateMovement(dt);
    const t=this.reduced.matches?2:time*.001;
    const {x,y}=this.actor,tile=this.map.tileSize;
    const phase=walk&&!this.reduced.matches?Math.floor(time/122)%4:0;
    const row=phase===1?1:phase===3?2:0,col=this.face==='down'?0:this.face==='up'?2:1;
    this.player.setFrame(row*3+col).setFlipX(this.face==='left').setPosition(Math.round(x),Math.round(y)+3-(row?1:0));
    this.shadow.setPosition(Math.round(x),Math.round(y)+3);
    const goal=this.night?1:0;
    this.midnight.setAlpha(this.reduced.matches?goal:this.midnight.alpha+clamp(goal-this.midnight.alpha,-dt*3,dt*3));
    this.glow.setAlpha(.08+Math.sin(t*.9)*.02+(this.night?.04:0));
    this.drawWater(t);
    const zoom=this.overview?1:this.focus?.zoom??(this.game.canvas.clientWidth<560?1.65:1.27);
    const cx=this.overview?this.map.width/2:this.focus?this.focus.cameraX*tile:x;
    const cy=this.overview?this.map.height/2:this.focus?this.focus.cameraY*tile:y;
    this.cameras.main.setZoom(zoom).centerOn(cx,cy);
    const current=this.source.zones.slice(1).find(z=>x/tile>=z.x&&y/tile>=z.y&&x/tile<z.x+z.w&&y/tile<z.y+z.h);
    $('position').textContent=this.focus?.label??current?.label??'大浴場';
    const host=$('game-host');host.dataset.x=x.toFixed(1);host.dataset.y=y.toFixed(1);
    this.drawDebug();
  }
  private drawWater(t:number){
    const g=this.poolFx,tile=this.map.tileSize;g.clear();
    for(const o of this.source.obstacles.filter(a=>a.kind.startsWith('pool-'))){
      const w=o.w*tile,h=o.h*tile,x=o.x*tile,y=o.y*tile;
      for(let i=0;i<Math.floor(w/7);i++){
        const xx=x+12+(i*37%(w-31))+Math.sin(t*.9+i)*3,yy=y+13+i*17%(h-26);
        const a=(.15+.24*((Math.sin(t*1.8+i)+1)/2))*(this.night?.82:1);
        g.fillStyle(this.night?0xb4dcf0:0xdaece3,a).fillRect(Math.round(xx),Math.round(yy),4+i%8,1);
      }
      for(let i=0;i<5;i++){
        const p=(t*.24+i*.2)%1,xx=Math.round(x+w*(i+1)/6+Math.sin(p*4+i)*5),yy=Math.round(y+13-p*17);
        const alpha=Math.sin(p*Math.PI)*(this.night?.105:.14);
        g.fillStyle(this.night?0xd0dcf0:0xe4efdc,alpha).fillRect(xx,yy,12,3).fillRect(xx+3,yy-3,13,2);
      }
      if(o.id==='jet')for(let i=0;i<11;i++){
        const r=(t*.6+i*.12)%1;
        g.fillStyle(0xe0f4eb,(1-r)*.43).fillCircle(x+22+(i*15)%(w-42),y+25+Math.sin(r*2+i)*9-r*6,1+r*1.3);
      }
    }
  }
  private drawDebug(){
    const g=this.debug;g.clear();if(!this.debugMode)return;
    g.lineStyle(1,0xffa6b6,.84).fillStyle(0xf56585,.13);
    for(const b of this.nav.obstacles){g.fillRect(b.x,b.y,b.w,b.h);g.strokeRect(b.x,b.y,b.w,b.h);}
    g.lineStyle(1,0x6fedd1,1).beginPath().moveTo(this.actor.x,this.actor.y);
    this.path.forEach(p=>g.lineTo(p.x,p.y));g.strokePath().strokeCircle(this.actor.x,this.actor.y,this.nav.radius);
  }
}

async function start(){
  const resource=await fetch('./map.json');
  if(!resource.ok)throw new Error('Map unavailable');
  const data=await resource.json() as BathData;
  const probe=document.createElement('canvas');
  const gl=probe.getContext('webgl2')??probe.getContext('webgl');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  const {width,height,tileSize}=data.grid;
  const game=new Phaser.Game({
    type:gl?Phaser.WEBGL:Phaser.CANVAS,parent:'game-host',width:width*tileSize,height:height*tileSize,backgroundColor:'#162e31',
    pixelArt:true,roundPixels:true,render:{antialias:false,antialiasGL:false,autoMobileTextures:true},
    audio:{noAudio:true},input:{activePointers:1},fps:{target:60,limit:60},
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,expandParent:false},
    scene:[new BathScene(data)],
  });
  const observer=new ResizeObserver(()=>{if(game.isBooted)game.scale.refresh();});
  observer.observe($('game-host'));
  game.events.once(Phaser.Core.Events.DESTROY,()=>observer.disconnect());
  window.addEventListener('pagehide',e=>{if(!e.persisted)game.destroy(true);},{once:true});
}
void start().catch(error=>{console.error(error);failure('WebGL版を起動できませんでした。再読み込みしてください。');});
