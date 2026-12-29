# CORE-002/003 / FND01/02 — ECS esparso e ciclo de vida Runtime/Player

29/12/2026 — recorte P0. Mantém o renderer existente e a autoridade do estado no ECS, sem paralelismo implícito.

## Contratos e mudanças

- World.create usa IDs monotônicos, sem reutilização; tamanho e presença por isAlive/has. remove descarta somente o componente solicitado (inclusive valor undefined), destroy remove todos os componentes e é idempotente. Stores vazios são liberados. Query é um snapshot destacado ordenado por ID de criação, mesmo quando componentes foram anexados em outra ordem. Query sem chave continua retornando todas as entidades vivas; chave ausente retorna vazio. Snapshot pode ficar desatualizado após mutações; verificar isAlive/has se necessário.
- Query com chaves percorre a store menos populada, verifica interseção por Map e ordena o resultado: O(K*Nmin + R log R) para K chaves, menor store Nmin e R resultados (custos esperados de Map). Preserva ordem anterior, evita examinar o mundo inteiro em consultas esparsas. Não é ECS archetype/SoA ou índice espacial.
- Runtime({step,maxSteps,maxSystems}) opcional; defaults 60 Hz, 5 passos/frame, 4096 sistemas. addSystem(fn,priority=0) ordena por número crescente e, em empate, registro; mesmo fn/prioridade é deduplicado, outra prioridade rejeitada. A fila ordenada só é reconstruída quando registros mudam. Snapshot dos sistemas vale até o fim do passo; inscrições/remoções durante execução passam a valer no próximo passo. Dispose antigo não remove registro novo.
- start é idempotente enquanto rodando (não perde acumulador); stop termina o snapshot do passo atual e descarta backlog, sem executar passos adicionais. Reinício em meio a tick após stop e tick reentrante são rejeitados. Erro de sistema crítico interrompe runtime e propaga para o host; não há rollback de escritas já realizadas. Não confundir com observadores pós-tick isoláveis.
- Player não renderiza nem agenda callbacks antigos quando runtime/player para no update; falhas críticas limpam loop e permitem retomada explícita após correção. Observador de frame alterado durante update/render não recebe amostra parcial. Não cria uma segunda simulação.
- Exemplo: registe sistemas físicos com prioridade -20, navegação -10, IA 0 e consultas derivadas 10 conforme dependências reais de cada jogo. São valores ilustrativos, não uma nova ordem global imposta. Domínios que já usam sessões manuais não são automaticamente migrados.

## Validação

- 3 regressões ECS (inclusive 10000 entidades, ordem de consulta e remoção), 4 Runtime (ordem, mutação de inscrições, limites, stop e falha), 3 Player (stop no update, erro/retomada, observador alterado). As integrações preexistentes de cena e GeoWorld continuam a usar o mesmo Runtime.
- Local: Node 24.24.0, typecheck, 306 testes em 92 arquivos e builds Studio/Playground passaram. CI e browser deste head pendentes.
- Microbenchmark reproduzível: `node scripts/benchmark-ecs.mjs` no Node 24; Linux x64 sandbox, paralelismo lógico 9, 10000 entidades, 200 consultas por lote, 7 lotes alternados depois de warmup. Compara algoritmo de referência anterior (scan Set e Maps equivalentes) com implementação nova, verificando igualdade dos resultados.

| Caso | Correspondências | Mediana referência, ms/consulta | Mediana nova, ms/consulta |
|---|---:|---:|---:|
| Esparso (2%) | 200 | 0,7846 | 0,0136 |
| Denso (100%) | 10000 | 0,7689 | 0,3990 |

Variação observada: esparso novo 0,0070–0,0256 ms; denso novo 0,3858–1,0830 ms. Mediana de médias por lote, não p95 de frame. A referência foi reproduzida no script, não é outro build/versão rodando um jogo. Sem garantia de aceleração geral; resultados dependem de distribuição, ordem das chaves, JIT e hardware. Não mede heap, GPU, tráfego real ou bateria.

## Gates

E0/E1: escopo e contratos explícitos, arquitetura 2D/2.5D preservada. E2/E3: evidência local acima e integrações existentes; confirmar CI. E4: sem nova aparência; browser regressão existente obrigatório. E5: microbenchmark parcial sem qualificação física. E6: pendente; jobs, fases/contratos transversais, save/replay, streaming, testes longos e orçamento em dispositivo físico.

## Bloqueio externo de CI

PR #17 head `45e08c0117531e34c8c1b4da76a6e456193d7c82`: 22/22 workflows push/PR concluíram failure sem etapas ou logs. Um único rerun de Quality também falhou antes de executar etapas. [Anotação oficial do GitHub — Quality, tentativa 2](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566236057): jobs não iniciados devido a pagamento recente falho ou limite de gastos a ajustar (Billing & plans). Não é evidência de regressão de código, nem aprovação. PR #17 não mesclado. Nenhum ajuste financeiro realizado.
