# RAKA Brazilian Play — primeiro recorte jogável

Pacote opcional `@raka/brazilian-play`, independente de renderer, DOM, rede e núcleo de jogos específicos. A lista inclui as 13 brincadeiras do requisito original mais o carrinho de rolimã solicitado em 27/12/2026. São adaptações digitais deliberadamente simplificadas, por turnos; não se pretende afirmar que são as únicas regras culturais de cada brincadeira. A pipa não inclui cerol, linha cortante ou competição de corte. O rolimã é uma simulação virtual abstrata, não um guia físico.

| Brincadeira | Mecânica implementada |
|---|---|
| Amarelinha | Sequência de casas e saltos simples/duplos |
| Pega-pega | Grade, perseguição e adversário determinístico |
| Esconde-esconde | Locais ocultos selecionados por seed, buscas limitadas |
| Queimada | Rodadas alternadas de ataque e desvio |
| Bolinha de gude | Direção, força e alvo por área |
| Pião | Lançamento, inclinação, correção de equilíbrio e energia de giro |
| Pipa | Altitude, vento e ajuste de linha virtual |
| Peteca | Faixa e altura da rebatida |
| Pula-corda | Fases da corda, salto e espera |
| Elástico | Sequência de movimentos |
| Cabo de guerra | Energia, recuperação, adversário e posição da corda |
| Bets / taco | Rebatida, corrida entre bases e decisão de parar |
| Cinco-marias | Lançamento, recolha progressiva e recuperação da peça |
| Carrinho de rolimã | Faixas, obstáculos, velocidade virtual, desvio e freio |

## APIs e integração
- `BrazilianPlaySession(id, seed, settings)`: inicializa uma sessão de um modelo opcional; objetivo, limite de turnos e dificuldade configuráveis. Alguns limites dependem do cenário (oito esconderijos e cinco posições de vantagem).
- `frame()`: snapshot independente com quadro, indicadores, jogadas disponíveis, pontuação, turno, estado e mensagem.
- `act(id)`: entrada válida avança um turno; inválida não avança, não modifica pontuação e não consome RNG.
- `save()` / `restore()`: formato v1, replay determinístico e limitado a 200 comandos. O carregamento valida IDs, parâmetros e jogadas; não confia em um placar arbitrário salvo.
- Studio: escolher modelo, parâmetros e exportar arquivo JSON de uma sessão inicial.
- Playground: `/brincadeiras.html`; iniciar/reiniciar pelos parâmetros, jogar por botões/toque e atalhos numéricos; setas no pega-pega; salvar/restaurar no navegador e abrir configuração exportada pelo Studio. Arquivo inválido preserva a sessão anterior.

## Reproduzir e validar
```sh
npm install
npm run typecheck
npm test
npm run dev -w @raka/playground
npm run dev -w @raka/studio -- --port 5174
```
- A suíte `play.test.ts` percorre uma estratégia vencedora em todos os modelos, reproduz cada turno com a mesma seed, valida saves, derrota, limites, comandos inválidos, snapshots e partida encerrada.
- O workflow **RAKA Brazilian Play Browser** verifica exportação/importação, ação real em todas as 14 brincadeiras, vitória, persistência, teclado, pipa/rolimã, erro transacional e viewport móvel sem overflow. Capturas e métricas são artefatos do workflow.
- Os testes em viewport de celular são headless, não validação em dispositivo físico.

## Limites e próximos incrementos
A mecânica atual é por turnos, sem simulação física contínua de bolas, cordas, vento ou carrinhos, sem animações completas/sprites, áudio, partidas simultâneas, gamepad, variantes regionais validadas com comunidades, posicionamento geográfico ou NPCs em cena isométrica. O Studio exporta configurações, não edita regras visuais ou cenários de forma persistente. Integração com quests, economia, Story Editor, World Generator, motor de física, IA avançada e controles físicos vem em recortes posteriores. Homologar em desktop com GPU e Android/iOS reais antes de declarar a entrega integral.
