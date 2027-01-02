# Incidente de CI e estabilidade do runtime — 2026-12-29
Base: main `8c0ecfa3fe0b89a451aef3a46344201918b67622`. Responsável pela execução: manutenção RAKA. Escopo: QA-001/002/003/004, FND01, FND03, TLS16/17. Prioridade alta (bloqueador de CI).

## Incidente
A API retornou 11/11 workflows push concluídos com failure, apesar da mensagem histórica do merge mencionar 22/22. Primeiros jobs: steps vazios e logs 404 BlobNotFound. Reexecução dos 11 aceita pela API, tentativa 2 também failure, todos com runner vazio e steps vazios, duração de 6–8 s. A anotação na [execução Quality (tentativa 2)](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150315) informa que o job não iniciou por falha de pagamento recente **ou** limite de gastos. A condição exata na conta ainda não foi verificada. Não tratar como falha de teste de código nem alterar cobrança automaticamente.

| Workflow | Execução | Job tentativa 2 | Resultado |
|---|---|---|---|
| Quality | [248](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150315) | 162961661144 | Bloqueado antes da execução |
| GeoWorld Studio | [80](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150554) | 162961667366 | Failure sem steps/runner |
| Storm | [72](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150075) | 162961671957 | Failure sem steps/runner |
| Skeletal | [137](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150180) | 162961666597 | Failure sem steps/runner |
| Scene | [55](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150268) | 162961673911 | Failure sem steps/runner |
| Brazilian Play | [75](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150209) | 162961677041 | Failure sem steps/runner |
| Water | [69](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150078) | 162961682360 | Failure sem steps/runner |
| World | [83](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150272) | 162961686109 | Failure sem steps/runner |
| Biome | [39](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150131) | 162961690860 | Failure sem steps/runner |
| Disaster | [44](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150091) | 162961697529 | Failure sem steps/runner |
| GeoWorld Project | [52](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52566150068) | 162961685333 | Failure sem steps/runner |

## Reprodução local e recorte prioritário
Snapshot dos 375 blobs verificados por SHA Git; Node 24.24.0 / npm 11.21.3 (CI usa Node 22). Instalação npm sem lockfile versionado; dependências resolvidas localmente. Baseline: typecheck, 296/296 testes em 92 arquivos, builds Studio e Playground aprovados. Não equivalem aos workflows remotos.

Runtime: `start()` repetido descartava frações de tempo, e `tick()` recursivo dentro de um sistema provocava estouro de pilha. Testes reproduziram ambos os defeitos no snapshot antes da alteração. Agora start é idempotente, tick é não reentrante, falhas propagam e descartam backlog, a parada conserva o passo em andamento e cancela os próximos, e alterações do conjunto de sistemas passam a valer no passo seguinte. Nenhum rollback de mutações já feitas é prometido; o consumidor deve decidir como recuperar a simulação. A política de ordem e duração fixa (60 Hz) permanece.

Resultado após alteração: `npm run typecheck`, `npm test` (301/301 em 92 arquivos), `npm run build -w @raka/studio` e `npm run build -w @raka/playground` aprovados. Cinco novos testes; 2 falharam antes da correção. Browser local: instalação do Chromium oficial Playwright falhou com HTTP 403/ECONNRESET; usei o Chromium 158.0.8127.0 headless do pacote @sparticuz/chromium 158.0.1, instalado apenas para diagnóstico. Os scripts originais Scene e GeoWorld Project aceitam caminho de executável; os demais usaram cópia temporária com somente a troca do executável, inclusive o script inline do Skeletal. Nenhuma asserção, threshold, workflow ou dependência versionada foi alterada.

**11/11 equivalentes locais aprovados** (não são execuções no GitHub): Quality, Scene, GeoWorld Project, GeoWorld Studio, Biome, Brazilian Play, Disaster, Storm, Water, World, Skeletal. [Evidências brutas](evidence/runtime-lifecycle-20261229/): logs da suíte e builds, métricas JSON dos browsers e capturas representativas.

GeoWorld: 15 L/s, 0,900 m³ drenados, erro de balanço 1,72e-11 m³, 296 frames em 5,0165 s, estimativa 59,0 FPS, p95 16,8 ms, movimento 5,575% e retorno sem diferença de pixels. O profiler identifica o commit como local-unidentified; a associação ao recorte é sustentada pelo snapshot verificado e alterações deste PR. Skeletal: 1/10/100 personagens, respectivamente 59,65/59,80/35,10 FPS headless. Não medem hardware físico nem garantem desempenho em celulares. Capturas de Scene e GeoWorld roads inspecionadas: visualização isométrica diagnóstica, não arte profissional final.

## Gates
- E0/E1: recorte e contrato documentados; revisão/merge dependem da validação remota.
- E2: aprovação local do recorte, não CI; E3: regressões de runtime e suíte local aprovadas, não integração integral.
- E4: mudança sem alteração visual intencional; evidência funcional via testes; smoke local dos 10 cenários browser aprovado; revisão manual/visual completa e execução remota pendentes.
- E5: hardware, estabilidade prolongada e orçamento não aferidos.
- E6: pendente; nenhum sistema homologado por este recorte.

Próximo passo: proprietário verifica Billing & plans do GitHub, sem alterar limites sem autorização; depois reexecutar Quality e workflows browser do commit/PR e verificar logs. Só então avaliar merge. Continuar FND01/03/04/05, TLS11/17 e vias/água/clima conforme evidência, sem reduzir os gates.
