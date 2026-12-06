import type { Actor, Footprint, StreetMap, Point } from './types.ts';

// All coordinates are world pixels. Furniture rectangles describe their footprint,
// independently of the taller sprite, so the player can walk behind furniture.
export class Navigation {
  readonly map: StreetMap;
  readonly radius: number;
  readonly step: number;
  readonly cols: number;
  readonly rows: number;
  readonly obstacles: Footprint[];
  readonly blocked: Uint8Array;

  constructor(map: StreetMap, radius = map.player.collisionRadius) {
    this.map=map; this.radius=radius; this.step=map.gridSize;
    this.cols=Math.ceil(map.width/this.step); this.rows=Math.ceil(map.height/this.step);
    this.obstacles=map.objects.filter(o=>o.collision).map(o=>o.collision!);
    this.blocked=new Uint8Array(this.cols*this.rows);
    for(let y=0;y<this.rows;y++)for(let x=0;x<this.cols;x++)
      this.blocked[y*this.cols+x]=Number(!this.isWalkable((x+.5)*this.step,(y+.5)*this.step));
  }
  isWalkable(x: number,y: number) {
    const b=this.map.walkable,r=this.radius;
    if(x<b.left+r||x>b.right-r||y<b.top+r||y>b.bottom-r)return false;
    return !this.obstacles.some(o=>{
      const nx=Math.max(o.x,Math.min(x,o.x+o.w)),ny=Math.max(o.y,Math.min(y,o.y+o.h));
      return (x-nx)**2+(y-ny)**2<r*r;
    });
  }
  center(id: number){return {x:(id%this.cols+.5)*this.step,y:(Math.floor(id/this.cols)+.5)*this.step};}
  cell(x: number,y: number){return Math.max(0,Math.min(this.rows-1,Math.floor(y/this.step)))*this.cols+Math.max(0,Math.min(this.cols-1,Math.floor(x/this.step)));}
  nearest(x: number,y: number) {
    const start=this.cell(x,y);if(!this.blocked[start])return start;
    let best=-1,dist=Infinity;
    for(let i=0;i<this.blocked.length;i++)if(!this.blocked[i]){const p=this.center(i),d=(x-p.x)**2+(y-p.y)**2;if(d<dist){dist=d;best=i;}}
    return best;
  }
  lineClear(a: Point,b: Point) {
    const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/2);
    for(let i=0;i<=n;i++){const t=n?i/n:0;if(!this.isWalkable(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;}
    return true;
  }
  findPath(from: Point,to: Point): Point[] {
    const start=this.nearest(from.x,from.y),goal=this.nearest(to.x,to.y);
    if(start<0||goal<0)return [];
    const end=this.isWalkable(to.x,to.y)?to:this.center(goal);
    if(this.lineClear(from,end))return [{...end}];
    const count=this.blocked.length,g=new Float64Array(count).fill(Infinity),parent=new Int32Array(count).fill(-1),closed=new Uint8Array(count);
    const target=this.center(goal),heuristic=(id: number)=>{const p=this.center(id);return Math.hypot(p.x-target.x,p.y-target.y);};
    const open=[start];g[start]=0;
    while(open.length){
      let bi=0;for(let i=1;i<open.length;i++)if(g[open[i]]+heuristic(open[i])<g[open[bi]]+heuristic(open[bi]))bi=i;
      const current=open.splice(bi,1)[0];if(current===goal){
        const nodes: Point[]=[];let id=goal;while(id!==start){nodes.push(this.center(id));id=parent[id];if(id<0)return [];}
        nodes.reverse();nodes.push({...end});
        // Visibility smoothing preserves obstacle clearance and removes grid zigzags.
        const smooth: Point[]=[];let at=from,k=0;
        while(k<nodes.length){let far=k;while(far+1<nodes.length&&this.lineClear(at,nodes[far+1]))far++;if(!this.lineClear(at,nodes[far]))return [];smooth.push(nodes[far]);at=nodes[far];k=far+1;}
        return smooth;
      }
      closed[current]=1;const cx=current%this.cols,cy=Math.floor(current/this.cols);
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dy)continue;const x=cx+dx,y=cy+dy;if(x<0||y<0||x>=this.cols||y>=this.rows)continue;
        const next=y*this.cols+x;if(this.blocked[next]||closed[next])continue;
        if(dx&&dy&&(this.blocked[cy*this.cols+x]||this.blocked[y*this.cols+cx]))continue;
        if(!this.lineClear(this.center(current),this.center(next)))continue;
        const tentative=g[current]+Math.hypot(dx,dy)*this.step;
        if(tentative<g[next]){g[next]=tentative;parent[next]=current;if(!open.includes(next))open.push(next);}
      }
    }
    return [];
  }
}
export function advance(actor: Actor,path: Point[],dt: number,nav: Navigation,speed=77){
  let budget=Math.min(dt,.05)*speed;
  while(path.length&&budget>0){const p=path[0],dx=p.x-actor.x,dy=p.y-actor.y,d=Math.hypot(dx,dy),step=Math.min(budget,d);
    if(d<.1){path.shift();continue;}
    const x=actor.x+dx/d*step,y=actor.y+dy/d*step;
    if(!nav.lineClear(actor,{x,y})){path.length=0;return;}
    actor.x=x;actor.y=y;if(Math.abs(dx)>.5)actor.facing=dx<0?-1:1;
    actor.walkTime=(actor.walkTime||0)+step/speed;budget-=step;
    if(step>=d)path.shift();
  }
}
