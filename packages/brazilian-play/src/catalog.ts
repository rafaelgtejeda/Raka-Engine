export interface PlayPreset {
  readonly name: string;
  readonly description: string;
  readonly setting: "rua" | "praça" | "quintal" | "quadra" | "parque";
  readonly goal: number;
  readonly maxTurns: number;
}
export const brazilianPlayCatalog = {
  amarelinha: {name:"Amarelinha",description:"Avance pela sequência de casas com os saltos corretos.",setting:"quintal",goal:8,maxTurns:16},
  "pega-pega": {name:"Pega-pega",description:"Alcance o outro jogador na praça.",setting:"praça",goal:2,maxTurns:30},
  "esconde-esconde": {name:"Esconde-esconde",description:"Encontre os participantes escondidos no cenário.",setting:"quintal",goal:3,maxTurns:8},
  queimada: {name:"Queimada",description:"Acerte o alvo nas rodadas de ataque e evite a bola nas rodadas de defesa.",setting:"quadra",goal:5,maxTurns:16},
  "bolinha-de-gude": {name:"Bolinha de gude",description:"Escolha direção e força da jogada para encostar no alvo.",setting:"quintal",goal:5,maxTurns:12},
  piao: {name:"Pião",description:"Lance o pião e mantenha o equilíbrio enquanto gira.",setting:"praça",goal:6,maxTurns:18},
  pipa: {name:"Pipa",description:"Ajuste a linha para manter a pipa na faixa de altitude, compensando o vento virtual.",setting:"parque",goal:8,maxTurns:20},
  peteca: {name:"Peteca",description:"Rebata na faixa correta e mantenha a troca de passes.",setting:"quadra",goal:7,maxTurns:15},
  "pula-corda": {name:"Pula-corda",description:"Pule quando a corda estiver baixa e espere nos demais momentos.",setting:"quintal",goal:5,maxTurns:21},
  elastico: {name:"Elástico",description:"Complete a sequência de passos por dentro, por fora e sobre o elástico.",setting:"quintal",goal:8,maxTurns:16},
  "cabo-de-guerra": {name:"Cabo de guerra",description:"Equilibre força e energia para trazer a marca da corda ao seu lado.",setting:"quadra",goal:5,maxTurns:24},
  bets: {name:"Bets / taco",description:"Rebata a bola na faixa certa e escolha quando correr entre as bases.",setting:"rua",goal:5,maxTurns:22},
  "cinco-marias": {name:"Cinco-marias",description:"Lance, recolha o grupo de peças e recupere a peça no ar.",setting:"quintal",goal:4,maxTurns:25},
  rolima: {name:"Carrinho de rolimã",description:"Desça a pista virtual, desvie dos obstáculos e controle a velocidade.",setting:"parque",goal:10,maxTurns:24}
} as const satisfies Record<string,PlayPreset>;
for(const preset of Object.values(brazilianPlayCatalog))Object.freeze(preset);
Object.freeze(brazilianPlayCatalog);
export type BrazilianPlayId = keyof typeof brazilianPlayCatalog;
export const brazilianPlayIds = Object.freeze(Object.keys(brazilianPlayCatalog) as BrazilianPlayId[]);
export function isBrazilianPlayId(value:unknown):value is BrazilianPlayId {
  return typeof value==="string"&&Object.prototype.hasOwnProperty.call(brazilianPlayCatalog,value);
}
