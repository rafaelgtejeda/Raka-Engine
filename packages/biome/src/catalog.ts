/** Game-oriented ecological archetypes. The six Brazil labels follow IBGE;
 * the global profiles follow the 14 major terrestrial habitat types.
 * Flora names are representative art roles, not a surveyed species inventory. */
export const SEASONS=["spring","summer","autumn","winter"] as const;
export type Season=typeof SEASONS[number];
export type PlantForm="canopy"|"twisted"|"palm"|"conifer"|"shrub"|"cactus"|"grass"|"fern"|"flower"|"rosette"|"lily"|"reed"|"mangrove"|"moss";
export interface FloraProfile {
 id:string;label:string;form:PlantForm;layer:"canopy"|"ground";color:number;flower:number;
 size:number;fuel:number;dry:number;flood:number;cold:number;deciduous:boolean;flowerSeason:readonly Season[];aquatic:boolean;
}
const plant=(id:string,label:string,form:PlantForm,layer:FloraProfile["layer"],color:number,size:number,fuel:number,dry:number,flood:number,cold:number,extra:Partial<Pick<FloraProfile,"flower"|"deciduous"|"flowerSeason"|"aquatic">>={}):FloraProfile=>({id,label,form,layer,color,size,fuel,dry,flood,cold,flower:0,deciduous:false,flowerSeason:[],aquatic:false,...extra});
export const FLORA:readonly FloraProfile[]=Object.freeze([
 plant("samauma","Samaúma","canopy","canopy",0x33764c,1.35,.88,.22,.35,.10),
 plant("castanheira","Castanheira","canopy","canopy",0x49834b,1.2,.92,.25,.20,.12),
 plant("acai","Açaí","palm","canopy",0x3f8646,.94,.60,.30,.75,.12),
 plant("jequitiba","Jequitibá","canopy","canopy",0x2d7954,1.28,.85,.25,.20,.30),
 plant("araucaria","Araucária","conifer","canopy",0x367454,1.26,.75,.35,.15,.76),
 plant("ipe","Ipê-amarelo","twisted","canopy",0x5c8844,.89,.67,.65,.15,.38,{flower:0xffd650,flowerSeason:["spring"],deciduous:true}),
 plant("pequi","Pequizeiro","twisted","canopy",0x668544,.86,.68,.86,.12,.22,{flower:0xf5d98c,flowerSeason:["summer"],deciduous:true}),
 plant("buriti","Buriti","palm","canopy",0x55874a,1.12,.66,.36,.88,.10),
 plant("mandacaru","Mandacaru","cactus","canopy",0x448861,.80,.18,1,.06,.18,{flower:0xffe4de,flowerSeason:["summer"]}),
 plant("juazeiro","Juazeiro","twisted","canopy",0x64843b,.77,.65,.94,.12,.18),
 plant("butia","Butiá","palm","canopy",0x8e9756,.74,.57,.60,.20,.65),
 plant("espinilho","Espinilho estilizado","twisted","canopy",0x81944e,.76,.58,.65,.21,.60),
 plant("caranda","Carandá","palm","canopy",0x759c61,1.0,.61,.54,.85,.14),
 plant("tropical","Árvore tropical","canopy","canopy",0x3a8957,1.12,.85,.21,.32,.12),
 plant("drytree","Árvore de floresta seca","twisted","canopy",0x8e9251,.9,.72,.85,.16,.25,{deciduous:true}),
 plant("savanna","Árvore de savana","twisted","canopy",0x77904b,.93,.66,.87,.18,.22),
 plant("oak","Carvalho estilizado","canopy","canopy",0x57824b,1.08,.79,.42,.18,.83,{deciduous:true}),
 plant("pine","Pinheiro","conifer","canopy",0x3a6856,1.16,.77,.48,.10,.95),
 plant("spruce","Abeto / conífera boreal","conifer","canopy",0x375b50,1.11,.72,.34,.11,1),
 plant("olive","Oliveira estilizada","twisted","canopy",0x85965d,.79,.58,.91,.08,.45),
 plant("mangrove","Mangue","mangrove","canopy",0x4c8c6d,.89,.56,.31,1,.12),
 plant("fern","Samambaia","fern","ground",0x529b49,.54,.38,.20,.42,.36),
 plant("bromelia","Bromélia","rosette","ground",0x4eaa71,.55,.25,.58,.22,.34,{flower:0xe85a4c,flowerSeason:["spring","summer"]}),
 plant("orchid","Orquídea","flower","ground",0x67a44f,.47,.20,.22,.25,.20,{flower:0xed83d3,flowerSeason:["spring","summer"]}),
 plant("grass","Capim","grass","ground",0x8eaa52,.48,.48,.66,.34,.70),
 plant("drygrass","Capim seco","grass","ground",0xbcaa66,.50,.72,.96,.09,.51),
 plant("goldgrass","Capim-dourado estilizado","grass","ground",0xbea85e,.49,.65,.83,.45,.17),
 plant("wildflower","Flores campestres","flower","ground",0x75a750,.44,.24,.52,.22,.70,{flower:0xffce6b,flowerSeason:["spring","summer"]}),
 plant("purpleflower","Flores silvestres roxas","flower","ground",0x709a60,.43,.22,.41,.30,.68,{flower:0xb49cf1,flowerSeason:["spring","summer"]}),
 plant("shrub","Arbusto","shrub","ground",0x689150,.62,.53,.66,.18,.76),
 plant("thorn","Arbusto espinhoso","shrub","ground",0x958c54,.62,.59,.96,.08,.28),
 plant("cactus","Cacto baixo","cactus","ground",0x538c66,.49,.14,1,.04,.21,{flower:0xf38d79,flowerSeason:["spring","summer"]}),
 plant("lily","Vitória-régia estilizada","lily","ground",0x529550,.62,.14,.05,1,.08,{aquatic:true,flower:0xffc3e3,flowerSeason:["spring","summer"]}),
 plant("aguape","Aguapé","lily","ground",0x689e52,.52,.18,.10,1,.12,{aquatic:true,flower:0xa99ae9,flowerSeason:["spring","summer"]}),
 plant("reed","Juncos e taboas","reed","ground",0x9baa5a,.64,.54,.36,1,.76),
 plant("moss","Musgos e líquens","moss","ground",0x81966a,.40,.19,.43,.55,1),
 plant("alpine","Flores alpinas","flower","ground",0x71925a,.35,.18,.41,.25,1,{flower:0xf1e3f7,flowerSeason:["summer"]}),
]);
export const FLORA_BY_ID:ReadonlyMap<string,FloraProfile>=new Map(FLORA.map(p=>[p.id,p]));
export interface BiomeProfile{
 id:string;label:string;group:"brasil"|"mundo";ground:number;dryGround:number;rain:number;temperatureC:number;seasonality:number;moisture:number;
 water:number;canopyDensity:number;groundDensity:number;infiltration:number;roughness:number;canopy:readonly string[];understory:readonly string[];
}
const biome=(id:string,label:string,group:BiomeProfile["group"],ground:number,dryGround:number,rain:number,temperatureC:number,seasonality:number,moisture:number,water:number,canopyDensity:number,groundDensity:number,infiltration:number,roughness:number,canopy:string[],understory:string[]):BiomeProfile=>({id,label,group,ground,dryGround,rain,temperatureC,seasonality,moisture,water,canopyDensity,groundDensity,infiltration,roughness,canopy,understory});
export const BIOMES:readonly BiomeProfile[]=Object.freeze([
 biome("amazonia","Amazônia","brasil",0x426b40,0x82764b,.80,27,.20,.82,.60,.87,.91,48,.055,["samauma","castanheira","acai"],["fern","bromelia","orchid","lily","reed"]),
 biome("cerrado","Cerrado","brasil",0x92944b,0xb59a5b,.46,24,.72,.44,.18,.39,.82,30,.047,["ipe","pequi","buriti"],["grass","goldgrass","drygrass","wildflower","shrub"]),
 biome("caatinga","Caatinga","brasil",0xa99065,0xc3a276,.20,29,.85,.19,.07,.27,.50,18,.042,["mandacaru","juazeiro"],["thorn","cactus","drygrass","bromelia"]),
 biome("mata-atlantica","Mata Atlântica","brasil",0x4c7647,0x8f8454,.70,23,.34,.75,.35,.79,.89,44,.055,["jequitiba","tropical","araucaria"],["fern","bromelia","orchid","purpleflower"]),
 biome("pampa","Pampa","brasil",0x86a05d,0xb1a16d,.49,18,.55,.55,.17,.14,.94,33,.038,["butia","espinilho"],["grass","wildflower","purpleflower","reed"]),
 biome("pantanal","Pantanal","brasil",0x839f5c,0x9c965d,.65,26,.80,.82,.85,.35,.90,16,.06,["caranda","buriti","ipe"],["reed","aguape","lily","grass","wildflower"]),
 biome("tropical-moist","Floresta tropical úmida","mundo",0x43764c,0x827649,.84,27,.19,.82,.5,.88,.90,45,.055,["tropical","acai"],["fern","orchid","bromelia","reed","lily"]),
 biome("tropical-dry","Floresta tropical seca","mundo",0x8b9653,0xb19b6b,.40,27,.85,.36,.10,.59,.57,27,.047,["drytree","savanna"],["drygrass","shrub","wildflower"]),
 biome("tropical-conifer","Floresta tropical de coníferas","mundo",0x66834f,0x9d925e,.53,21,.44,.51,.14,.69,.72,35,.05,["pine","drytree"],["fern","grass","purpleflower"]),
 biome("temperate-broadleaf","Floresta temperada mista","mundo",0x708e53,0xab8959,.55,13,.72,.55,.22,.76,.74,36,.052,["oak","pine"],["fern","moss","wildflower","purpleflower"]),
 biome("temperate-conifer","Floresta temperada de coníferas","mundo",0x57714c,0x8d855d,.60,9,.68,.56,.20,.82,.64,38,.052,["pine","spruce"],["fern","moss","shrub"]),
 biome("boreal","Taiga / floresta boreal","mundo",0x63806a,0x9e9e82,.36,1,.94,.48,.22,.71,.53,24,.05,["spruce","pine"],["moss","shrub","alpine"]),
 biome("tropical-savanna","Savana tropical","mundo",0xa2a453,0xc3a864,.36,28,.85,.36,.10,.23,.91,25,.04,["savanna","drytree"],["grass","drygrass","wildflower","thorn"]),
 biome("temperate-grassland","Pradaria / estepe temperada","mundo",0x8ca15c,0xb9a473,.38,14,.82,.40,.12,.09,.93,30,.038,["oak","drytree"],["grass","drygrass","purpleflower","wildflower"]),
 biome("flooded-grassland","Campos e savanas inundáveis","mundo",0x859e64,0x9d9860,.67,24,.65,.83,.84,.16,.91,14,.057,["caranda","drytree"],["reed","aguape","grass","lily"]),
 biome("montane","Campos e arbustais de montanha","mundo",0x84936d,0x9e957e,.45,7,.83,.43,.13,.07,.64,25,.048,["pine"],["alpine","moss","grass","shrub"]),
 biome("tundra","Tundra","mundo",0x9aa18a,0xb7ad98,.23,-5,.97,.37,.12,0,.58,9,.044,[],["moss","alpine","shrub"]),
 biome("mediterranean","Floresta e vegetação mediterrânea","mundo",0x929951,0xbc9e6d,.36,18,.74,.33,.08,.39,.68,24,.043,["olive","pine"],["shrub","drygrass","wildflower","purpleflower"]),
 biome("desert","Desertos e arbustais xerófilos","mundo",0xc8aa79,0xd3b98d,.03,31,.50,.08,.02,.04,.19,8,.035,["mandacaru","drytree"],["cactus","thorn","drygrass"]),
 biome("mangrove","Manguezais","mundo",0x627c65,0x9b9672,.72,26,.25,.87,.88,.75,.64,14,.07,["mangrove"],["reed","moss"]),
]);
export const BIOME_BY_ID:ReadonlyMap<string,BiomeProfile>=new Map(BIOMES.map(b=>[b.id,b]));
export const SEASON_LABELS:Record<Season,string>={spring:"Primavera",summer:"Verão",autumn:"Outono",winter:"Inverno"};
/** Normalized authored weather, not real climatology or a forecast. */
export function biomeWeather(profile:BiomeProfile,season:Season){
 const variation=profile.seasonality,shift=season==="summer"?1:season==="winter"?-1:0;
 const temperatureC=profile.temperatureC+shift*variation*12;
 const rain=Math.max(0,Math.min(1,profile.rain+(profile.group==="brasil"&&profile.rain<.7?shift:-shift*.3)*variation*.27));
 return {rain,sun:Math.max(.15,1-rain*.78),temperatureC,wind:.24+variation*.13};
}
