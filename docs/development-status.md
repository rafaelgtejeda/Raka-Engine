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

## Continuidade — Road Infrastructure (2026-12-28)
- Base main `80cea608da92112922c524447bfe9f70fdd2d853` (PR #10): 11 workflows push concluídos com sucesso. Sem PRs/issues abertos no momento da consulta.
- Infraestrutura autorada de ruas, avenidas/estradas rasterizadas: buracos/lombadas com perfil cinemático, remendos/trincas, placas, faixa de pedestres e semáforos sincronizados no GeoWorld. Autoria JSON no Studio; exportação e prévia diagnóstica no Playground.
- Validação local: typecheck, 84 arquivos / 249 testes, builds Studio e Playground aprovados. Cenário browser ampliado, não executado localmente por ausência do Chromium.
- [Critérios e limitações](acceptance/road-infrastructure.md). Próximo passo: concluir evidência browser, depois representação visual viária, dados OSM e controlador de veículos/pedestres; não homologar integralmente apenas por CI verde.
