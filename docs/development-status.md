# RAKA — ponto de continuidade

Data: 2026-12-27. Prioridade atual: concluir P0 antes de ampliar escopo.

## Verificado nesta etapa
- Core: FixedStepClock possui validação de parâmetros, limite de backlog e reset; revisar precisão de ponto flutuante e testes de regressão.
- ECS: criação, destruição, componentes e consultas presentes; scheduler não confirmado.
- Isometric: projeção e inversa no plano presentes; integração de altura e origem ainda requer evidência.
- Nenhum destes itens foi homologado nesta etapa. Não houve execução de testes nem alteração de runtime.

## Próxima tarefa
1. Localizar testes existentes de Core/ECS/Isometric e revisar cobertura.
2. Corrigir falhas comprovadas, adicionar regressões e executar typecheck/testes/builds.
3. Verificar integração Studio → Player → Playground e cenários de referência com 1/10 personagens.
4. Registrar commit, ambiente, resultados e limitações por requisito antes de mudar estado para H em [Master Checklist](master-checklist.md).

## Continuidade
Atualizar este arquivo ao encerrar cada etapa; registrar último commit funcional, testes, falhas e próximo passo. Preservar 100 personagens como backlog não bloqueante. Rain Screen FX (WEATHER-015) permanece pendente. Disaster tem primeira integração implementada; permanece pendente a homologação integral, incluindo hardware real.

## Atualização — regressões Core
- Commit funcional de testes: `546d89c714b8c22606ef00081c6d82c9924d35ae`.
- Adicionado `packages/core/src/fixed-step-clock.test.ts` com seis testes.
- Consulta de workflows push ainda sem resultados; não executados localmente.
- Próximo passo: verificar CI deste commit, corrigir falhas se houver e registrar evidências antes de homologar CORE-001/003. Depois revisar ECS.

## Evidência CI — Core
- Commit `546d89c714b8c22606ef00081c6d82c9924d35ae`: sete workflows concluídos com sucesso.
- RAKA Quality #190: https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52064112447/job/160983662301
- Logs confirmam 6 testes FixedStepClock, 71 arquivos e 165 testes aprovados; typecheck e builds Studio/Playground aprovados.
- Homologação unitária do relógio confirmada; integração do runtime e desempenho real ainda pendentes. Próxima etapa: ECS.

## Continuidade — cena v1 e prioridades (2026-12-27)
- Base verificada: main `5357cb836ab961631303541a8a9207c3d6efb64d`, sete workflows push com conclusão success; [Quality](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52065531560).
- Próxima entrega P0: contrato compartilhado de cena, exportação em arquivo no Studio, hidratação Player/ECS, prévia isométrica com seleção e limites em Playground. Critérios: [scene pipeline](acceptance/scene-pipeline.md).
- Prioridades do checklist: Alta P0; Média P1/P2/P3, preservando a ordem técnica. Multidões continuam não bloqueantes.
- Validação local: typecheck aprovado, 75 arquivos/185 testes aprovados (17 novos), builds do Studio e Playground aprovados. Navegador local indisponível (binário Chromium ausente); workflow de cena deve produzir evidências independentes.
- Próximos passos: validar CI e capturas; avançar com entidades jogáveis, colisão e integração de cenário geográfico no mesmo contrato sem misturar dados de teste sintéticos com dados reais. Não declarar requisitos H apenas por CI verde.

## Continuidade — projeto GeoWorld v1 (2026-12-27)
- Base main `fea1b2272bc5ffd7a1d969f84cdd1bac3e917d91` (PR #6): oito workflows push pós-merge aprovados, Quality confirma 185/185 testes; [evidências da cena](https://github.com/rafaelgtejeda/Raka-Engine/pull/6).
- Entrega Média/P1: projeto GeoWorld v1 exportado/reaberto no Studio, hidratação Player/ECS de um chunk, navegação isométrica e condições climáticas globais preservadas entre chunks. [Critérios](acceptance/geoworld-project.md).
- Validação local: typecheck, 77 arquivos/204 testes (19 novos) e builds aprovados. Workflow de navegador produz evidências independentes.
- Limites: projeto offline de autoria, não save climático; grade diagnóstica, não malha de terreno; nenhum dado real coletado ou distribuído. Próximos passos: terreno/altimetria, personagem/colisão geográfica, persistência de edição e estado climático, streaming físico e dispositivos reais.

## Continuidade — recuperação Road 2D/2.5D e checklist (2026-12-28)
- Base main: `36b263a7ae8bca29607f7ecba2a528fa2dcacd94`. PR #11 (`d18dc57a6b1b82c46c576f77333157dfdc5d542f`) contém infraestrutura e topologia por nível, mas é conflitante com a política vigente e inclui renderer 3D não autorizado. Seus workflows históricos concluíram success; não são evidência da nova composição.
- Entrega proposta: transferir apenas arquivos de infraestrutura, materiais e consultas compatíveis com 2D/2.5D, preservando AGENTS.md da main, sem renderer, smoke test ou workflow 3D. Checklist registra novos sistemas URBAN, VEH, PEOPLE e ANIMAL como planejados, e recursos de vias como parciais.
- [Matriz inicial](acceptance/system-interactions.md). CI da composição e visual/hardware pendentes. Checkout local bloqueado por DNS; nenhum teste local novo executado. Próxima etapa: confirmar CI, validar Playground e corrigir integração visual de pavimento, lombadas e cruzamentos; depois agentes de trânsito/postes e geração urbana.

## Continuidade — Pavimento isométrico e marcas de pista
- Incremento ao PR #12: detalhes de superfície 2D/2.5D projetados antes da água, sem substituir albedo por cor de semáforo/faixa. Conectividade global evita desenhar linhas em interseções, curvas e terminações, e a fase do tracejado não reinicia em chunks. Bump usa footprint autorado. Indicadores de sinal são diagnósticos.
- Regressões adicionadas (5 artwork + 1 GeoWorld), cenário browser verifica zero linha central em junções e presença de detalhes. CI deste incremento, inspeção das capturas e orçamento em GPU real pendentes. Geometria real de faixa, atlas, iluminação, suspensão e postes ainda não implementados.
- Teste local isolado: 5/5 cenários de artwork executados via Node 24 com import adaptado da função de hash e assert shim; não substitui Vitest, typecheck, build ou teste do navegador. A CI Quality push da base anterior foi aprovada (https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52327926026); não se aplica automaticamente ao novo commit.

## Continuidade — base viária e iluminação pública
- PR #12 mesclado em main (`df5e3005d2224e9b3ec5e0b3fab5c07971959768`), head `96e55c6d89561dda611ecb8678ab0118ad011c89`: 22/22 workflows push/PR, 89 arquivos e 268 testes, typecheck/builds. [Quality](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52328900871) e [GeoWorld browser](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52328900898). Artefato inspecionado: 71 detalhes, 0 linhas centrais em junções, sem erros; captura mostra grade raster e símbolos pequenos, qualidade profissional ainda não atingida. Sem homologação integral.
- ROAD-008: primeira infraestrutura autorada de postes, modelos ilustrativos 2.5D, validação viária e multinível, circuito/hora, integração com água/desastres/vegetação/colisão, Studio/Playground e limite de luzes. Testes e browser ampliados; CI desta entrega e inspeção visual pendentes. Não é padrão normativo nem rede elétrica real. Próximo: calçadas e lotes, geração de postes baseada em espaços verificados, geometria contínua de faixas e tráfego.

- Validação local isolada: 4/4 cenários world, incluindo importação/exportação e validação real da rede, executados com Node 24 (transform-types, ajuste de extensões e assert shim). Não substitui Vitest completo, typecheck, build ou browser CI.


## Continuidade — postes confirmados e drenagem viária (2026-12-29)
- PR #13, head `55b41b2ffd6804bf26cf96b9a31ac31986eca450`: [Quality push](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52434708444) (273 testes/90 arquivos/typecheck/builds), [GeoWorld browser](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52434708457) e [artefato](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52434708457/artifacts/18109205504). 22/22 workflows push/PR concluídos. Captura noturna inspecionada: 2 postes e 2 luzes, sem erro; grade/sprites/luzes ilustrativos. Merge `70ecb1cc6c176e9c5a38c85c4457dea4c6775822`; não homologado.
- Snapshot completo do head #13 reconstruído e verificado por hash Git de cada um dos 345 blobs antes de modificar. Drenagem ROAD-007/URB10 implementada parcialmente: autoria, capacidade, obstrução, estado operacional e balanço hidráulico compartilhado com clima/desastre/pavimento; [aceitação](acceptance/road-drainage.md).
- Local: Node 24.24.0, typecheck, 282/282 testes em 90 arquivos (9 novos), builds Studio e Playground. Chromium local não possui o binário; browser CI e captura deste recorte pendentes. Hardware real não medido.
- [Catálogo v2](systems-v2-checklist.md) reconcilia os 113 sistemas planejados com os requisitos antigos sem descartar IDs. Prioridade alta: regressão visual, instrumentação de desempenho e integração do núcleo. Continuidade viária: calçadas, faixas direcionais e tráfego, lotes e geração urbana.


## Continuidade — diagnóstico de desempenho P0 (2026-12-29)
- PR #14 confirmado e mesclado (`2fe7cefe9c5f6de726f1515b74dae00981f271ca`): 22/22 workflows, 282 testes/90 arquivos e builds; browser confirma capacidade de 15 L/s, 0,900 m³ drenados e balanço 1,7167e-11 m³. Captura diagnóstica inspecionada. [Evidência](acceptance/road-drainage.md).
- GFX-017/QA-005/QA-006/TLS11: FrameStats circular, FrameProbe, observer opcional Player e diagnóstico GeoWorld com movimento de câmera real, amostra/warmup, percentis p50/p95/p99, CPU, FPS estimado, dimensões, seed, versão e exportação. Comparação de pixels antes/durante/depois no browser, sem simular time climático durante diagnóstico.
- Local Node 24.24.0: typecheck, 289 testes/91 arquivos (7 novos) e builds Studio/Playground aprovados. Browser CI e inspeção deste recorte pendentes. GPU/hardware de referência, baseline visual e stress integrado não comprovados. [Aceitação](acceptance/geoworld-profiler.md).

## Continuidade — consistência de core e eventos (2026-12-29)

- PR #15 Quality: 289 testes e dois workflows de GeoWorld browser confirmados; captura do profiler inspecionada. [Métricas exatas e limites](acceptance/geoworld-profiler.md). Sem homologação de desempenho.
- FND01/FND03: corrigido passo decimal, proteção de backlog, entrega isolada em ordem determinística e notificações de desastre após o tick integrado. Erro de observador diagnosticado sem interromper a simulação já concluída. [Aceitação](acceptance/core-event-consistency.md).
- E2/E3 local: 296 testes/92 arquivos (7 novos) e typecheck aprovados. E6 pendente. Não alterar a direção 2D/2.5D.
- PR #15 integrado à main em `e3b9f01411580e30836556b7827ef7406c3d252e`, head `ebb3a028b39b0c4beed4a386abfc17005b0bbfa0`: 22/22 workflows push/PR concluídos com sucesso. Builds Studio e Playground também aprovados localmente no recorte de core/eventos.


## Continuidade — integração P0 de quatro PRs (2026-12-31)
- main `8c0ecfa3fe0b89a451aef3a46344201918b67622`: Actions voltou a executar (22 execuções push concluídas success, 11 workflows distintos consultados); PR #19: 11/11 push success; PR #20: 11/11 push success, [Quality](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52668817982) confirma 313 testes em 94 arquivos, typecheck e builds.
- #17/#18 (ECS/scheduler e A* ponderado) divergem de #19/#20 (lifecycle/colisão); compor com ambos os pais, sem sobrescrever main, desativar gates ou descartar histórico. Decisão: falhas críticas interrompem Runtime e Player; nova partida exige start explícito, sem rollback de componentes. Dois testes adicionais de restart durante passo e stop durante render; casos de falha do #19 reforçados para a política de retomada.
- 33 cenários locais focados passaram usando Node 24 e adaptador de assertions; não substitui Vitest, typecheck, build ou browser. Evidência: [integração P0](acceptance/integrated-p0-stability.md). Próximo: CI do merge candidato, revisão, E4/E5 em dispositivos físicos; depois volumes/níveis e vias contínuas. Nenhum E6.

## Continuidade — volume físico com altura (2026-12-31)
- PR #21 `ccd07166487884f9877213a6fa264ffd030f5fe4`: 22/22 workflows push/PR concluídos success (330 testes/95 arquivos); main preservada. Water Browser validado.
- Recorte FND04/GAM05: [colisão por volume, altura e ocupação compartilhada](acceptance/grid-volume-collision.md), API de movimento atômico, cidadão métrico opcional integrado a água/vias/vegetação/desastres, diagnóstico de ponto versus volume no Playground. 13 casos novos; 46 cenários focados locais aprovados via Node/assert, não Vitest. Microbenchmark descrito; CI próprio e inspeção pendentes.
- Próximo: integrar níveis/portais do grafo viário, colisores móveis e stress/hardware. Sem E6. Manter 2D/2.5D.

## 2026-12-31 — FND04/GAM05/URB03: colisão contínua por nível

- Base PR #22, head `9e833e8549721286fa3433d29b098a8ffefd7b00`: 343 testes, 22/22 workflows aprovados.
- [Novo recorte](acceptance/level-body-collision.md): sweep métrico de tabuleiro inclinado + filtros de largura/teto/sentido; mesma consulta no grafo e no movimento GeoWorld. Painel de diagnóstico e regressão browser. 11 novos testes, 52 casos focados Node/assert aprovados; 20.000 sweeps/lote, mediana 17,28 ms. CI próprio, evidência browser, agentes ECS, portais, oclusão e hardware pendentes.

## 2026-12-31 — FND04: colisão entre entidades móveis

- Base PR #23 head `e42a5e343c09f822467b979591458a0ca2129488`: 354 testes, 22/22 workflows aprovados.
- [Colisão dinâmica](acceptance/dynamic-body-collision.md): varredura relativa, reservas por tick, índice limitado, ECS, A* e fila de evacuação; Playground crossing/stacked e contagem do interior. 17 novos testes, 84 focados Node/assert aprovados, typecheck dos módulos centrais aprovado. Benchmark esparso 32/100/256 corpos: 0,065/0,198/0,544 ms por tick. CI próprio, oclusão, trânsito, interiores, hardware, deadlock e aceitação humana pendentes.

## 2026-12-31 — fundação de veículos e trânsito
- PR #24 head `14253c88ed90bcced9e9f640ee39dea9ac26f03c`: 371 testes; 22/22 workflows concluídos success. Main preservada.
- [Fundação de trânsito](acceptance/road-traffic-foundation.md): catálogo de seis classes, ECS, faixas retas, limites, reservas, sinais, filas, travessia por snapshot, clima/água/interdição e playground. 11 novos testes; 382/382 Vitest locais, 105 arquivos, typecheck e build Playground aprovados. Microbenchmark sintético de quatro veículos + água/clima: 0,050 ms/tick. Chromium local indisponível; workflow CI e visual pendentes ao commit.
- Próximo: trajetórias de curvas e transições no grafo, reserva conjunta com pedestres móveis, rotas/replanejamento e visual final. Continuar 2D/2.5D, sem H.
- Inspeção do primeiro commit da branch (382/382 Vitest e World Browser): verificadas parada, retomada, 4 chegadas e 0 erros. Corrigido artefato de oclusão por piso no cenário plano via camada opt-in e viewport móvel; teste adicional e novos workflows necessários. Sem homologação visual final.

## 2027-01-01 — saída de cruzamento bloqueada na PR #25

- A revisão `ec3befbd` encerrou 22/22 execuções com sucesso. A auditoria reproduziu duas falhas de entrada com interdição e alagamento.
- [ROAD-011 / VEH-004 / VEH-007](acceptance/road-traffic-foundation.md) agora verificam espaço para o veículo inteiro antes da entrada. Cinco novas regressões, 388/388 testes locais, typecheck, ambos os builds e cenário Chromium aprovados. A validação de tráfego continua parcial.
