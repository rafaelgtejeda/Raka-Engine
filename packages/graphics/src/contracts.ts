import type {Bone2D,SpriteAttachment2D} from "@raka/animation";
import type {SpriteAnimationLayers} from "./animation-layers";
import type {SpriteCrossfade} from "./animation-blend";
import type {SpriteAnimator} from "./sprite-animation";
import {type Normal} from "./normals";
import {type Material} from "./material";
import {type Light} from "@raka/lighting";
import type {Segment} from "@raka/shadows";
export interface TileWaterStyle {color:number;alpha:number;glint:number;foam:number;wave:number;lift:number}
/** Bounded artwork in normalized tile coordinates (u/v in 0..1); projected on the ground before water. */
export interface SurfaceDecal { readonly points:readonly {readonly u:number;readonly v:number}[]; readonly color:number; readonly alpha:number }
export interface Tile {surfaceDetails?:readonly SurfaceDecal[];water?:TileWaterStyle;skeletal?:{bones:readonly Bone2D[];attachments:readonly SpriteAttachment2D[]};x:number;y:number;z:number;color:number;height?:number;material?:Material;normal?:Normal;textureId?:string;animation?:SpriteAnimator;crossfade?:SpriteCrossfade;animationLayers?:SpriteAnimationLayers;billboard?:{width:number;height:number}}
export interface VisualParticle {x:number;y:number;z:number;radius:number;color:number;alpha:number}
export interface ColorGrade {saturation:number;brightness:number}
export interface SkyLightning {points:readonly {x:number;y:number}[];alpha:number}
export interface Environment {lightning?:SkyLightning;ambient:number;fog:number;fogColor:number;lights:readonly Light[];walls?:readonly Segment[];particles?:readonly VisualParticle[];grade?:ColorGrade;grain?:number;blur?:number;vignette?:number;bloom?:number;shadowSoftness?:number}
export function project(x:number,y:number,z:number,w=64,h=32){return {x:(x-y)*w/2,y:(x+y)*h/2-z};}

/** Optional explicit viewport transform in CSS pixels for tile rendering. */
export interface TileView { x:number; y:number; scale:number }
