import {brazilianPlayCatalog,isBrazilianPlayId,type BrazilianPlayId} from "./catalog";
import type {PlayFrame,PlayRule,PlaySave,PlaySettings,RuleContext} from "./contracts";
import {hopscotch,elastic,jumpRope,fiveStones} from "./sequence-rules";
import {tag,hideAndSeek,dodgeball,marbles,shuttle,streetBat,ropePull} from "./field-rules";
import {spinningTop,kite,soapbox} from "./motion-rules";
export * from "./catalog";
export type {PlayFrame,PlaySettings,PlaySave,PlayAction,PlayBoard,PlayCell,PlayMeter,CellTone} from "./contracts";

const factories:Record<BrazilianPlayId,(context:RuleContext)=>PlayRule>={
  amarelinha:hopscotch,"pega-pega":tag,"esconde-esconde":hideAndSeek,queimada:dodgeball,
  "bolinha-de-gude":marbles,piao:spinningTop,pipa:kite,peteca:shuttle,"pula-corda":jumpRope,
  elastico:elastic,"cabo-de-guerra":ropePull,bets:streetBat,"cinco-marias":fiveStones,rolima:soapbox
};
function settingsFor(id:BrazilianPlayId,options:Partial<PlaySettings>):PlaySettings {
  const preset=brazilianPlayCatalog[id];
  const goal=options.goal??preset.goal,maxTurns=options.maxTurns??preset.maxTurns,difficulty=options.difficulty??2;
  if(!Number.isSafeInteger(goal)||goal<1||goal>30||
     !Number.isSafeInteger(maxTurns)||maxTurns<1||maxTurns>200||
     ![1,2,3].includes(difficulty))throw new RangeError("Invalid play settings");
  if(id==="esconde-esconde"&&(goal>8||maxTurns>8))throw new RangeError("Hide-and-seek has eight virtual hiding places");
  if(id==="cabo-de-guerra"&&goal>5)throw new RangeError("Tug-of-war board supports a goal up to five");
  return Object.freeze({goal,maxTurns,difficulty});
}
const validSeed=(seed:unknown):seed is number=>typeof seed==="number"&&Number.isSafeInteger(seed);
function generator(seed:number){
  let state=seed>>>0;
  return (max:number)=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*max);};
}
/**
 * Independent deterministic, turn-based mini-game session.
 * The renderer consumes immutable snapshots. Invalid input never advances time
 * or RNG. Saves replay bounded, validated inputs instead of trusting game state.
 */
export class BrazilianPlaySession {
  readonly settings:PlaySettings;
  private readonly rule:PlayRule;
  private readonly history:string[]=[];
  private score=0;
  private status:PlayFrame["status"]="playing";
  private message="Pronto para brincar.";
  constructor(readonly id:BrazilianPlayId,readonly seed=317,options:Partial<PlaySettings>={}){
    if(!isBrazilianPlayId(id)||!validSeed(seed))throw new RangeError("Invalid play identity or seed");
    this.settings=settingsFor(id,options);
    this.rule=factories[id]({settings:this.settings,int:generator(seed)});
  }
  frame():PlayFrame {
    const visual=this.rule.visual();
    // Clone the view so consumers cannot mutate rule internals or reused actions.
    return structuredClone({
      ...visual,id:this.id,title:brazilianPlayCatalog[this.id].name,score:this.score,goal:this.settings.goal,
      turns:this.history.length,maxTurns:this.settings.maxTurns,status:this.status,message:this.message,
      actions:this.status==="playing"?this.rule.actions():[]
    });
  }
  act(id:string):boolean {
    if(this.status!=="playing"||typeof id!=="string"||!this.rule.actions().some(a=>a.id===id))return false;
    const result=this.rule.act(id);this.history.push(id);
    this.score=Math.max(0,result.score??this.score+(result.delta??0));
    this.message=result.message;
    if(this.score>=this.settings.goal){this.status="won";this.message+=" Objetivo alcançado!";}
    else if(result.lost||this.history.length>=this.settings.maxTurns||this.rule.actions().length===0){this.status="lost";this.message+=" Partida encerrada.";}
    return true;
  }
  save():PlaySave {return {version:1,id:this.id,seed:this.seed,settings:{...this.settings},actions:[...this.history]};}
  static restore(raw:unknown):BrazilianPlaySession {
    if(!raw||typeof raw!=="object"||Array.isArray(raw))throw new Error("Invalid play save");
    const v=raw as Partial<PlaySave>;
    if(v.version!==1||!isBrazilianPlayId(v.id)||!validSeed(v.seed)||!v.settings||typeof v.settings!=="object"||
       !Number.isSafeInteger(v.settings.goal)||!Number.isSafeInteger(v.settings.maxTurns)||![1,2,3].includes(v.settings.difficulty)||
       !Array.isArray(v.actions)||v.actions.length>200||!v.actions.every(a=>typeof a==="string"&&a.length<=40))throw new Error("Invalid play save");
    const session=new BrazilianPlaySession(v.id,v.seed,v.settings);
    for(const input of v.actions)if(!session.act(input))throw new Error("Invalid replay action");
    return session;
  }
}
