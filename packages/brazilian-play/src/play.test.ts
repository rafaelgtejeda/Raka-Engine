import { describe, expect, it } from "vitest";
import { BrazilianPlaySession,brazilianPlayCatalog,brazilianPlayIds,type BrazilianPlayId,type PlayFrame } from "./index";

function meter(frame:PlayFrame,label:string){return frame.meters?.find(m=>m.label===label)?.value??0;}
/** A deterministic player using only the information visible to an ordinary player. */
function solve(frame:PlayFrame):string {
 const cells=frame.board?.cells??[];
 const target=cells.findIndex(c=>c.tone==="target");
 switch(frame.id){
  case "amarelinha":return frame.prompt.includes("duplo")?"double":"single";
  case "elastico":return frame.actions.find(a=>frame.prompt.endsWith(a.label))!.id;
  case "pega-pega":{
   const p=cells.findIndex(c=>c.tone==="player"),e=cells.findIndex(c=>c.tone==="opponent"),width=frame.board!.columns;
   return p%width<e%width?"right":p%width>e%width?"left":p<e?"down":"up";
  }
  case "esconde-esconde":return frame.actions[0]!.id;
  case "queimada":{
   const marked=cells.findIndex(c=>c.tone==="opponent"||c.tone==="danger");
   return "lane-"+(frame.prompt.startsWith("Ataque")?marked:(marked+1)%3);
  }
  case "bolinha-de-gude":return `roll-${target%3}-${Math.floor(target/3)+1}`;
  case "piao":return frame.actions[0]!.id==="launch"?"launch":meter(frame,"Inclinação")<0?"right":meter(frame,"Inclinação")>0?"left":"center";
  case "pipa":{const next=meter(frame,"Altitude")+meter(frame,"Vento");return next<5?"pull":next>5?"release":"hold";}
  case "peteca":return `return-${target}-${cells[target]!.label.includes("Alta")?1:0}`;
  case "pula-corda":return frame.prompt.includes("Agora")?"jump":"wait";
  case "cabo-de-guerra":return meter(frame,"Energia")>0?"pull":"rest";
  case "bets":return frame.prompt.startsWith("Bola chegando")?"lane-"+target:Number(frame.prompt.match(/a (\d+) unidades/)?.[1])>1?"run":"stop";
  case "cinco-marias":{
   if(frame.actions.some(a=>a.id==="toss"))return "toss";
   const need=Number(frame.prompt.match(/Recolha (\d+)/)?.[1]);const count=cells.filter(c=>c.tone==="success").length;
   return count<need?frame.actions.find(a=>a.id.startsWith("pick"))!.id:"catch";
  }
  case "rolima":{
   const hazard=cells.findIndex(c=>c.tone==="danger"),lane=cells.findIndex(c=>c.tone==="player")-3;
   return lane!==hazard?"straight":lane===0?"right":"left";
  }
 }
}
describe("Brazilian Play catalog and sessions",()=>{
 it("exposes every approved game, including pipa and carrinho de rolimã",()=>{
  expect(brazilianPlayIds).toHaveLength(14);
  expect(brazilianPlayIds).toEqual(expect.arrayContaining(["amarelinha","pega-pega","esconde-esconde","queimada","bolinha-de-gude","piao","pipa","peteca","pula-corda","elastico","cabo-de-guerra","bets","cinco-marias","rolima"]));
  expect(brazilianPlayCatalog.pipa.name).toBe("Pipa");
  expect(brazilianPlayCatalog.rolima.name).toBe("Carrinho de rolimã");
 });
 for(const id of brazilianPlayIds){
  it(`${id}: deterministic input, bounded play, valid board and save/restore`,()=>{
   const a=new BrazilianPlaySession(id,317),b=new BrazilianPlaySession(id,317);
   expect(a.frame()).toEqual(b.frame());expect(a.act("not-an-action")).toBe(false);expect(a.frame()).toEqual(b.frame());
   while(a.frame().status==="playing"){
    const frame=a.frame();expect(frame.actions.length).toBeGreaterThan(0);
    if(frame.board){expect(frame.board.columns).toBeGreaterThan(0);expect(frame.board.cells.length%frame.board.columns).toBe(0);}
    const chosen=solve(frame);
    expect(a.act(chosen)).toBe(true);expect(b.act(chosen)).toBe(true);expect(a.frame()).toEqual(b.frame());
    expect(BrazilianPlaySession.restore(JSON.parse(JSON.stringify(a.save()))).frame()).toEqual(a.frame());
    expect(a.frame().turns).toBeLessThanOrEqual(a.settings.maxTurns);
   }
   expect(a.frame().status).toBe("won");
   expect(a.frame().actions).toHaveLength(0);
   const after=a.frame();expect(a.act("jump")).toBe(false);expect(a.frame()).toEqual(after);
  });
 }
 it("rejects unsafe settings, invalid replay, and does not expose mutable state",()=>{
  expect(()=>new BrazilianPlaySession("pipa",Infinity)).toThrow();
  expect(()=>new BrazilianPlaySession("rolima",1,{maxTurns:201})).toThrow();
  expect(()=>new BrazilianPlaySession("esconde-esconde",1,{goal:9})).toThrow();
  const session=new BrazilianPlaySession("pipa");
  const save=session.save();
  expect(()=>BrazilianPlaySession.restore({...save,version:2})).toThrow();
  expect(()=>BrazilianPlaySession.restore({...save,actions:["bad"]})).toThrow();
  expect(()=>BrazilianPlaySession.restore({...save,actions:Array(201).fill("hold")})).toThrow();
  const frame=session.frame();(frame.actions as unknown as {label:string}[])[0]!.label="tampered";
  expect(session.frame().actions[0]!.label).not.toBe("tampered");
 });
 it("rejects invalid commands and loss does not trigger win",()=>{
  const s=new BrazilianPlaySession("amarelinha",317,{goal:2,maxTurns:1});
  expect(s.act("double")).toBe(true);expect(s.frame().status).toBe("lost");expect(s.frame().score).toBe(0);
 });
 it("handles many deterministic wrong inputs without unbounded turns",()=>{
  for(const id of brazilianPlayIds)for(let seed=0;seed<12;seed++){
   const s=new BrazilianPlaySession(id,seed);
   while(s.frame().status==="playing"){expect(s.act(s.frame().actions.at(-1)!.id)).toBe(true);}
   expect(s.frame().turns).toBeLessThanOrEqual(s.settings.maxTurns);
  }
 });
});
