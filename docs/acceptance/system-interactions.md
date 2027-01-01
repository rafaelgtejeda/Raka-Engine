# Matriz de integração — evidências iniciais (2026-12-28)

Este é um registro incremental, não uma certificação. Sistemas devem comunicar efeitos relevantes por contratos explícitos, sem dependências circulares. Não presentes = pendentes; não presumir relações aprovadas.

| Produtor | Consumidor | Contrato / efeito | Evidência disponível | Pendente |
|---|---|---|---|---|
| Clima | Pavimento | RoadNetwork.step / molhamento, aderência | road-weather.test.ts, geoworld.test.ts | visual e hardware |
| Vias/bueiros | Água / clima / desastre | RoadInfrastructure.stormDrainAt → WaterSimulation.setRoadDrainCapacity (L/s, célula global); ledger.roadDrained subtotal de drained (m³) | road-infrastructure.test.ts, water.test.ts, geoworld.test.ts | galerias, refluxo, sedimentos, visual e hardware |
| Água | Pavimento e nível viário | GeoWorldSession.vehicleRoadAt / levelVehicleAt / profundidade e movimento | road-levels-integration.test.ts, geoworld.test.ts | retenção subcélula, água em portais |
| Vias | Navegação multinível | LevelRoadNetwork.route / IDs, mão única e sweepBody opcional (m) | road-levels.test.ts, road-levels-integration.test.ts | integração ECS e agentes |
| Infraestrutura | Veículos | RoadTrafficSession / fase, perfil, limite, reserva e fila | road-infrastructure.test.ts, road-traffic.test.ts | curvas, regras completas e suspensão |
| ECS / Runtime | Sistemas e Player | Scheduler ordenado, snapshots de passo, query por ID; stop/falha impedem novos passos e callbacks obsoletos | world.test.ts, runtime.test.ts, player.test.ts | jobs, persistência, fases e stress |
| Núcleo / eventos | Observadores de desastre | EventBus.emitIsolated, notificações após tick de água, vias, clima, vegetação, construções e agentes; erro diagnosticado sem abortar tick | event-bus.test.ts, disaster.test.ts, geoworld.test.ts | outros produtores, persistência, versão de contratos |
| Desastre | Vias / água / vegetação | estado compartilhado em GeoWorld; impactos | disaster.test.ts, geoworld.test.ts | dano estrutural por nível |
| Vias, terreno | Construções e postes | StreetLightingNetwork / posição adjacente a via; colisão por célula | street-lighting.test.ts, geoworld.test.ts | lotes, aclives, acessos, geração e colisão de volume |
| Ocupação dinâmica / vias | Movimento e navegação | sweepGrid / moveTowardsOnGrid: mesma consulta de célula do A*; passo atômico, sem atravessar barreira | sweep.test.ts, grid-movement.test.ts, world-browser.mjs | volumes, deslizamento, agentes e níveis |
| Geometria / altura | Physics, A*, movimento e Playground | GridVolume / sweepGridVolume, HeightCollisionGrid, canOccupyGridVolume; projeção consome footprint | volume.test.ts, volume-movement.test.ts, footprint.test.ts | [LevelRoadNetwork / prismas](level-body-collision.md); corpos móveis e stress |
| Desastres / água | Movimento de evacuação | revalidação da célula/volume a cada passo; permite saída de perigo inicialmente intersectado (nunca geometria estática no modo volume) e descarta rota bloqueada | disaster-scenario.test.ts, disaster-browser.mjs | stress, múltiplos agentes e níveis |
| Tabuleiros e túneis | Physics, navegação e Player | intersectsSlopedDeck / sweepBody / route(body) / moveLevelBody; intervalo contínuo, dimensões métricas, leitura de clima/água | sloped-deck.test.ts, road-levels.test.ts, road-levels-integration.test.ts, geoworld-project-browser.mjs (CI pendente) | transições, agentes, danos, portais, oclusão |
| Corpos móveis / ECS | Movimento, navegação, desastres | DynamicBodyIndex / movingVolumeContact / KinematicBodySystem: uma reserva por tick, pose ECS, ocupação atual A*, interior de abrigo separado | dynamic-bodies.test.ts, dynamic-movement.test.ts, kinematic-system.test.ts, disaster-routing.test.ts, disaster-scenario.test.ts, world/disaster-browser.mjs (CI pendente) | veículos em vias métricas, curvas, multidões densas, capacidade de abrigo |
| Pessoas | Trânsito, construções, economia | snapshot externo estacionário / ocupação de travessia no RoadTrafficSession | road-traffic.test.ts | movimento simultâneo, demanda e regras completas |
| Clima, água, desastre, vegetação | Trânsito | GeoWorld.enableRoadTraffic reutiliza Runtime/ECS e consultas; aderência, espaço para liberar o cruzamento antes de interdição ou alagamento e retomada | road-traffic.test.ts, traffic-scenario.test.ts, world-browser.mjs (traffic.exitClosure) | rotas, transições de níveis, danos e stress/hardware |
| Biomas, água, clima | Animais | habitat, água, risco, necessidades | — | catálogo, comportamento e testes |
| Relógio e energia | Iluminação e veículos | GeoWorldSession / hora explícita e circuitos de iluminação | street-lighting.test.ts, geoworld.test.ts | relógio global, rede elétrica e veículos |
| Água e desastres | Iluminação | leitura de profundidade/perigo; desligamento temporário | street-lighting.test.ts, geoworld.test.ts | dano permanente e recuperação |
| Postes | Vegetação e evacuação | célula reservada / bloqueio de navegação | geoworld.test.ts | colisores precisos e agentes de trânsito |
| Água, clima, vias, vegetação e desastres | Navegação de pessoas | SurfaceImpact: custo relativo do A* e velocidade; mesma ocupação para varredura contínua | path.test.ts, disaster-routing.test.ts, disaster-scenario.test.ts | agentes dinâmicos, travessias, carga e níveis |
| Pessoas, animais | Desastres e navegação | evacuação e replanejamento | desastre: agentes humanos parciais | agentes integrados, fauna |

Ordem atual: o runtime é autoridade do tempo, RoadNetwork é autoridade de condição e infraestrutura viária, GeoWorldSession compõe consultas; renderizadores só consomem estado. Unidades de nível: metros; fixtures: célula global e deslocamento em metros; velocidade de consulta: km/h; duração: segundos. O projeto v1 admite módulos opcionais ausentes. Importação inválida não deve substituir a sessão válida. Matriz deve ser ampliada em cada entrega; confirmar CI da branch atual, testes visuais, dispositivo real, persistência e orçamento de frame antes de H.

