import type {Tile,Environment} from "./contracts";
import type {GraphicsQuality} from "./quality";
import {diffuse} from "./normals";
import {materialColor} from "./material";
import {shadeRGB} from "./color";
import {coloredIllumination,type Light} from "@raka/lighting";
import {visibility} from "@raka/shadows/soft";
export function orderTiles(tiles:readonly Tile[]):Tile[]{return [...tiles].sort((a,b)=>(a.renderLayer??0)-(b.renderLayer??0)||a.x+a.y-b.x-b.y||a.z-b.z);}
export function prepareColor(tile:Tile,lights:readonly Light[],quality:GraphicsQuality,environment?:Environment){const surfaceLights=tile.normal?lights.map(l=>({...l,intensity:l.intensity*diffuse(tile.normal!,{x:l.x-tile.x,y:l.y-tile.y,z:1})})):lights;const color=environment?(tile.material?materialColor.bind(null,tile.material):shadeRGB.bind(null,tile.color))(coloredIllumination(tile.x,tile.y,environment.ambient,quality.shadows&&environment.walls?surfaceLights.map(l=>({...l,intensity:l.intensity*visibility(l,tile,environment.walls!,environment.shadowSoftness??0,quality.postEffects?9:1)})):surfaceLights),environment.fog,environment.fogColor):tile.material?.albedo??tile.color;return color;}
