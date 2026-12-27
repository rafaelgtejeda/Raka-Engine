# RAKA Master Checklist

Baseline documental: 2026-12-27 — 0.1.0-alpha. Inventário inicial derivado do README, roadmap e critérios de aceitação, complementado por requisitos aprovados na conversa. Não é auditoria de código nem certificação. Estados individuais são provisórios até verificação de código e evidências.

Legenda: H homologado; I implementação reportada, homologação pendente; A parcial; F fundação; P planejado/pendente; U não confirmado. P0 núcleo/qualidade; P1 integração; P2 extensões; P3 ecossistema. Prioridades propostas, não definem automaticamente bloqueios de release. Nenhum item H nesta baseline.

## Critérios de fechamento

Cada item exige escopo, código/API, testes aplicáveis, integração, documentação, evidência vinculada ao commit e validação em ambiente de referência quando aplicável. Registrar limitações, FPS, memória, segurança, acessibilidade, persistência e determinismo conforme o módulo. CI verde não basta. Usar 1/10 personagens como cenários iniciais; 100 personagens é backlog não bloqueante. Pacotes opcionais não são dependências obrigatórias do núcleo. Manter IDs estáveis e não apagar requisitos; atualizar status e evidências em cada entrega.

Referências: [README](../README.md), [roadmap](roadmap.md), [release](release-1.0-acceptance.md), [qualificação](acceptance/raka-1.0-integrated-qualification.md), [água](acceptance/water-system.md), [tempestades](acceptance/storm-system.md).

## CORE

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| CORE-001 | Core Engine | P0 | F | — |
| CORE-002 | ECS | P0 | F | — |
| CORE-003 | Runtime fixed-step | P0 | F | — |
| CORE-004 | Input | P0 | F | — |
| CORE-005 | Câmera | P0 | I | — |
| CORE-006 | Projeção isométrica | P0 | I | — |
| CORE-007 | Colisões | P0 | I | — |
| CORE-008 | Física | P0 | A | — |
| CORE-009 | Movimentação | P0 | I | — |
| CORE-010 | Pathfinding | P0 | A | — |
| CORE-011 | Profundidade | P0 | A | — |
| CORE-012 | Cenas | P0 | A | — |

## GFX

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| GFX-001 | Renderização 2D | P0 | I | — |
| GFX-002 | Renderização 2.5D | P0 | I | — |
| GFX-003 | PixiJS | P0 | I | — |
| GFX-004 | Sprites | P0 | F | — |
| GFX-005 | Animação esquelética | P0 | A | — |
| GFX-006 | IK | P0 | A | — |
| GFX-007 | Iluminação | P0 | A | — |
| GFX-008 | Sombras | P0 | A | — |
| GFX-009 | Oclusão | P0 | A | — |
| GFX-010 | Partículas | P0 | F | — |
| GFX-011 | Pós-processamento | P0 | F | — |
| GFX-012 | Atmosfera | P0 | F | — |
| GFX-013 | GPU | P0 | A | — |
| GFX-014 | Multidões (backlog, não bloqueia 1.0) | P0 | A | — |

## GEO

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| GEO-001 | GeoWorld | P1 | A | — |
| GEO-002 | World Generator | P1 | A | — |
| GEO-003 | Overpass offline | P1 | I | — |
| GEO-004 | GeoJSON | P1 | I | — |
| GEO-005 | Projeção geográfica | P1 | I | — |
| GEO-006 | Chunks | P1 | I | — |
| GEO-007 | Streaming | P1 | P | — |
| GEO-008 | Cidade real | P1 | P | — |
| GEO-009 | Terreno | P1 | A | — |
| GEO-010 | Elevação | P1 | A | — |
| GEO-011 | Rampas | P1 | P | — |
| GEO-012 | Escadas | P1 | P | — |
| GEO-013 | Pontes | P1 | P | — |
| GEO-014 | Vegetação procedural | P1 | P | — |
| GEO-015 | Interação com vegetação | P1 | P | — |

## ROAD

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| ROAD-001 | Road System | P1 | A | — |
| ROAD-002 | Geração de ruas | P1 | I | — |
| ROAD-003 | Perfis | P1 | I | — |
| ROAD-004 | Materiais | P1 | A | — |
| ROAD-005 | Clima de pavimento | P1 | I | — |
| ROAD-006 | Calçadas | P1 | P | — |
| ROAD-007 | Bueiros | P1 | P | — |
| ROAD-008 | Postes | P1 | P | — |
| ROAD-009 | Buracos | P1 | P | — |
| ROAD-010 | Lombadas | P1 | P | — |
| ROAD-011 | Trânsito | P1 | P | — |
| ROAD-012 | Pedestres | P1 | P | — |

## WEATHER

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| WEATHER-001 | Transições | P1 | I | — |
| WEATHER-002 | Chuva | P1 | I | — |
| WEATHER-003 | Vento e rajadas | P1 | I | — |
| WEATHER-004 | Tempestades | P1 | I | — |
| WEATHER-005 | Relâmpagos | P1 | I | — |
| WEATHER-006 | Trovões espaciais | P1 | I | — |
| WEATHER-007 | Intensidade | P1 | I | — |
| WEATHER-008 | Molhamento | P1 | I | — |
| WEATHER-009 | Acessibilidade de flashes | P1 | I | — |
| WEATHER-010 | Efeitos elétricos | P1 | P | — |
| WEATHER-011 | Vegetação | P1 | P | — |
| WEATHER-012 | Neve | P1 | U | — |
| WEATHER-013 | Granizo | P1 | U | — |
| WEATHER-014 | Estações | P1 | U | — |

| WEATHER-015 | Rain Screen FX: gotas na lente/tela, refração, escoamento, secagem, abrigo, flashes e qualidade configurável | P1 | P | — |

## WATER

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| WATER-001 | Oceanos | P1 | I | — |
| WATER-002 | Praias | P1 | I | — |
| WATER-003 | Ondas | P1 | I | — |
| WATER-004 | Marés | P1 | I | — |
| WATER-005 | Rios | P1 | I | — |
| WATER-006 | Lagos | P1 | I | — |
| WATER-007 | Água urbana | P1 | I | — |
| WATER-008 | Drenagem | P1 | I | — |
| WATER-009 | Infiltração | P1 | I | — |
| WATER-010 | Evaporação | P1 | I | — |
| WATER-011 | Transbordamento | P1 | I | — |
| WATER-012 | Chuva | P1 | I | — |
| WATER-013 | Shader WebGL2 | P1 | I | — |
| WATER-014 | Toque | P1 | I | — |
| WATER-015 | Pincel Studio | P1 | I | — |
| WATER-016 | Fluidos avançados | P1 | P | — |
| WATER-017 | GeoWorld real | P1 | P | — |
| WATER-018 | Qualidade gráfica | P1 | A | — |

## DISASTER

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| DISASTER-001 | Tsunami | P2 | P | — |
| DISASTER-002 | Enchentes | P2 | P | — |
| DISASTER-003 | Tornado | P2 | P | — |
| DISASTER-004 | Furacão | P2 | P | — |
| DISASTER-005 | Terremoto | P2 | P | — |
| DISASTER-006 | Vulcão e lava | P2 | P | — |
| DISASTER-007 | Incêndio florestal | P2 | P | — |
| DISASTER-008 | Deslizamento | P2 | P | — |
| DISASTER-009 | Seca | P2 | P | — |
| DISASTER-010 | Nevasca | P2 | P | — |
| DISASTER-011 | Granizo | P2 | P | — |
| DISASTER-012 | Destruição | P2 | P | — |
| DISASTER-013 | Evacuação | P2 | P | — |
| DISASTER-014 | Recuperação | P2 | P | — |
| DISASTER-015 | Reações em cadeia | P2 | P | — |
| DISASTER-016 | Intensidade e frequência | P2 | P | — |
| DISASTER-017 | Área e duração | P2 | P | — |
| DISASTER-018 | Gatilhos por scripts | P2 | P | — |
| DISASTER-019 | Orçamento de simulação | P2 | P | — |

## GAME

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| GAME-001 | Inventário | P1 | F | — |
| GAME-002 | Crafting | P1 | F | — |
| GAME-003 | Economia | P1 | F | — |
| GAME-004 | Construção | P1 | F | — |
| GAME-005 | Quests | P1 | F | — |
| GAME-006 | Diálogo | P1 | F | — |
| GAME-007 | Relacionamentos | P1 | F | — |
| GAME-008 | IA | P1 | F | — |
| GAME-009 | NPCs | P1 | F | — |
| GAME-010 | Save | P1 | F | — |
| GAME-011 | Multiplayer | P1 | F | — |

## PLAY

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| PLAY-001 | 14 modelos por turnos | P2 | I | — |
| PLAY-002 | Pipa | P2 | I | — |
| PLAY-003 | Carrinho de rolimã | P2 | I | — |
| PLAY-004 | Replay | P2 | I | — |
| PLAY-005 | Persistência | P2 | I | — |
| PLAY-006 | Exportação Studio | P2 | I | — |
| PLAY-007 | Física contínua | P2 | P | — |
| PLAY-008 | Sprites | P2 | P | — |
| PLAY-009 | Áudio | P2 | P | — |
| PLAY-010 | Integração em cena | P2 | P | — |
| PLAY-011 | Gamepad | P2 | P | — |
| PLAY-012 | Variantes regionais | P2 | P | — |

## SPORT

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| SPORT-001 | Futebol | P2 | P | — |
| SPORT-002 | Basquete | P2 | P | — |
| SPORT-003 | Vôlei | P2 | P | — |
| SPORT-004 | Corrida | P2 | P | — |
| SPORT-005 | Skate | P2 | P | — |
| SPORT-006 | Física | P2 | P | — |
| SPORT-007 | Regras | P2 | P | — |
| SPORT-008 | Placar | P2 | P | — |
| SPORT-009 | IA | P2 | P | — |

## CULT

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| CULT-001 | Culinária regional | P2 | P | — |
| CULT-002 | Ingredientes e receitas | P2 | P | — |
| CULT-003 | Preparo | P2 | P | — |
| CULT-004 | Patrimônio cultural | P2 | P | — |
| CULT-005 | Patrimônio religioso | P2 | P | — |
| CULT-006 | Celebrações | P2 | P | — |
| CULT-007 | Procissões | P2 | P | — |
| CULT-008 | Calendário | P2 | P | — |
| CULT-009 | Folclore | P2 | P | — |
| CULT-010 | Lendas | P2 | P | — |

## STORY

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| STORY-001 | Story Editor | P2 | P | — |
| STORY-002 | Roteiros | P2 | P | — |
| STORY-003 | Cinematics | P2 | P | — |
| STORY-004 | Câmera cinematográfica | P2 | P | — |
| STORY-005 | Suspense | P2 | P | — |
| STORY-006 | Eventos paranormais | P2 | P | — |
| STORY-007 | Pistas | P2 | P | — |
| STORY-008 | Horror Toolkit | P2 | P | — |
| STORY-009 | Áudio espacial | P2 | P | — |
| STORY-010 | Mixagem | P2 | P | — |
| STORY-011 | Trilha adaptativa | P2 | P | — |

## TOOLS

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| TOOLS-001 | Studio | P1 | A | — |
| TOOLS-002 | Player | P1 | A | — |
| TOOLS-003 | Playground | P1 | I | — |
| TOOLS-004 | Editor de mapas | P1 | A | — |
| TOOLS-005 | Editor de terrenos | P1 | A | — |
| TOOLS-006 | Editor de vegetação | P1 | P | — |
| TOOLS-007 | Editor de personagens | P1 | U | — |
| TOOLS-008 | Editor de animações | P1 | U | — |
| TOOLS-009 | Editor de cenas | P1 | P | — |
| TOOLS-010 | SDK público | P1 | A | — |
| TOOLS-011 | React | P1 | P | — |
| TOOLS-012 | React Native | P1 | P | — |
| TOOLS-013 | Flutter | P1 | P | — |

## ECO

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| ECO-001 | Hub | P3 | P | — |
| ECO-002 | Cloud | P3 | P | — |
| ECO-003 | Marketplace | P3 | P | — |
| ECO-004 | Analytics | P3 | P | — |
| ECO-005 | Ads | P3 | P | — |
| ECO-006 | Distribuição | P3 | P | — |
| ECO-007 | Licenças | P3 | P | — |

## QA

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| QA-001 | Testes unitários | P0 | I | — |
| QA-002 | GitHub Actions | P0 | I | — |
| QA-003 | Browser | P0 | I | — |
| QA-004 | Integração | P0 | A | — |
| QA-005 | Regressão visual | P0 | A | — |
| QA-006 | Desempenho | P0 | A | — |
| QA-007 | GPU real | P0 | P | — |
| QA-008 | Android real | P0 | P | — |
| QA-009 | iOS real | P0 | P | — |
| QA-010 | 30 FPS em cenários de referência | P0 | P | — |
| QA-011 | Homologação 1.0 | P0 | P | — |

Total inicial: 188 requisitos. Total atualizado: 189 requisitos.

## Disaster System — proposta aprovada para inventário

Módulo opcional, integrado a clima, água, terreno, estradas, física, construções e NPCs. Simulação determinística quando aplicável, limites de carga, acessibilidade e testes de propagação, impacto e recuperação. A implementação e o design detalhado permanecem pendentes.

## WEATHER-015 — Rain Screen FX

Efeito visual opcional de pós-processamento, sem bloquear toque/HUD. Intensidade vinculada à chuva, gotas de tamanhos variados, união, refração, escoamento influenciado pelo vento, secagem, redução sob abrigo e resposta a relâmpagos respeitando acessibilidade. Studio: ativação, densidade, tamanho, velocidade, refração, secagem e qualidade. Aceitação: regressão visual, transições chuva/seco, abrigo, toque, fallback sem shader, desempenho e memória em GPU e celulares reais; meta de 30 FPS no cenário de referência. Implementação pendente.
