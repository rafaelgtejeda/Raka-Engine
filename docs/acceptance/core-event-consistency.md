# CORE-001/003 / QA-004 / FND01/03 — precisão e consistência de notificações

29/12/2026 — recorte P0 parcial. Não introduz renderer 3D.

## Defeito e contratos corrigidos

- Antes, FixedStepClock(0.1).advance(0.3) podia produzir somente dois ticks por erro de representação binária. Limite superior de backlog e tolerância proporcional à escala do passo evitam perder o terceiro tick, sem antecipar um frame significativamente incompleto. A configuração rejeita backlog não finito e mais de 10000 passos por chamada; excesso de tempo continua descartado por contrato. A tolerância é numérica, não tempo adicional de jogo.
- EventBus mantém emit estrito síncrono e ordem de registro. emitIsolated copia os inscritos no início da entrega; registra falhas síncronas mantendo os demais observadores, rejeita recursão isolada, limita inscrições simultâneas (4096 por padrão, configurável até 65536), e remove assinaturas idempotentemente. A API estrita mantém propagação de erro por contrato.
- DisasterDirector agrupa avisos started/ended/chained por tick. Na sessão integrada, o tick hidráulico/climático/estrutural/vegetal/de agentes termina antes de publicar notificações com snapshots congelados. O uso standalone mantém emissão imediata ao final do próprio passo. Nova simulação antes de concluir avisos ou avanço reentrante é rejeitada. Diagnóstico de falhas inclui contador cumulativo e último ID/tipo/mensagem (até 256 caracteres), visível no Playground GeoWorld.
- Notificações são observação, não comandos de alteração de estado: assinantes devem ser confiáveis, síncronos e não modificar o estado de domínio. Não é sandbox para código hostil, executor de promises, fila distribuída, nem recuperação transacional de erro interno. Erros críticos do solver não são ocultados.

## Reproduzir

`npm run typecheck` e `npm test` no monorepo. FixedStepClock: 0,3 s em passos de 0,1 s; resíduo pequeno; configuração inválida. EventBus: ordem, falha, recursão, inscrição durante entrega, orçamento e unsubscribe. DisasterDirector: aviso diferido e snapshot readonly. GeoWorld: observador consulta água e clima apenas após integração; observador que lança ou reentra não impede os demais nem quebra a progressão do tick. Playground: após agendar um desastre e avançar, mostrar contador se houver falha de observação.

## Gates

- E0/E1: contratos explícitos e retrocompatibilidade da API estrita; recorte da integração dos desastres, unidades de segundos e estado autoritativo único.
- E2/E3: sete novas regressões; 296 testes em 92 arquivos, typecheck e builds Studio/Playground locais aprovados. CI do head e evidências browser pendentes da submissão.
- E4: diagnóstico textual, sem nova arte; regressões browser existentes continuam exigidas.
- E5: limite de inscrições/steps protege crescimento e trabalho por chamada, mas não representa benchmark nem limita o tempo de execução de um callback arbitrário. Hardware, stress e lifecycle pendentes.
- E6: não homologado. Próximos: ECS lifecycle/jobs, contratos versionados para outros sistemas, fila controlada, testes de stress e persistência/replay.

## Evidência do head PR #16

[Quality push](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52565391592/job/162643157260) confirma typecheck, 296/296 testes em 92 arquivos (8 FixedStepClock, 3 EventBus, 9 DisasterDirector, 15 GeoWorld) e builds Studio/Playground. [GeoWorld browser](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52565391600) e [Disaster browser](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52565394586) passaram. Sem E6.
