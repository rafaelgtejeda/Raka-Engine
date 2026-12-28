/** Backend-independent render command contract. */
export interface RenderItem { id: number; x: number; y: number; layer: number; asset: string }
export interface Renderer { render(items: readonly RenderItem[]): void; dispose(): void }
 /** Ground-plane depth order for single-tile sprites; multi-tile occlusion needs a separate solver. */
export function depthSort(items: readonly RenderItem[]): RenderItem[] {
  return [...items].sort((a,b)=>a.layer-b.layer || (a.x+a.y)-(b.x+b.y) || a.id-b.id);
}

export * from "./mesh3d";
export * from "./pbr3d";
export * from "./road-mesh3d";
export * from "./webgl2-3d";
