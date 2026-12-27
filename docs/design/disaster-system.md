# RAKA Disaster System — primeira integração

Módulo opcional `@raka/disaster` com diretor determinístico a 4 Hz (passo de 0,25 s), coordenador `DisasterWorldSession` no Player e laboratório 2.5D `desastres.html`. Modelos de gameplay, não simuladores científicos nem previsões reais de desastres.

## Contratos e autoridade
- Um evento possui tipo, coordenadas locais na região, raio em tiles, intensidade 0–1, duração 0,25–600 s, atraso 0–3600 s e opção de cadeia. Limite de oito eventos agendados ou ativos. Atraso/duração arredondados para o próximo tick. Sem gerador aleatório automático nesta etapa; frequência pode ser roteirizada por vários eventos.
- `DisasterDirector.schedule(spec)` ou `schedulePlan({format:"raka-disaster-plan",version:1,events:[...]})`; validação antes de mutação. EventBus tipado: started, ended, chained. O Studio exporta o roteiro; Playground importa até 64 KiB.
- Um único estado físico de água (`WaterSimulation` existente): o desastre escreve trocas externas em metros por célula. `surfaceInflow` e `surfaceOutflow` integram o ledger em m³; o excesso entra em overflow; sumidouros nunca removem mais água que existe. Gravidade, Manning, topografia, infiltração, maré e drenos continuam no solver de água.
- Ordem de cada tick: diretor consulta profundidade anterior, calcula exposição e trocas; água aplica essas trocas; `advanceSurfaceClimate` aplica a mesma chuva/sol/temperatura a vias e água; coordenador calcula integridade estrutural, aderência local, colisão dinâmica e rotas de evacuação. Não há segunda simulação de água.
- O `GeoWorldSession.enableDisasters` reutiliza a região de água autoral já alinhada e `scheduleDisaster` aceita coordenadas globais dos tiles. Estado persiste ao trocar chunk. A ativação é opcional; importação/substituição válida de um mapa ou região reinicia sua sessão de desastres. A UI GeoWorld oferece agendamento e avanço; edifícios/cidadãos não são inferidos de mapas reais.

## Modelos implementados
| Evento | Efeito de gameplay |
|---|---|
| Enchente | Entrada localizada de água, chuva compartilhada, drenagem, alagamento e aderência |
| Tsunami | Pulso de entrada em células marítimas autorais; propagação por hidráulica rasa, sem onda oceânica inercial |
| Tornado | Centro móvel, vento radial, dano e escombros, partículas em espiral |
| Furacão | Vento, chuva, entrada em costa, cadeia de enchente |
| Terremoto | Campo de tremor, dano, escombros; cadeia de tsunami se próximo de mar ou deslizamento se inclinação local permitir |
| Vulcão | Campo térmico, lava normalizada escoa para vizinhos baixos, água acelera resfriamento, rocha/escombros |
| Incêndio florestal | Propagação determinística por vizinhança, combustível finito, umidade e água inibem fogo |
| Deslizamento | Dano/escombros onde diferença de relevo é suficiente; sem dinâmica granular/alteração de malha |
| Seca | Sumidouro localizado contabilizado, temperatura elevada; sem modelo de aquífero |
| Nevasca | Vento, frio, gelo acumulado, aderência e velocidade |
| Granizo | Frio, dano e gelo, partículas de diagnóstico |

As amplitudes, taxas, níveis de perigo e resistência são parâmetros de gameplay. A lava é campo normalizado, não volume hidrodinâmico. A condição de mar é autoral (contorno marítimo ou célula inicialmente abaixo do nível de praia); nenhum tsunami é criado em terreno sem mar. As cadeias são limitadas, sem recursão.

## Impactos e recuperação
Construções usam BuildingGrid e ocupação CollisionGrid, integridade normalizada e representação de ruína. Sem demolição de malha, fragmentos físicos ou reconstrução de geometria. NPCs (até 32) consultam a mesma superfície, aderência e bloqueios por água/fogo/lava/escombros; A* existente (até 512 visitas e 2 replanejamentos por tick), movimento e abrigos autorais (até oito); ausência de rota resulta em estado sem rota, não teletransporte. Recuperação explícita limpa escombros e repara estruturas seguras; combustível consumido permanece consumido. Veículos, IA comportamental completa, economia, serviço de emergência e persistência de sessão ainda não acoplados.

## Orçamento
Até 64×64 tiles, oito eventos, 64 estruturas de até 8×8 tiles, 32 NPCs, oito abrigos. Arrays numéricos reutilizados, efeitos locais em caixas delimitadoras, um passe de propagação de fogo e lava por tick, partículas visuais (64 climáticas + 32 locais) independentes do solver. O laboratório limita a recuperação de atraso a 4 ticks por frame e renderiza somente se o estado/viewport mudou. O teste de CPU não certifica FPS de hardware. Futuros: streaming de regiões, DEM real, vento/ondas/momento 3D, modelo granular, savegame, eventos probabilísticos, acessibilidade avançada, áudio e medição 30 FPS em dispositivos reais.
