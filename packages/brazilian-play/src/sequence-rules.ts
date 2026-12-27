import {action,board,cell,type PlayRule,type RuleContext} from "./contracts";

export function hopscotch():PlayRule {
  const pattern=["single","single","double","single","double","single","double","single"] as const;
  let position=0;
  const actions=[action("single","Salto simples"),action("double","Salto duplo")];
  return {
    actions:()=>actions,
    visual:()=>({
      prompt:pattern[position%pattern.length]==="single"?"Próxima casa: salto simples":"Próxima casa: salto duplo",
      board:board("Sequência de casas",4,pattern.map((kind,i)=>cell(`${i+1} · ${kind==="single"?"1 pé":"2 pés"}`,i===position%pattern.length?"target":i<position%pattern.length?"success":"neutral")))
    }),
    act(id){
      if(id!==pattern[position%pattern.length])return {message:"Salto incorreto. Tente a mesma casa."};
      position++;return {delta:1,message:"Casa concluída!"};
    }
  };
}
export function elastic():PlayRule {
  const pattern=["in","out","straddle","over","out","in","over","straddle"] as const;
  const labels={in:"Dentro",out:"Fora",straddle:"Pés separados",over:"Por cima"};
  let index=0;
  return {
    actions:()=>Object.entries(labels).map(([id,label])=>action(id,label)),
    visual:()=>({prompt:`Próximo movimento: ${labels[pattern[index%pattern.length]!]}`,board:board("Sequência do elástico",4,pattern.map((id,i)=>cell(labels[id],i===index%pattern.length?"target":i<index%pattern.length?"success":"neutral")))}),
    act(id){if(id!==pattern[index%pattern.length])return {message:"Movimento incorreto. Repita a etapa."};index++;return {delta:1,message:"Movimento correto!"};}
  };
}
export function jumpRope(ctx:RuleContext):PlayRule {
  let phase=0;
  const phases=ctx.settings.difficulty===3?["Preparar","Corda baixa","Passou","Preparar"]:["Preparar","Corda baixa","Passou"];
  return {
    actions:()=>[action("wait","Esperar"),action("jump","Pular")],
    visual:()=>({prompt:`Ritmo: ${phases[phase]}. ${phase===1?"Agora é a hora de pular.":"Aguarde a corda."}`,board:board("Ciclo da corda",phases.length,phases.map((name,i)=>cell(name,i===phase?"target":"neutral")))}),
    act(id){const low=phase===1;phase=(phase+1)%phases.length;if(low&&id==="jump")return {delta:1,message:"Salto no ritmo!"};if(!low&&id==="wait")return {message:"Você acompanhou o ritmo."};return {message:"Fora do ritmo; continue no próximo ciclo."};}
  };
}
export function fiveStones():PlayRule {
  let round=0,tossed=false;
  const picks=new Set<number>();
  const required=()=>Math.min(4,round+1);
  return {
    actions:()=>tossed?[...Array.from({length:5},(_,i)=>i).filter(i=>!picks.has(i)).map(i=>action(`pick-${i}`,`Recolher ${i+1}`)),action("catch","Recuperar peça")]:[action("toss","Lançar peça")],
    visual:()=>({prompt:tossed?`Recolha ${required()} peça(s) e recupere a peça no ar. Recolhidas: ${picks.size}.`:`Rodada ${round+1}: lance a peça para iniciar.`,board:board("Cinco peças",5,Array.from({length:5},(_,i)=>cell(String(i+1),picks.has(i)?"success":"target")))}),
    act(id){
      if(id==="toss"){tossed=true;picks.clear();return {message:"Peça no ar."};}
      if(id==="catch"){const ok=picks.size===required();tossed=false;picks.clear();if(ok){round++;return {delta:1,message:"Grupo recolhido e peça recuperada!"};}return {message:"Quantidade incorreta. Repita a rodada."};}
      picks.add(Number(id.slice(5)));
      if(picks.size>required()){tossed=false;picks.clear();return {message:"Peças demais. Recomece a rodada."};}
      return {message:"Peça recolhida."};
    }
  };
}
