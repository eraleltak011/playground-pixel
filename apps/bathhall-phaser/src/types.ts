export interface Point { x: number; y: number }
export interface Actor extends Point { facing: number; walkTime: number }
export interface Footprint extends Point { w: number; h: number }
export interface Light extends Point { r: number; strength: number }
export interface LobbyObject extends Point {
  id: string;
  sprite: string;
  scale?: number;
  static?: boolean;
  ceiling?: boolean;
  collision?: Footprint;
  light?: Light;
}
export interface LobbyMap {
  id: string;
  name: string;
  width: number;
  height: number;
  walkable: { left: number; top: number; right: number; bottom: number };
  spawn: Point;
  gridSize: number;
  tileSize: number;
  player: { frameWidth: number; frameHeight: number; collisionRadius: number; speed: number };
  floor: { width: number; height: number; tiles: number[][] };
  objects: LobbyObject[];
  lights: Light[];
}
