import {action,board,cell,clamp,type PlayRule,type RuleContext} from "./contracts";

export function spinningTop(ctx:RuleContext):PlayRule {
  let spin=0,tilt=0;
  const disturbance=()=>ctx.int(3)-1;
  return {
    actions:()=>spin===0?[action("launch","Lançar pião")]:[action("left","Equilibrar à esquerda"),action("right","Equilibrar à direita"),action("center","Manter centro")],
    visual:()=>({prompt:spin===0?"Lance o pião para começar.":tilt<0?"Pião inclinado à esquerda; contrabalance à direita.":tilt>0?"Pião inclinado à direita; contrabalance à esquerda.":"Pião equilibrado; mantenha o centro.",meters:[{label:"Giro",value:spin,min:0,max:10},{label:"Inclinação",value:tilt,min:-4,max:4}],board:board("Equilíbrio do pião",3,[cell("Esquerda",tilt<0?"danger":"neutral"),cell("Centro",tilt===0?"target":"neutral"),cell("Direita",tilt>0?"danger":"neutral")])}),
    act(id){if(id==="launch"){spin=10;tilt=disturbance();return {message:"Pião em movimento."};}
      const correction=id==="left"?-1:id==="right"?1:0;const corrected=tilt+correction;const stable=Math.abs(corrected)<=1;spin=clamp(spin-(stable?1:2),0,10);tilt=clamp(corrected+disturbance()*(ctx.settings.difficulty===3?2:1),-4,4);
      if(Math.abs(tilt)>=4)spin=0;return {delta:stable?1:0,message:spin===0?"O pião parou. Você pode lançá-lo novamente.":stable?"Giro estável!":"O pião perdeu equilíbrio."};
    }
  };
}
export function kite(ctx:RuleContext):PlayRule {
  let altitude=4,wind=ctx.int(3)-1;
  const direction=()=>wind<0?"descendente":wind>0?"ascendente":"calmo";
  return {
    actions:()=>[action("pull","Ajustar linha: subir"),action("release","Ajustar linha: descer"),action("hold","Manter linha")],
    visual:()=>({prompt:`Vento ${direction()} (${wind}). Mantenha a pipa na faixa virtual 4–6.`,meters:[{label:"Altitude",value:altitude,min:0,max:10},{label:"Vento",value:wind,min:-2,max:2}],board:board("Faixas de altitude",11,Array.from({length:11},(_,i)=>cell(String(i),i===altitude?"player":i>=4&&i<=6?"target":"neutral")))}),
    act(id){altitude=clamp(altitude+wind+(id==="pull"?1:id==="release"?-1:0),0,10);const stable=altitude>=4&&altitude<=6;const radius=ctx.settings.difficulty===3?2:1;wind=ctx.int(radius*2+1)-radius;return {delta:stable?1:0,message:stable?"Pipa na altura ideal!":altitude===0||altitude===10?"Pipa fora da faixa; ajuste a linha.":"Pipa fora da faixa ideal."};}
  };
}
export function soapbox(ctx:RuleContext):PlayRule {
  // Virtual, abstract downhill track; no real-world operation or construction instructions.
  let lane=1,speed=1,hazard=ctx.int(3),distance=0;
  const names=["Esquerda","Centro","Direita"];
  return {
    actions:()=>[action("left","Desviar à esquerda"),action("right","Desviar à direita"),action("brake","Frear"),action("straight","Seguir")],
    visual:()=>({prompt:`Pista virtual. Obstáculo à ${names[hazard]}; mantenha o controle do carrinho.`,meters:[{label:"Velocidade virtual",value:speed,min:0,max:3},{label:"Trechos seguros",value:distance,min:0,max:ctx.settings.goal}],board:board("Descida de rolimã",3,Array.from({length:6},(_,i)=>cell(i<3?(i===hazard?"Obstáculo":"Pista"):(i-3===lane?"Carrinho":"Pista"),i<3&&i===hazard?"danger":i>=3&&i-3===lane?"player":"neutral")))}),
    act(id){if(id==="left")lane=clamp(lane-1,0,2);if(id==="right")lane=clamp(lane+1,0,2);speed=clamp(speed+(id==="brake"?-1:1),0,3);const hit=lane===hazard&&speed>0;let message:string;if(hit){speed=0;message="Carrinho parou diante do obstáculo. Retome a descida virtual.";}else if(speed===0){message="Você está parado."; }else{distance++;message="Trecho concluído com segurança!";}hazard=ctx.int(3);return {score:distance,message};}
  };
}
