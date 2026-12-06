export interface Point { x: number; y: number }
export interface Actor extends Point { facing: number; walkTime: number }
export interface Footprint extends Point { w: number; h: number }
export interface Light extends Point { r: number; strength: number }
export interface StreetObject extends Point {
  id: string;
  sprite?: string;
  scale?: number;
  static?: boolean;
  ceiling?: boolean;
  collision?: Footprint;
  light?: Light;
  // Tap-to-inspect area (shop fronts etc.). No sprite is drawn for zones.
  zone?: Footprint;
  inspect?: string;
}
export interface StreetMap {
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
  objects: StreetObject[];
  lights: Light[];
}
