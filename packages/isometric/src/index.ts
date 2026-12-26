export interface Point { x: number; y: number }
 /** Diamond projection on the ground plane; dimensions are in pixels. */
export class IsometricProjection {
  constructor(readonly tileWidth: number, readonly tileHeight: number) {
    if (![tileWidth, tileHeight].every(v => Number.isFinite(v) && v > 0)) throw new RangeError("Invalid tile dimensions");
  }
  toScreen(p: Point): Point {
    return { x: (p.x - p.y) * this.tileWidth / 2, y: (p.x + p.y) * this.tileHeight / 2 };
  }
  toWorld(p: Point): Point {
    return { x: p.x / this.tileWidth + p.y / this.tileHeight, y: p.y / this.tileHeight - p.x / this.tileWidth };
  }
}
