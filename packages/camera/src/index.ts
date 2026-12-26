export interface Point { x: number; y: number }
export class Camera {
  private scale = 1;
  constructor(public x = 0, public y = 0) {}
  get zoom(): number { return this.scale; }
  set zoom(value: number) { if (!Number.isFinite(value) || value <= 0) throw new RangeError("Invalid zoom"); this.scale = value; }
  toScreen(p: Point): Point { return {x: (p.x-this.x)*this.scale, y: (p.y-this.y)*this.scale}; }
  toWorld(p: Point): Point { return {x: p.x/this.scale+this.x, y: p.y/this.scale+this.y}; }
}
