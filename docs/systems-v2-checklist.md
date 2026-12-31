# Checklist v2 — rastreabilidade dos 113 sistemas

Data: 2026-12-31. Catálogo normativo: [RAKA_MASTER_CHECKLIST](scope-v2/RAKA_MASTER_CHECKLIST.md), [Constituição](scope-v2/RAKA_CONSTITUTION.md) e demais fontes v2 nesta pasta. **Não substitui os 217 requisitos históricos** de [master-checklist.md](master-checklist.md). ECO01 (economia) não é o antigo ECO-001 (Hub). IDs v2 e legados são namespaces distintos.

Base auditada: PR #13 head `55b41b2ffd6804bf26cf96b9a31ac31986eca450`, merge `70ecb1cc6c176e9c5a38c85c4457dea4c6775822`. Reconstrução dos 345 blobs confirmada por SHA. Este mapa é triagem de inventário/código e documentos de aceitação, não revisão exaustiva de todos os contratos. Urgências P0 preservadas; vínculos com qualidade/regressão têm Alta, demais Média. U não afirma que o sistema está ausente; exige auditoria mais profunda.

**Estados:** A = parcial, F = fundação, P = planejado explícito, U = não confirmado. Os 113 itens permanecem desmarcados: E6 não comprovado. E0 escopo aceito; E1 evidência localizada/parcial ou pendente; E2/E3 resultados por teste, não inferir cobertura integral; E4/E5/E6 pendentes salvo evidência específica formal. Cada nova entrega deve registrar os [gates E0–E6](scope-v2/RAKA_HOMOLOGATION_STANDARD.md).

Triagem atualizada: A=37, F=22, P=19, U=35. Total 113. O incidente de cobrança foi histórico: main `8c0ecfa` e PRs #19/#20 têm execuções push concluídas com sucesso. Quality #20 confirmou 313/313 testes em 94 arquivos, typecheck e builds. A [composição P0](acceptance/integrated-p0-stability.md) reúne #17/#18 e #19/#20 sem apagar as branches; 33 cenários locais focados passaram com Node/assert (não Vitest). CI próprio posteriormente confirmou 330/330 testes/95 arquivos e 22/22 workflows. [Volume 2.5D](acceptance/grid-volume-collision.md): 46 cenários focados locais; CI da nova branch, hardware e E6 pendentes.


## Fundamentos

| ID | Sistema | Estado | Prioridade | Requisitos legados relacionados | Referência localizada / candidato | Lacuna principal |
|---|---|---|---|---|---|---|
| FND01 | Core | A | Alta | CORE-001/003 | core, runtime; fixed-step-clock.test.ts | [Lifecycle e scheduler consolidados](acceptance/integrated-p0-stability.md); pausa explícita, jobs e stress pendentes. |
| FND02 | ECS | A | Alta | CORE-002 | [ECS esparso e scheduler](acceptance/ecs-runtime-lifecycle.md) | Jobs, fases transversais, memória e stress integrado. |
| FND03 | Event System | A | Alta | CORE-001/QA-004 | EventBus tipado e notificações pós-tick; [aceitação](acceptance/core-event-consistency.md) | Contratos versionados, filas assíncronas, persistência e demais produtores. |
| FND04 | Physics | A | Alta | CORE-007/008/009 | physics, movement; [volume e evacuação](acceptance/grid-volume-collision.md) | [Sweep multinível](acceptance/level-body-collision.md); [corpos móveis/ECS](acceptance/dynamic-body-collision.md); forças, restrições, trânsito e oclusão pendentes. |
| FND05 | Rendering | A | Alta | GFX-001–014/016/017 | graphics, renderer, lighting, shadows; browser | Arte, regressão em movimento, GPU. |
| FND06 | Animation | A | Alta | GFX-005/006 | animation; skeletal e IK | Blends, sprites direcionais, validação visual. |
| FND07 | Camera | A | Alta | CORE-005/006 | camera, isometric; camera.test.ts | Follow/shake, limites, seleção em zoom. |
| FND08 | Asset Manager | F | Alta | GFX-004 | assets/src/index.ts (AssetCache), graphics atlas | Descarte, licenças, streaming e memória. |
| FND09 | Scene Manager | A | Alta | CORE-012/GEO-006/007 | player SceneSession/GeoWorldSession; scene-pipeline.md | Streaming, transições, persistência de runtime. |
| FND10 | Input | F | Alta | CORE-004 | input/src/index.ts (InputState) | Mapeamento e equivalência toque/gamepad. |
| FND11 | Audio | F | Média | STORY-009/010 | áudio, audio-spatial (ganho/pan/trovão) | Bus, oclusão, descarte e testes de áudio. |
| FND12 | Particles | F | Alta | GFX-010 | particles; efeitos de clima | Pools, limites e stress. |

## Mundo e natureza

| ID | Sistema | Estado | Prioridade | Requisitos legados relacionados | Referência localizada / candidato | Lacuna principal |
|---|---|---|---|---|---|---|
| NAT01 | GeoWorld | A | Média | GEO-001–008 | world/src/geo-project.ts, road-chunks.ts; geoworld-project.md | DEM, cidade real, streaming físico. |
| NAT02 | Terrain | A | Média | GEO-009–012 | tilemap, world, physics, water; terrain-elevation.md | Erosão, terreno contínuo e colisão em relevo. |
| NAT03 | Water | A | Média | WATER-001–018 | water; water.test.ts; acceptance/water-system.md | Flutuabilidade, navegação, aparência/ GPU. |
| NAT04 | Weather | A | Média | WEATHER-001–015 | weather, disaster; storm-system.md | Neve, granizo, umidade e rain-screen FX. |
| NAT05 | Seasons | U | Média | WEATHER-014 | weather/biome: relações candidatas | Calendário e latitude: auditar e implementar. |
| NAT06 | Day & Night | A | Média | GFX-007/ROAD-008 | player GeoWorldSession; street-lighting.test.ts | Relógio global contínuo, sol/lua e rotinas. |
| NAT07 | Biomes | A | Média | GEO-014/015 | biome; biome-system.md | Habitat/população e arte em dispositivos. |
| NAT08 | Vegetation | A | Média | GEO-014/015/WEATHER-011 | biome, player vegetation-surface.ts | Integração fauna, estações e performance. |
| NAT09 | Wildlife | P | Média | ANIMAL-001–006 | ANIMAL (planejado); biome como futuro produtor | Catálogo, agentes, ciclo de vida e habitats. |
| NAT10 | Ecosystem | U | Média | ANIMAL-004/005 | biome/disaster: relações de habitat/fogo | Ecossistema e cadeia trófica. |
| NAT11 | Natural Disasters | A | Média | DISASTER-001–019 | disaster, player disaster-world.ts; disaster-system.md | Modelos físicos ampliados, pessoas/animais, hardware. |
| NAT12 | Fire | A | Média | DISASTER-007 | disaster (wildfire), biome; teste de propagação | Fogo geral em edifícios e resposta de emergência. |
| NAT13 | Geology | U | Média | GEO-009/DISASTER-005/006/008 | disaster e world: candidatos geológicos | Estratos, reservas e deformação física. |
| NAT14 | Atmosphere | F | Alta | GFX-012 | atmosphere/src/index.ts (blendAtmosphere) | Umidade, trânsito de ar, integração climática. |
| NAT15 | Environmental Pollution | U | Média | — | Sem módulo específico identificado no inventário | Poluição, qualidade ambiental, transporte/dispersão. |

## Urbanismo e infraestrutura

| ID | Sistema | Estado | Prioridade | Requisitos legados relacionados | Referência localizada / candidato | Lacuna principal |
|---|---|---|---|---|---|---|
| URB01 | Road | A | Média | ROAD-001–012/GEO-011 | world RoadNetwork/RoadInfrastructure; road-infrastructure.md | Faixas, calçadas, sinalização e arte. |
| URB02 | Railway | U | Média | — | world road-levels.ts (grafo candidato, não ferroviário) | Trilhos, ramais, estações e controle. |
| URB03 | Bridges & Tunnels | A | Média | GEO-011/013 | world road-levels.ts; player road-levels-integration.test.ts | [Volume e rota](acceptance/level-body-collision.md); portais, agentes, oclusão e visual pendentes. |
| URB04 | Buildings | F | Média | URBAN-001–006/GAME-004 | building BuildingGrid; disaster-world.ts | Lotes/geração, fachadas, acessos, dano. |
| URB05 | Urban Planning | P | Média | URBAN-001/002/005 | design/urban-system.md | Zoneamento, serviços e gerador determinístico. |
| URB06 | Electricity | P | Média | URBAN-004 | street-lighting: circuito local, não rede elétrica | Rede, consumo, falha e restauração. |
| URB07 | Street Lighting | A | Média | ROAD-008 | world street-lighting.ts; PR #13 | Arte, fotometria, geração e energia. |
| URB08 | Water Supply | P | Média | URBAN-004 | water como candidato; sem abastecimento comprovado | Rede potável, reservatório e demanda. |
| URB09 | Sewage | P | Média | URBAN-004 | design/urban-system.md | Coleta/tratamento/reposição. |
| URB10 | Drainage | A | Média | ROAD-007/WATER-008 | RoadInfrastructure + WaterSimulation; road-drainage.md | Galeria, refluxo, sarjetas, performance. |
| URB11 | Telecommunications | U | Média | — | Sem módulo específico identificado no inventário | Rede e cobertura. |
| URB12 | Waste Management | U | Média | — | Sem módulo específico identificado no inventário | Coleta, tratamento, impacto. |
| URB13 | Airports | U | Média | — | Sem módulo específico identificado no inventário | Aeroportos, pistas e operações. |
| URB14 | Ports | U | Média | — | water: candidato, não porto | Portos, atracação, transferência. |
| URB15 | Construction | F | Média | GAME-004/URBAN-001–006 | building BuildingGrid | Construção por etapas, cronograma e materiais. |
| URB16 | Interiors | P | Média | URBAN-003 | design/urban-system.md | Salas, acessos, objetos e camadas interiores. |

## Veículos e mobilidade

| ID | Sistema | Estado | Prioridade | Requisitos legados relacionados | Referência localizada / candidato | Lacuna principal |
|---|---|---|---|---|---|---|
| MOB01 | Vehicle Core | F | Média | VEH-001/002/003 | VehicleCatalog, classes configuráveis e volumes métricos | Tração, massa dinâmica, suspensão, danos e sprites. |
| MOB02 | Road Vehicles | A | Média | VEH-004/005/007/ROAD-011 | RoadTrafficSession, GeoWorld e VehicleCatalog; faixas retas | Curvas, níveis, suspensão, energia e persistência. |
| MOB03 | Rail Vehicles | U | Média | — | Sem veículo ferroviário identificado | Trens, vagões, sinalização ferroviária. |
| MOB04 | Marine Vehicles | U | Média | — | water: candidato, não embarcação | Barcos, buoyancy e navegação aquática. |
| MOB05 | Aviation | U | Média | — | Sem módulo de aviação identificado | Aeronaves, altitude e operação. |
| MOB06 | Traffic | A | Média | ROAD-011/012/VEH-004–008 | RoadTrafficSession; semáforo, PARE, reserva, fila, travessia por snapshot | Rotas, regras completas, agentes móveis, deadlocks e LOD. |
| MOB07 | Public Transport | P | Média | VEH-006 | Política AGENTS.md | Linhas, capacidade e tarifas multimodais. |
| MOB08 | Logistics | U | Média | — | inventory/economy/movement: candidatos | Logística e custódia de cargas. |
| MOB09 | Parking | P | Média | VEH-006 | Checklist VEH | Vagas, acesso, reservas. |
| MOB10 | Fuel & Charging | U | Média | — | Sem módulo específico identificado | Consumo, abastecimento e recarga. |
| MOB11 | Vehicle Maintenance | P | Média | VEH-002 | Design viário e VEH | Danos, oficinas, peças e reparo. |

## Pessoas e sociedade

| ID | Sistema | Estado | Prioridade | Requisitos legados relacionados | Referência localizada / candidato | Lacuna principal |
|---|---|---|---|---|---|---|
| SOC01 | Human | A | Média | PEOPLE-001/005 | player, movement e disaster-world (cidadãos limitados) | Identidade, variantes, locomoção rica e animação. |
| SOC02 | NPC Intelligence | F | Média | GAME-008/009/PEOPLE-002 | ai/src/index.ts (Selector); evacuação | Percepção, rotina, memória/replanejamento. |
| SOC03 | Population | P | Média | PEOPLE-004 | Checklist PEOPLE | População, migração, capacidade e demografia. |
| SOC04 | Family | P | Média | PEOPLE-003 | relationship: candidato, não família | Domicílios, parentesco, persistência. |
| SOC05 | Needs | P | Média | PEOPLE-002 | Checklist PEOPLE | Necessidades e recuperação. |
| SOC06 | Emotions | P | Média | PEOPLE-002 | relationship: candidato, não emoção | Humor e personalidade. |
| SOC07 | Health | P | Média | PEOPLE-002 | disaster-world: impactos básicos | Ciclo saúde, tratamento e recuperação. |
| SOC08 | Education | U | Média | PEOPLE-003 | design/urban-system.md (escolas planejadas) | Educação e matrículas. |
| SOC09 | Employment | P | Média | PEOPLE-003/004 | Checklist PEOPLE | Emprego, turnos e produção. |
| SOC10 | Social | F | Média | GAME-007/PEOPLE-003 | relationship/src/index.ts | Interações persistentes, grupos e contexto. |
| SOC11 | Crime | U | Média | — | Sem módulo específico identificado | Eventos ficcionais e consequências abstratas. |
| SOC12 | Police | U | Média | — | Sem módulo específico identificado | Chamados e resposta. |
| SOC13 | Emergency | A | Média | DISASTER-013/014/VEH-001 | disaster-world (evacuação/abrigos) | Serviços de resposta, agentes e capacidade. |
| SOC14 | Government | U | Média | — | Sem módulo específico identificado | Serviços, orçamento e políticas. |
| SOC15 | Crowd | A | Média | GFX-014 | graphics e movimento; checklist backlog (não bloqueia 1.0) | Multidão, densidade, filas e stress. |
| SOC16 | Accessibility | U | Média | ROAD-012/GEO-011 | Travessias/rampas parciais, não perfis de agentes | Rotas acessíveis, elevadores, validação. |

## Economia e produção

| ID | Sistema | Estado | Prioridade | Requisitos legados relacionados | Referência localizada / candidato | Lacuna principal |
|---|---|---|---|---|---|---|
| ECO01 | Economy | F | Média | GAME-003 | economy/src/index.ts (Wallet) | Oferta/demanda, preço e indicadores. |
| ECO02 | Commerce | U | Média | GAME-003 | economy/inventory: candidatos | Compra atômica, preço/estoque/entrega. |
| ECO03 | Industry | U | Média | — | crafting/economy: candidatos | Fábricas, receitas, energia e trabalho. |
| ECO04 | Agriculture | U | Média | — | biome/water: candidatos | Safras, estoque e clima. |
| ECO05 | Livestock | P | Média | ANIMAL-004 | Checklist ANIMAL | Criação, bem-estar e produção. |
| ECO06 | Fishing | U | Média | — | water/ANIMAL: candidatos | Pesca, estoque biológico e captura. |
| ECO07 | Mining | U | Média | — | world: candidato | Jazidas, extração e impacto. |
| ECO08 | Inventory | F | Média | GAME-001 | inventory/src/index.ts | Transferência atômica, peso, contêiner. |
| ECO09 | Crafting | F | Média | GAME-002 | crafting/src/index.ts | Receitas/tempos/ferramentas com inventário. |
| ECO10 | Resources | U | Média | — | inventory/world: candidatos | Recursos, reservas, regeneração. |
| ECO11 | Supply Chain | U | Média | — | economy/inventory: candidatos | Cadeia, entregas, reconciliação. |
| ECO12 | Financial | F | Média | GAME-003 | economy Wallet | Contabilidade, idempotência e lançamentos. |
| ECO13 | Energy | U | Média | URBAN-004 | ROAD-008 circuito local, não geração | Balanço e armazenamento. |

## Desenvolvimento de jogos

| ID | Sistema | Estado | Prioridade | Requisitos legados relacionados | Referência localizada / candidato | Lacuna principal |
|---|---|---|---|---|---|---|
| GAM01 | Quest | F | Média | GAME-005 | quests/src/index.ts | Pré-requisitos, recompensa única, save. |
| GAM02 | Dialogue | F | Média | GAME-006 | dialogue/src/index.ts | Condições, localização e acessibilidade. |
| GAM03 | Combat | U | Média | — | physics/animation: candidatos | Combate ficcional configurável. |
| GAM04 | Interaction | A | Alta | CORE-004/009/012 | player, input, scene-preview seleção | Comandos de alcance e ações sobre objetos. |
| GAM05 | Navigation | A | Alta | CORE-010/GEO-011/013 | [A* ponderado](acceptance/weighted-pathfinding.md), [ocupação por volume](acceptance/grid-volume-collision.md) | [Grafo multinível filtrado por volume](acceptance/level-body-collision.md); [ocupação dinâmica](acceptance/dynamic-body-collision.md); acessibilidade, trânsito e stress. |
| GAM06 | Procedural Generation | A | Média | GEO-002/014/URBAN-001 | world (vias), biome (vegetação) | Gerador urbano/terreno e conectividade. |
| GAM07 | Save & Load | F | Média | GAME-010/PLAY-005 | savegame; projeto GeoWorld (autoria, não estado) | Migração, autosave, runtime de todos os domínios. |
| GAM08 | Multiplayer | F | Média | GAME-011 | multiplayer (SnapshotBuffer) | Autoridade, comandos, replicação e reconexão. |
| GAM09 | Localization | F | Média | — | localization/src/index.ts (Translator) | Pluralização, datas, números e cobertura. |
| GAM10 | UI | A | Média | TOOLS-001/003 | Studio/Playground (componentes e controles) | HUD reutilizável, foco e navegação. |
| GAM11 | Cinematic | P | Média | STORY-001–004 | design e checklist STORY | Timeline, controle e câmera. |
| GAM12 | Modding | F | Média | TOOLS-010 | plugins/src/index.ts (PluginRegistry) | Manifestos, sandbox e permissões. |
| GAM13 | Scripting | U | Média | — | plugins/eventos: candidatos | Execução isolada, tipos e orçamento. |

## Ferramentas profissionais

| ID | Sistema | Estado | Prioridade | Requisitos legados relacionados | Referência localizada / candidato | Lacuna principal |
|---|---|---|---|---|---|---|
| TLS01 | World Editor | A | Média | TOOLS-001/004/009 | studio, GeoWorld export; scene-pipeline.md | Undo, edição completa e camadas. |
| TLS02 | Terrain Editor | A | Média | TOOLS-005 | studio terreno/altura e água | Colisão, geometria e validação. |
| TLS03 | Road Editor | A | Média | ROAD-001–012/TOOLS-004 | studio geo-panel.ts; autoria fixtures | Nós/lanes editáveis, níveis e validação topológica. |
| TLS04 | Building Editor | P | Média | URBAN-006 | design/urban-system.md | Editor de lotes e fachadas. |
| TLS05 | Sprite Editor | U | Média | TOOLS-007 | graphics atlas: candidato, não editor | Editor de sprites, pivôs e exportação. |
| TLS06 | Material Editor | U | Alta | GFX-016 | world asphalt-material e graphics: candidatos | Editor de materiais, mapas e preview. |
| TLS07 | Shader Editor | U | Alta | GFX-016/017 | graphics: shaders, não editor | Validação, diagnóstico e fallback. |
| TLS08 | Animation Editor | U | Média | TOOLS-008 | animation e Studio: candidatos | Timeline editável e preview. |
| TLS09 | Particle Editor | U | Alta | GFX-010 | particles: candidato, não editor | Editor funcional e limites. |
| TLS10 | Visual Scripting | U | Média | — | Sem grafo visual identificado | Tipos, ciclos, editor e integração. |
| TLS11 | Profiler | A | Alta | QA-006/007/010 | debugger FrameProbe, PlayerFrameTiming e [GeoWorld](acceptance/geoworld-profiler.md) | GPU, draw calls, memória completa, stress e hardware. |
| TLS12 | Debugger | F | Alta | QA-004 | debugger FrameStats; sem inspector completo | Eventos, estado e reprodução. |
| TLS13 | Playground | A | Média | TOOLS-003/QA-003 | playground e scripts/*-browser.mjs | Reset/seed/versionamento, visual e stress. |
| TLS14 | Plugin SDK | F | Média | TOOLS-010 | plugins/sdk | API versionada, instalação e compatibilidade. |
| TLS15 | Asset Pipeline | F | Alta | GFX-004 | assets/graphics (cache e atlas) | Importação, licença, compressão e pipeline. |
| TLS16 | Build & Export | A | Alta | QA-002/TOOLS-011–013 | CI builds Studio/Playground | Exportação de jogos, mobile, reprodução. |
| TLS17 | Automated Testing | A | Alta | QA-001–006/011 | 11 workflows; npm test; browser scripts; comparação de pixels intra-run | CI recuperado no PR #21 (22/22); validar volume, baseline visual, cenários amplos, hardware e evidência por ID. |

## Prioridade de continuidade

1. TLS17/TLS16: CI recuperado no PR #21, validar novo recorte de volume e revisar antes de merge. E4/E5: perfis e regressão visual, incluindo hardware físico e movimento de câmera.
2. FND01–04/FND05: gates de estabilidade, física e eventos. TLS11/TLS17: instrumentação, regressões, evidência versionada.
3. URB01/URB03/URB04/URB10/MOB06: vias contínuas, calçadas, níveis, drenagem, lotes e trânsito.
4. NAT/SOC/MOB/ECO/GAM/TLS: seguir as dependências das fontes; nunca confundir pacote existente com completude.
5. H/E6 somente após os gates específicos e aprovação pertinente. Nenhum requisito legado foi removido.
