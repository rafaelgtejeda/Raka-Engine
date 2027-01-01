# RAKA Master Checklist

Baseline documental: 2026-12-27 — 0.1.0-alpha. Inventário inicial derivado do README, roadmap e critérios de aceitação, complementado por requisitos aprovados na conversa. Não é auditoria de código nem certificação. Estados individuais são provisórios até verificação de código e evidências.

Legenda: H homologado; I implementação reportada, homologação pendente; A parcial; F fundação; P planejado/pendente; U não confirmado. Alta (P0) = núcleo/qualidade; Média (P1, P2 ou P3) = integração, extensões ou ecossistema, respectivamente. Os grupos P1–P3 preservam a ordem técnica, não são níveis de urgência separados. Itens explicitamente não bloqueantes, como multidões, ficam em Média. Prioridade não define automaticamente bloqueio de release. Nenhum item H nesta baseline.

## Critérios de fechamento

Cada item exige escopo, código/API, testes aplicáveis, integração, documentação, evidência vinculada ao commit e validação em ambiente de referência quando aplicável. Registrar limitações, FPS, memória, segurança, acessibilidade, persistência e determinismo conforme o módulo. CI verde não basta. Usar 1/10 personagens como cenários iniciais; 100 personagens é backlog não bloqueante. Pacotes opcionais não são dependências obrigatórias do núcleo. Manter IDs estáveis e não apagar requisitos; atualizar status e evidências em cada entrega.

Aplicar a [política obrigatória](../AGENTS.md), o [gate profissional](acceptance/professional-quality.md) e a [matriz de integração](acceptance/system-interactions.md). Manter exclusivamente 2D/2.5D; altura Z e cálculos físicos não exigem renderização 3D.

Referências: [README](../README.md), [roadmap](roadmap.md), [release](release-1.0-acceptance.md), [qualificação](acceptance/raka-1.0-integrated-qualification.md), [água](acceptance/water-system.md), [tempestades](acceptance/storm-system.md).

## CORE

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| CORE-001 | Core Engine | Alta (P0) | A | [Relógio e eventos pós-tick](acceptance/core-event-consistency.md); demais contratos pendentes |
| CORE-002 | ECS | Alta (P0) | A | [Consultas esparsas, lifecycle e scheduler](acceptance/ecs-runtime-lifecycle.md); [integração P0](acceptance/integrated-p0-stability.md); jobs/stress pendentes |
| CORE-003 | Runtime fixed-step | Alta (P0) | A | [Precisão e limite do acumulador](acceptance/core-event-consistency.md); [lifecycle e scheduler](acceptance/integrated-p0-stability.md); recuperação explícita após erro crítico, pausa e stress pendentes |
| CORE-004 | Input | Alta (P0) | F | — |
| CORE-005 | Câmera | Alta (P0) | I | — |
| CORE-006 | Projeção isométrica | Alta (P0) | I | — |
| CORE-007 | Colisões | Alta (P0) | I | [Varredura por volume 2.5D](acceptance/grid-volume-collision.md); [sweep multinível](acceptance/level-body-collision.md), [corpos móveis/ECS](acceptance/dynamic-body-collision.md); resposta física, agentes viários e visual pendentes |
| CORE-008 | Física | Alta (P0) | A | [Ocupação e volume contínuo](acceptance/grid-volume-collision.md); [sweep relativo](acceptance/dynamic-body-collision.md); massa, forças, rotação e restrições pendentes |
| CORE-009 | Movimentação | Alta (P0) | I | [Runtime, volume e evacuação](acceptance/grid-volume-collision.md); [reservas dinâmicas/ECS](acceptance/dynamic-body-collision.md); agentes viários e validação humana pendentes |
| CORE-010 | Pathfinding | Alta (P0) | A | [A* ponderado e evacuação](acceptance/weighted-pathfinding.md); [ocupação por volume](acceptance/grid-volume-collision.md); [rota por volume multinível](acceptance/level-body-collision.md); [ocupação dinâmica A*](acceptance/dynamic-body-collision.md); trânsito, deadlock e stress pendentes |
| CORE-011 | Profundidade | Alta (P0) | A | — |
| CORE-012 | Cenas | Alta (P0) | A | Contrato v1, hidratação ECS e teste de integração; [aceitação](acceptance/scene-pipeline.md) |

## GFX

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| GFX-001 | Renderização 2D | Alta (P0) | I | — |
| GFX-002 | Renderização 2.5D | Alta (P0) | I | — |
| GFX-003 | PixiJS | Alta (P0) | I | — |
| GFX-004 | Sprites | Alta (P0) | F | — |
| GFX-005 | Animação esquelética | Alta (P0) | A | — |
| GFX-006 | IK | Alta (P0) | A | — |
| GFX-007 | Iluminação | Alta (P0) | A | — |
| GFX-008 | Sombras | Alta (P0) | A | — |
| GFX-009 | Oclusão | Alta (P0) | A | — |
| GFX-010 | Partículas | Alta (P0) | F | — |
| GFX-011 | Pós-processamento | Alta (P0) | F | — |
| GFX-012 | Atmosfera | Alta (P0) | F | — |
| GFX-013 | GPU | Alta (P0) | A | — |
| GFX-014 | Multidões (backlog, não bloqueia 1.0) | Média (P2) | A | — |
| GFX-016 | Materiais com iluminação fisicamente inspirada em 2D/2.5D | Alta (P0) | A | Parâmetros de pavimento; shader, mapas e validação pendentes |
| GFX-017 | Regressão visual e orçamento de frame | Alta (P0) | A | [Diagnóstico de câmera](acceptance/geoworld-profiler.md); baseline e hardware pendentes |

## GEO

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| GEO-001 | GeoWorld | Média (P1) | A | Projeto v1 exportável e reconstruído; [aceitação](acceptance/geoworld-project.md) |
| GEO-002 | World Generator | Média (P1) | A | — |
| GEO-003 | Overpass offline | Média (P1) | I | — |
| GEO-004 | GeoJSON | Média (P1) | I | — |
| GEO-005 | Projeção geográfica | Média (P1) | I | — |
| GEO-006 | Chunks | Média (P1) | I | Hidratação ECS de um chunk e navegação; [aceitação](acceptance/geoworld-project.md) |
| GEO-007 | Streaming | Média (P1) | P | — |
| GEO-008 | Cidade real | Média (P1) | P | — |
| GEO-009 | Terreno | Média (P1) | A | — |
| GEO-010 | Elevação | Média (P1) | A | — |
| GEO-011 | Rampas | Média (P1) | A | Grafo autorado, interpolação e [sweep por volume](acceptance/level-body-collision.md); agentes e visual 2.5D pendentes; [níveis](design/road-multilevel.md) |
| GEO-012 | Escadas | Média (P1) | P | — |
| GEO-013 | Pontes, viadutos e túneis | Média (P1) | A | Topologia por nível, [volume, rota e movimento](acceptance/level-body-collision.md), água/clima; drenagem, estruturas e visual 2.5D pendentes; [níveis](design/road-multilevel.md) |
| GEO-014 | Vegetação procedural | Média (P1) | I | [RAKA Biome](acceptance/biome-system.md); homologação pendente |
| GEO-015 | Interação com vegetação | Média (P1) | A | [RAKA Biome](acceptance/biome-system.md); homologação pendente |

## ROAD

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| ROAD-001 | Road System | Média (P1) | A | Infraestrutura autorada e consultas; faixas e visual final pendentes; [aceitação](acceptance/road-infrastructure.md) |
| ROAD-002 | Geração de ruas | Média (P1) | I | — |
| ROAD-003 | Perfis | Média (P1) | I | — |
| ROAD-004 | Materiais | Média (P1) | A | Albedo climático, detalhes projetados localizados e centro de cruzamento sem pintura; atlas, shader e validação visual pendentes |
| ROAD-005 | Clima de pavimento | Média (P1) | I | Condição mantida entre chunks; [aceitação](acceptance/geoworld-project.md) |
| ROAD-006 | Calçadas | Média (P1) | P | — |
| ROAD-007 | Bueiros | Média (P1) | A | Autoria v1, capacidade/obstrução, balanço e controle de falha no runtime água/clima; [aceitação](acceptance/road-drainage.md); rede, visual e hardware pendentes |
| ROAD-008 | Postes e iluminação pública brasileira | Média (P1) | A | Catálogo autorado 2.5D, validação de posição, circuitos, água/desastres/colisão, Studio e Playground; PR #13 mesclado, 273 testes/22 workflows e captura noturna diagnóstica; geração, rede elétrica, fotometria e visual/hardware pendentes; [design](design/brazilian-street-lighting.md) |
| ROAD-009 | Buracos | Média (P1) | A | Perfil cinemático e marca de superfície parcial; suspensão, retenção hidráulica e validação visual pendentes |
| ROAD-010 | Lombadas | Média (P1) | A | Perfil cinemático e bandas projetadas de acordo com comprimento; suspensão, colisão e validação visual pendentes |
| ROAD-011 | Trânsito | Média (P1) | A | [Faixas retas, filas, semáforos e retenção antes de saída bloqueada](acceptance/road-traffic-foundation.md); regras/rotas completas pendentes |
| ROAD-012 | Pedestres | Média (P1) | A | [Ocupação de travessia por snapshot externo](acceptance/road-traffic-foundation.md); agentes móveis, fase pedonal e visual pendentes |

## URBAN

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| URBAN-001 | Geração inteligente de casas, prédios, bairros e comunidades | Média (P1) | P | [Design urbano](design/urban-system.md) |
| URBAN-002 | Lotes, zoneamento, acessos, relevo e tipologias | Média (P1) | P | — |
| URBAN-003 | Fachadas, telhados, interiores opcionais e sprites 2D/2.5D | Média (P1) | P | — |
| URBAN-004 | Calçadas, vielas, escadas, redes de energia/água e serviços | Média (P1) | P | — |
| URBAN-005 | Ocupação, economia, navegação, danos e recuperação | Média (P1) | P | — |
| URBAN-006 | Studio, chunks, playground e qualidade visual | Média (P1) | P | — |

## VEH

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| VEH-001 | Classes de veículos: carros, motos, ônibus, caminhões, bicicletas, emergência | Média (P1) | F | [Catálogo configurável e seis classes de exemplo](acceptance/road-traffic-foundation.md); demais classes/serviços pendentes |
| VEH-002 | Tração, massa, freios, direção, suspensão, colisão e danos | Média (P1) | A | [Envelope cinemático, frenagem e volumes](acceptance/road-traffic-foundation.md); massa dinâmica, direção, suspensão/danos pendentes |
| VEH-003 | Sprites 2D/2.5D, luzes, animação e áudio | Média (P1) | F | [Visual diagnóstico 2.5D](acceptance/road-traffic-foundation.md); sprites, animação, áudio e luzes finais pendentes |
| VEH-004 | Topologia de faixas, rotas, cruzamentos e rotatórias | Média (P1) | A | [Faixas retas com reservas de cruzamento](acceptance/road-traffic-foundation.md); curvas, rotas e rotatórias pendentes |
| VEH-005 | Regras brasileiras: sinais, preferência, travessias e limites | Média (P1) | A | [PARE, semáforos, ocupação de travessia e limites](acceptance/road-traffic-foundation.md); regras regionais completas pendentes |
| VEH-006 | Filas, ultrapassagem, estacionamento e transporte público | Média (P1) | A | [Filas e headway](acceptance/road-traffic-foundation.md); ultrapassagem, estacionamento e transporte público pendentes |
| VEH-007 | Clima, água, buracos, lombadas, níveis, desastres | Média (P1) | A | [Clima, água, irregularidade e interdição](acceptance/road-traffic-foundation.md); transições multinível e danos pendentes |
| VEH-008 | IA, demanda urbana, emergência, LOD, playground e testes | Média (P1) | A | [Playground e testes](acceptance/road-traffic-foundation.md); IA de demanda, emergência, LOD, stress e hardware pendentes |

## PEOPLE

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| PEOPLE-001 | Identidade, aparência, idades, sprites e animação 2D/2.5D | Média (P1) | P | [Roadmap](roadmap.md) |
| PEOPLE-002 | Necessidades, emoções, saúde, comportamento e IA | Média (P1) | P | — |
| PEOPLE-003 | Rotinas, profissões, família, relações e comunicação | Média (P1) | P | — |
| PEOPLE-004 | Economia, ocupação, demografia e população | Média (P1) | P | — |
| PEOPLE-005 | Navegação, colisão, trânsito, clima, água, desastres e animais | Média (P1) | P | — |
| PEOPLE-006 | LOD, acessibilidade, persistência, playground e testes | Média (P1) | P | — |

## ANIMAL

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| ANIMAL-001 | Catálogo doméstico, rural, silvestre, aquático, aves, insetos e répteis | Média (P1) | P | [Roadmap](roadmap.md) |
| ANIMAL-002 | Sprites, animações, áudio e física 2D/2.5D | Média (P1) | P | — |
| ANIMAL-003 | IA, necessidades, saúde, reprodução e ciclo de vida | Média (P1) | P | — |
| ANIMAL-004 | Cadeia alimentar, migração, domesticação e criação | Média (P1) | P | — |
| ANIMAL-005 | Integração biomas, pessoas, água, clima, desastres, trânsito e economia | Média (P1) | P | — |
| ANIMAL-006 | LOD, persistência, playground e testes | Média (P1) | P | — |

## WEATHER

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| WEATHER-001 | Transições | Média (P1) | I | — |
| WEATHER-002 | Chuva | Média (P1) | I | — |
| WEATHER-003 | Vento e rajadas | Média (P1) | I | — |
| WEATHER-004 | Tempestades | Média (P1) | I | — |
| WEATHER-005 | Relâmpagos | Média (P1) | I | — |
| WEATHER-006 | Trovões espaciais | Média (P1) | I | — |
| WEATHER-007 | Intensidade | Média (P1) | I | — |
| WEATHER-008 | Molhamento | Média (P1) | I | — |
| WEATHER-009 | Acessibilidade de flashes | Média (P1) | I | — |
| WEATHER-010 | Efeitos elétricos | Média (P1) | P | — |
| WEATHER-011 | Vegetação | Média (P1) | I | [RAKA Biome](acceptance/biome-system.md); homologação pendente |
| WEATHER-012 | Neve | Média (P1) | U | — |
| WEATHER-013 | Granizo | Média (P1) | U | — |
| WEATHER-014 | Estações | Média (P1) | U | — |
| WEATHER-015 | Rain Screen FX: gotas na lente/tela, refração, escoamento, secagem, abrigo, flashes e qualidade configurável | Média (P1) | P | — |

## WATER

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| WATER-001 | Oceanos | Média (P1) | I | — |
| WATER-002 | Praias | Média (P1) | I | — |
| WATER-003 | Ondas | Média (P1) | I | — |
| WATER-004 | Marés | Média (P1) | I | — |
| WATER-005 | Rios | Média (P1) | I | — |
| WATER-006 | Lagos | Média (P1) | I | — |
| WATER-007 | Água urbana | Média (P1) | I | — |
| WATER-008 | Drenagem | Média (P1) | I | Drenos hidráulicos e infraestrutura viária integrada; [evidência parcial](acceptance/road-drainage.md) |
| WATER-009 | Infiltração | Média (P1) | I | — |
| WATER-010 | Evaporação | Média (P1) | I | — |
| WATER-011 | Transbordamento | Média (P1) | I | — |
| WATER-012 | Chuva | Média (P1) | I | — |
| WATER-013 | Shader WebGL2 | Média (P1) | I | — |
| WATER-014 | Toque | Média (P1) | I | — |
| WATER-015 | Pincel Studio | Média (P1) | I | — |
| WATER-016 | Fluidos avançados | Média (P1) | A | Hidráulica rasa conservativa; momento/ondas físicas 3D pendentes |
| WATER-017 | GeoWorld real | Média (P1) | A | Região autoral alinhada, clima compartilhado; DEM real e streaming pendentes |
| WATER-018 | Qualidade gráfica | Média (P1) | A | Ondas ajustáveis e upload por revisão; GPU/device real pendente |

## DISASTER

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| DISASTER-001 | Tsunami | Média (P2) | A | Pulso costeiro no solver raso; onda física 3D pendente |
| DISASTER-002 | Enchentes | Média (P2) | I | Chuva, entrada localizada, balanço e aderência |
| DISASTER-003 | Tornado | Média (P2) | A | Campo móvel de vento/dano; aerodinâmica avançada pendente |
| DISASTER-004 | Furacão | Média (P2) | A | Vento, chuva, surge e cadeia de inundação |
| DISASTER-005 | Terremoto | Média (P2) | A | Dano, tremor e cadeias; dinâmica estrutural pendente |
| DISASTER-006 | Vulcão e lava | Média (P2) | A | Lava normalizada, resfriamento e obstrução; reologia pendente |
| DISASTER-007 | Incêndio florestal | Média (P2) | I | Fogo, combustível, umidade e propagação |
| DISASTER-008 | Deslizamento | Média (P2) | A | Escombros conforme relevo; dinâmica granular pendente |
| DISASTER-009 | Seca | Média (P2) | A | Sumidouro contabilizado e calor; aquífero pendente |
| DISASTER-010 | Nevasca | Média (P2) | A | Gelo, frio e vento; acumulação de neve avançada pendente |
| DISASTER-011 | Granizo | Média (P2) | A | Gelo, dano e partículas |
| DISASTER-012 | Destruição | Média (P2) | A | Integridade e ruínas, sem fragmentos físicos |
| DISASTER-013 | Evacuação | Média (P2) | I | A* limitado e abrigos autorais |
| DISASTER-014 | Recuperação | Média (P2) | I | Limpeza e reparo explícitos em área segura |
| DISASTER-015 | Reações em cadeia | Média (P2) | A | Terremoto→tsunami/deslizamento; furacão→enchente |
| DISASTER-016 | Intensidade e frequência | Média (P2) | A | Intensidade e roteiros; frequência probabilística pendente |
| DISASTER-017 | Área e duração | Média (P2) | I | Raio, duração e atraso |
| DISASTER-018 | Gatilhos por scripts | Média (P2) | I | API e plano JSON do Studio |
| DISASTER-019 | Orçamento de simulação | Média (P2) | I | Orçamentos de ticks/células/eventos/rotas/partículas |

## GAME

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| GAME-001 | Inventário | Média (P1) | F | — |
| GAME-002 | Crafting | Média (P1) | F | — |
| GAME-003 | Economia | Média (P1) | F | — |
| GAME-004 | Construção | Média (P1) | F | — |
| GAME-005 | Quests | Média (P1) | F | — |
| GAME-006 | Diálogo | Média (P1) | F | — |
| GAME-007 | Relacionamentos | Média (P1) | F | — |
| GAME-008 | IA | Média (P1) | F | — |
| GAME-009 | NPCs | Média (P1) | F | — |
| GAME-010 | Save | Média (P1) | F | — |
| GAME-011 | Multiplayer | Média (P1) | F | — |

## PLAY

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| PLAY-001 | 14 modelos por turnos | Média (P2) | I | — |
| PLAY-002 | Pipa | Média (P2) | I | — |
| PLAY-003 | Carrinho de rolimã | Média (P2) | I | — |
| PLAY-004 | Replay | Média (P2) | I | — |
| PLAY-005 | Persistência | Média (P2) | I | — |
| PLAY-006 | Exportação Studio | Média (P2) | I | — |
| PLAY-007 | Física contínua | Média (P2) | P | — |
| PLAY-008 | Sprites | Média (P2) | P | — |
| PLAY-009 | Áudio | Média (P2) | P | — |
| PLAY-010 | Integração em cena | Média (P2) | P | — |
| PLAY-011 | Gamepad | Média (P2) | P | — |
| PLAY-012 | Variantes regionais | Média (P2) | P | — |

## SPORT

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| SPORT-001 | Futebol | Média (P2) | P | — |
| SPORT-002 | Basquete | Média (P2) | P | — |
| SPORT-003 | Vôlei | Média (P2) | P | — |
| SPORT-004 | Corrida | Média (P2) | P | — |
| SPORT-005 | Skate | Média (P2) | P | — |
| SPORT-006 | Física | Média (P2) | P | — |
| SPORT-007 | Regras | Média (P2) | P | — |
| SPORT-008 | Placar | Média (P2) | P | — |
| SPORT-009 | IA | Média (P2) | P | — |

## CULT

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| CULT-001 | Culinária regional | Média (P2) | P | — |
| CULT-002 | Ingredientes e receitas | Média (P2) | P | — |
| CULT-003 | Preparo | Média (P2) | P | — |
| CULT-004 | Patrimônio cultural | Média (P2) | P | — |
| CULT-005 | Patrimônio religioso | Média (P2) | P | — |
| CULT-006 | Celebrações | Média (P2) | P | — |
| CULT-007 | Procissões | Média (P2) | P | — |
| CULT-008 | Calendário | Média (P2) | P | — |
| CULT-009 | Folclore | Média (P2) | P | — |
| CULT-010 | Lendas | Média (P2) | P | — |

## STORY

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| STORY-001 | Story Editor | Média (P2) | P | — |
| STORY-002 | Roteiros | Média (P2) | P | — |
| STORY-003 | Cinematics | Média (P2) | P | — |
| STORY-004 | Câmera cinematográfica | Média (P2) | P | — |
| STORY-005 | Suspense | Média (P2) | P | — |
| STORY-006 | Eventos paranormais | Média (P2) | P | — |
| STORY-007 | Pistas | Média (P2) | P | — |
| STORY-008 | Horror Toolkit | Média (P2) | P | — |
| STORY-009 | Áudio espacial | Média (P2) | P | — |
| STORY-010 | Mixagem | Média (P2) | P | — |
| STORY-011 | Trilha adaptativa | Média (P2) | P | — |

## TOOLS

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| TOOLS-001 | Studio | Média (P1) | A | — |
| TOOLS-002 | Player | Média (P1) | A | [SceneSession](acceptance/scene-pipeline.md) e [GeoWorldSession](acceptance/geoworld-project.md) v1 |
| TOOLS-003 | Playground | Média (P1) | I | — |
| TOOLS-004 | Editor de mapas | Média (P1) | A | — |
| TOOLS-005 | Editor de terrenos | Média (P1) | A | — |
| TOOLS-006 | Editor de vegetação | Média (P1) | A | [RAKA Biome](acceptance/biome-system.md); homologação pendente |
| TOOLS-007 | Editor de personagens | Média (P1) | U | — |
| TOOLS-008 | Editor de animações | Média (P1) | U | — |
| TOOLS-009 | Editor de cenas | Média (P1) | P | — |
| TOOLS-010 | SDK público | Média (P1) | A | — |
| TOOLS-011 | React | Média (P1) | P | — |
| TOOLS-012 | React Native | Média (P1) | P | — |
| TOOLS-013 | Flutter | Média (P1) | P | — |

## ECO

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| ECO-001 | Hub | Média (P3) | P | — |
| ECO-002 | Cloud | Média (P3) | P | — |
| ECO-003 | Marketplace | Média (P3) | P | — |
| ECO-004 | Analytics | Média (P3) | P | — |
| ECO-005 | Ads | Média (P3) | P | — |
| ECO-006 | Distribuição | Média (P3) | P | — |
| ECO-007 | Licenças | Média (P3) | P | — |

## QA

| ID | Requisito | Prioridade | Estado | Evidência de homologação |
|---|---|---|---|---|
| QA-001 | Testes unitários | Alta (P0) | I | [330/330 CI do PR #21](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52908909472); [46 cenários locais focados do volume](acceptance/grid-volume-collision.md); CI deste recorte pendente |
| QA-002 | GitHub Actions | Alta (P0) | I | [Incidente histórico](acceptance/ci-blockage-runtime-lifecycle.md); PR #21 22/22 workflows success, CI do volume pendente |
| QA-003 | Browser | Alta (P0) | I | [10/10 smoke no recorte anterior](acceptance/ci-blockage-runtime-lifecycle.md); [regressão de mundo e desastre PR #21](acceptance/integrated-p0-stability.md); comparativo ponto/volume pendente de CI |
| QA-004 | Integração | Alta (P0) | A | Testes FixedStepClock/ECS, [pipeline de cena v1](acceptance/scene-pipeline.md) e [eventos após tick integrado](acceptance/core-event-consistency.md) |
| QA-005 | Regressão visual | Alta (P0) | A | [Comparação intra-run de câmera](acceptance/geoworld-profiler.md); baseline entre versões pendente |
| QA-006 | Desempenho | Alta (P0) | A | [FrameProbe](acceptance/geoworld-profiler.md), exportação CPU/rAF; GPU, memória completa e dispositivos pendentes |
| QA-007 | GPU real | Alta (P0) | P | — |
| QA-008 | Android real | Alta (P0) | P | — |
| QA-009 | iOS real | Alta (P0) | P | — |
| QA-010 | 30 FPS em cenários de referência | Alta (P0) | P | — |
| QA-011 | Homologação 1.0 | Alta (P0) | P | — |

Total inicial: 188 requisitos. Total atualizado: 217 requisitos. Nenhum H. Histórico preservado (PRs #11–13 e incrementos posteriores). Estados são parciais e não homologados. Consulte também o [catálogo v2 de 113 sistemas e rastreabilidade](systems-v2-checklist.md): IDs históricos não são substituídos nem somados como sistemas distintos.

## Disaster System — primeira integração implementada

Módulo opcional, integrado a clima, água, terreno, estradas, física, construções e NPCs. Simulação determinística quando aplicável, limites de carga, acessibilidade e testes de propagação, impacto e recuperação. Veja [design](design/disaster-system.md) e [aceitação](acceptance/disaster-system.md). Modelos iniciais de gameplay; homologação integral e hardware real ainda pendentes.

## WEATHER-015 — Rain Screen FX

Efeito visual opcional de pós-processamento, sem bloquear toque/HUD. Intensidade vinculada à chuva, gotas de tamanhos variados, união, refração, escoamento influenciado pelo vento, secagem, redução sob abrigo e resposta a relâmpagos respeitando acessibilidade. Studio: ativação, densidade, tamanho, velocidade, refração, secagem e qualidade. Aceitação: regressão visual, transições chuva/seco, abrigo, toque, fallback sem shader, desempenho e memória em GPU e celulares reais; meta de 30 FPS no cenário de referência. Implementação pendente.
