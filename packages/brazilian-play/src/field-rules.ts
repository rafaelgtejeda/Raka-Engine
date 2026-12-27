import {action,board,cell,clamp,type PlayRule,type RuleContext} from "./contracts";

const lanes=["Esquerda","Centro","Direita"] as const;
const laneActions=()=>lanes.map((label,i)=>action(`lane-${i}`,label));
const laneId=(id:string)=>Number(id.slice(5));
const moveOptions=[
 {id:"up",label:"Cima",dx:0,dy:-1},{id:"down",label:"Baixo",dx:0,dy:1},{id:"left",label:"Esquerda",dx:-1,dy:0},{id:"right",label:"Direita",dx:1,dy:0}
] as const;

export function tag(ctx:RuleContext):PlayRule {
  const size=5;
  let px=0,py=0,ex=4,ey=4,turn=0;
  function spawn(){const candidates=[[0,0],[0,4],[4,0],[4,4]].filter(([x,y])=>x!==px||y!==py);const p=candidates[ctx.int(candidates.length)]!;ex=p[0]!;ey=p[1]!;}
  function catchPlayer(){spawn();return {delta:1,message:"Você pegou o outro jogador!"};}
  return {
    actions:()=>moveOptions.filter(o=>px+o.dx>=0&&px+o.dx<size&&py+o.dy>=0&&py+o.dy<size).map(o=>action(o.id,o.label)),
    visual:()=>({prompt:"Alcance a célula do outro participante. O adversário se move periodicamente.",board:board("Praça de pega-pega",size,Array.from({length:size*size},(_,i)=>i%size===px&&Math.floor(i/size)===py?cell("Você","player"):i%size===ex&&Math.floor(i/size)===ey?cell("Alvo","opponent"):cell("·","muted")))}),
    act(id){
      const move=moveOptions.find(o=>o.id===id)!;
      px+=move.dx;py+=move.dy;turn++;
      if(px===ex&&py===ey)return catchPlayer();
      const interval=ctx.settings.difficulty===3?2:ctx.settings.difficulty===2?3:4;
      if(turn%interval===0){
        const options=moveOptions.map(o=>({x:ex+o.dx,y:ey+o.dy})).filter(p=>p.x>=0&&p.x<size&&p.y>=0&&p.y<size);
        const distance=(p:{x:number;y:number})=>Math.abs(px-p.x)+Math.abs(py-p.y);
        const far=Math.max(...options.map(distance));const best=options.filter(p=>distance(p)===far);
        const next=best[ctx.int(best.length)]!;ex=next.x;ey=next.y;
      }
      if(px===ex&&py===ey)return catchPlayer();
      return {message:"O participante continua correndo."};
    }
  };
}

export function hideAndSeek(ctx:RuleContext):PlayRule {
  const locations=["Atrás da árvore","Banco","Muro","Coreto","Portão","Horta","Caixa","Varanda"];
  const hidden=new Set<number>(),searched=new Set<number>();
  const targetCount=Math.min(ctx.settings.goal,locations.length);
  const available=locations.map((_,i)=>i);
  for(let i=0;i<targetCount;i++)hidden.add(available.splice(ctx.int(available.length),1)[0]!);
  return {
    actions:()=>locations.map((label,i)=>({label,i})).filter(x=>!searched.has(x.i)).map(x=>action(`search-${x.i}`,x.label)),
    visual:()=>({prompt:`Encontre ${targetCount} participantes nos esconderijos.`,board:board("Esconderijos",4,locations.map((name,i)=>cell(name,searched.has(i)?hidden.has(i)?"success":"muted":"neutral")))}),
    act(id){const i=Number(id.slice(7));searched.add(i);const found=hidden.has(i);return {delta:found?1:0,message:found?"Encontrou um participante!":"O esconderijo estava vazio.",lost:searched.size===locations.length&&[...hidden].some(h=>!searched.has(h))};}
  };
}
export function dodgeball(ctx:RuleContext):PlayRule {
  let attack=true,lane=ctx.int(3);
  return {
    actions:()=>laneActions(),
    visual:()=>({prompt:attack?`Ataque: mire no jogador em ${lanes[lane]}.`:`Defesa: bola em direção a ${lanes[lane]}. Desvie para outra faixa.`,board:board("Quadra",3,lanes.map((name,i)=>cell(name,i===lane?attack?"opponent":"danger":"neutral")))}),
    act(id){const selected=laneId(id),ok=attack?selected===lane:selected!==lane;const message=attack?(ok?"Boa mira!":"A bola passou longe."):(ok?"Você desviou!":"A bola alcançou sua faixa.");attack=!attack;lane=ctx.int(3);return {delta:ok?1:0,message};}
  };
}
export function marbles(ctx:RuleContext):PlayRule {
  let targetLane=ctx.int(3),targetDistance=ctx.int(3)+1;
  const powers=["Fraca","Média","Forte"] as const;
  return {
    actions:()=>lanes.flatMap((name,i)=>powers.map((power,j)=>action(`roll-${i}-${j+1}`,`${name} · ${power}`))),
    visual:()=>({prompt:`Alvo em ${lanes[targetLane]}, distância ${targetDistance}. Escolha direção e força.`,board:board("Campo de bolinhas",3,Array.from({length:9},(_,i)=>cell(`${Math.floor(i/3)+1}·${lanes[i%3]}`,i%3===targetLane&&Math.floor(i/3)+1===targetDistance?"target":"neutral")))}),
    act(id){const [,lane,power]=id.split("-");const error=Math.abs(Number(lane)-targetLane)+Math.abs(Number(power)-targetDistance);const hit=error===0||(ctx.settings.difficulty===1&&error===1);targetLane=ctx.int(3);targetDistance=ctx.int(3)+1;return {delta:hit?1:0,message:hit?"A bolinha atingiu a área do alvo!":"A bolinha passou fora do alvo."};}
  };
}
export function shuttle(ctx:RuleContext):PlayRule {
  let lane=ctx.int(3),height=ctx.int(2);
  const heights=["Baixa","Alta"] as const;
  return {
    actions:()=>lanes.flatMap((name,i)=>heights.map((h,j)=>action(`return-${i}-${j}`,`${name} · rebater ${h.toLowerCase()}`))),
    visual:()=>({prompt:`Peteca vindo pela faixa ${lanes[lane]}, altura ${heights[height]}. Reaja ao passe.`,board:board("Rede e faixas",3,lanes.map((name,i)=>cell(i===lane?`${name}\n${heights[height]}`:name,i===lane?"target":"neutral")))}),
    act(id){const [,a,b]=id.split("-");const hit=Number(a)===lane&&Number(b)===height;lane=ctx.int(3);height=ctx.int(2);return {delta:hit?1:0,message:hit?"Peteca devolvida!":"Você não alcançou a peteca."};}
  };
}
export function streetBat(ctx:RuleContext):PlayRule {
  let phase:"bat"|"run"="bat",lane=ctx.int(3),distance=0;
  return {
    actions:()=>phase==="bat"?laneActions():[action("run","Correr até outra base"),action("stop","Voltar à rebatida")],
    visual:()=>({prompt:phase==="bat"?`Bola chegando pela faixa ${lanes[lane]}. Escolha onde rebater.`:`A bola está a ${distance} unidades virtuais; cada corrida consome uma unidade.`,board:board("Campo de taco",3,lanes.map((name,i)=>cell(phase==="bat"?name:i===0?"Base A":i===2?"Base B":"Campo",phase==="bat"&&i===lane?"target":phase==="run"&&i!==1?"success":"neutral")))}),
    act(id){
      if(phase==="bat"){if(laneId(id)!==lane){lane=ctx.int(3);return {message:"Rebatida perdida. Nova bola."};}phase="run";distance=2+ctx.int(3);return {message:"Rebateu! As bases estão livres."};}
      if(id==="stop"){phase="bat";lane=ctx.int(3);return {message:"Rodada encerrada; nova rebatida."};}
      if(distance<=1){phase="bat";lane=ctx.int(3);return {message:"A bola voltou antes da corrida; troque a rodada."};}
      distance--;return {delta:1,message:"Corrida entre bases concluída!"};
    }
  };
}

export function ropePull(ctx:RuleContext):PlayRule {
  let position=0,energy=6,opponent=6,turn=0;
  return {
    actions:()=>[action("pull","Puxar"),action("rest","Recuperar energia")],
    visual:()=>({prompt:"Puxe com energia e recupere o fôlego quando necessário. Acerte a marca no seu lado.",board:board("Marca da corda",11,Array.from({length:11},(_,i)=>cell(i===0?"Rival":i===5?"Centro":i===10?"Você":"·",i===clamp(position+5,0,10)?"target":"neutral"))),meters:[{label:"Energia",value:energy,min:0,max:6},{label:"Energia rival",value:opponent,min:0,max:6}]}),
    act(id){turn++;const player=id==="pull"&&energy>0?1:0;if(player)energy--;else energy=clamp(energy+3,0,6);const cpu=opponent>0&&turn%(ctx.settings.difficulty===3?4:ctx.settings.difficulty===2?3:2)!==0?1:0;if(cpu)opponent--;else opponent=clamp(opponent+1,0,6);position=clamp(position+player-cpu,-ctx.settings.goal,ctx.settings.goal);return {score:Math.max(0,position),lost:position<=-ctx.settings.goal,message:player>cpu?"Você avançou a marca!":cpu>player?"O rival ganhou terreno.":"A corda permanece equilibrada."};}
  };
}
