# Integração P0 — ECS, Runtime, A*, colisão e evacuação

2026-12-31. IDs: FND01, FND02, FND04, GAM05, SOC02, SOC13, TLS17 / CORE-002/003/007/008/009/010 e QA. Sem mudança de renderer 2D/2.5D.

## Base e decisão
- main `8c0ecfa3fe0b89a451aef3a46344201918b67622`; linhas #17/#18 (head `ab47b942b55a492892a00797f84e39dfe198592d`) e #19/#20 (head `f22009d584f544d8aa9d2ad5d2e31f1a34da2ee4`). Composição Git com ambos os pais, mantendo a main intacta.
- #19 mantinha runtime rodando após erro; #17 exigia parada e reinício explícito. Adota-se fail-closed, pois sistemas críticos podem ter modificado parcialmente o ECS. Nenhum rollback automático. Chamadas start repetidas enquanto rodando preservam acumulador; stop completa o snapshot corrente, descarta backlog; start após stop dentro do mesmo tick é erro; restart fora do tick após correção é permitido. Testes anteriores de recuperação adaptados para verificar também que não há avanço enquanto parado. Registradores antigos não removem sistema novo; prioridades crescentes, desempate por ordem de registro.
- Player não emite amostra parcial quando render para diretamente o runtime; nenhuma nova solicitação de frame. Observer não é fonte de estado. Adicionado teste de stop no render e restart, e teste de tentativa de restart pelo sistema final do snapshot.
- A* ponderado lê custos de SurfaceImpact (água, desastres, vias, vegetação); movimento usa varredura contínua sobre a mesma consulta de bloqueio. Uma célula inicial que se tornou perigosa pode ser abandonada, mas células perigosas novas permanecem proibidas. Não há segunda simulação. Testes de corredor alternativo, destino dos seis agentes e novas interdições foram mantidos em conjunto.

## Evidência
- Push CI da main 8c0ecfa consultado: 22 execuções success, 11 nomes distintos. #19: 11/11 success. #20: 11/11 success; [Quality #256](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52668817982/job/162994795829) confirma 313 testes, 94 arquivos, typecheck, builds Studio e Playground. [World browser](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52668817933), [Disaster browser](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52668817959). #17 e #18 tiveram falhas sem execução no incidente histórico, não são evidência do estado atual.
- Composição: 33/33 cenários focados (ECS, Runtime, Player, A*, integração hidráulica e desastres) executados em Node 24.24.0 Linux sandbox, importação TypeScript nativa e adaptador temporário Node/assert das asserções Vitest. Inclui todos os testes modificados ou introduzidos por este recorte de composição, exceto suites inalteradas de varredura e movimento presentes no #20. Não é execução Vitest, typecheck, build, benchmark ou teste de navegador completo.
- Reproduzir no repositório com `npm install`, `npm run typecheck`, `npm test`, `npm run build -w @raka/studio`, `npm run build -w @raka/playground`; browsers via workflows existentes. Não relaxar gates.

| Gate | Estado da composição |
|---|---|
| E0 | Recorte localizado e contrato, dependências e limites definidos |
| E1 | Composição e revisão de conflitos, APIs e compatibilidade documentadas |
| E2 | 33 cenários focados passaram; Vitest e typecheck completos pendentes do CI deste head |
| E3 | Corredor inundado, seis cidadãos, bloqueio dinâmico e lifecycle passaram no harness; navegador da composição pendente |
| E4 | Não há arte nova; regressão visual/comportamental no Playground da composição pendente, preservar exemplos e controlar versões |
| E5 | Microbenchmarks históricos de ECS e A* não são FPS; aparelho, GPU, stress, memória e orçamento de frame pendentes |
| E6 | Não homologado |

Limites: algoritmo de ponto, não colisor de volume; risco/custo de gameplay, não modelo de segurança humana. Sem separação por nível, colisão entre agentes, suspensão, jobs, persistência transacional ou hardware físico. Próximos: validar esta composição no CI, revisão humana, volumes, integração multinível e tráfego conforme P0/P1. Não declarar CI verde como homologação integral.
