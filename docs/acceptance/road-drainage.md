# ROAD-007 / URB10 — bueiros e drenagem viária (29/12/2026)

Entrega parcial, 2D/2.5D, sobre o merge dos postes brasileiros (`70ecb1cc6c176e9c5a38c85c4457dea4c6775822`). Não é dimensionamento de drenagem urbana nem aprovação de engenharia civil.

## Contrato e autoria

A infraestrutura existente admite mais um `RoadFixture` em GeoWorld v1, sem novos requisitos para projetos anteriores:

```json
{"id":"bueiro-sintetico","x":3,"y":0,"kind":"storm-drain","axis":"x","side":"positive","capacityLitersPerSecond":20,"clogging":0.25,"provenance":"manual"}
```

- Célula global de via, ID único, no máximo um bueiro por célula hidráulica. Eixo x/y; lado positivo/negativo refere-se à coordenada transversal de mundo, não à mão da via. Capacidade 0,1–1000 L/s; obstrução 0–1. Esses limites são de gameplay.
- Studio → GeoWorld → Infraestrutura viária → Acrescentar bueiro sintético (exemplo 10 m/tile com origem padrão). Gera prévia, exporta e reimporta via contrato v1; não presume existir um bueiro real.
- Player usa a rede autoritativa para configurar, na região hidráulica já anexada, a capacidade efetiva = capacidade × (1 − obstrução). A capacidade é zero fora dessa região, em contornos de nível fixo ou quando desativada. A configuração de drenos de solo previamente autorada continua válida e representa uma saída distinta; não duplicar a identidade de um mesmo bueiro no campo `drain` do solo.
- `WaterSimulation.setRoadDrainCapacity(Float64Array)`: vetor em L/s, validado atomicamente e copiado. A retirada é limitada à água disponível, integrada em cada subpasso de até 0,25 s, inclusive durante desastre; `ledger.drained` inclui ambas as saídas, `roadDrained` é apenas o subtotal viário, nunca subtraído duas vezes. Volume retirado em m³.
- `GeoWorldSession.setRoadDrainsEnabled(boolean)`: desliga/restaura a capacidade sem mudar autoria, massa, relógio ou estado climático; o estado persiste entre chunks e reinicia ao reimportar o projeto (não é save de simulação). `roadDrainStatus()` expõe quantidade autorada, capacidade na região e volume acumulado. A água, aderência e movimento consultam o mesmo estado existente.
- Playground GeoWorld: grade com bueiro em decalque projetado, capacidade, volume e controle de falha/recuperação, usando o runtime real. A textura é diagnóstica, não asset final.

## Gates
- E0: escopo deste recorte e contrato registrados.
- E1: implementação, documentação e compatibilidade v1; PR vinculado no GitHub.
- E2: 9 novas regressões, typecheck e 282/282 testes em 90 arquivos localmente (Node 24.24.0), builds Studio/Playground. Testes de configuração inválida, duplicatas, unidades, conservação, limites de massa e rotação da marca.
- E3: cenários de chuva, bloqueio e reativação, movimento, limites de região, troca de chunk, persistência de autoria e enchente no solver existente. Não simula tráfego/pedestres completos.
- E4: script GeoWorld Project ampliado com Studio/Player, controle de falha, saldo hidráulico e screenshot. Localmente Chromium indisponível (wrapper sem binário); execução e inspeção da evidência desta mudança pendentes no GitHub.
- E5: sem medição de frame time/memória ou hardware alvo nesta entrega. Trabalho limitado a 4096 células, 4096 fixtures, um vetor reutilizado no solver e busca por célula; isso não comprova orçamento de desempenho.
- E6: pendente, nenhum checkbox homologado.

## Limitações
Sem tubulação, conexão com galerias/rios, vazão dependente de carga hidráulica, refluxo, retenção em reservatórios, sedimentos dinâmicos, rede de esgoto, calçadas, sarjetas geométricas, mapas reais, colisão de volumes, atlas ou textura profissional. O modelo é um sumidouro de capacidade constante e contabilizada; não é uma rede hidráulica urbana completa.


## Evidência posterior de CI (PR #14)
Head `6f37834b09c32059a61ec5e443bf9d31ed33dd91`, merge `2fe7cefe9c5f6de726f1515b74dae00981f271ca`. 22 workflows push/PR concluídos com success. [Quality](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52563243560) confirma 282/282 testes, typecheck e builds. [GeoWorld Project Browser](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52563243728) e [artefato](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52563243728/artifacts/18162656649): 15 L/s, 0,900 m³ retirados, erro 1,7167e-11 m³, 11 cenários, erros de página vazios. Captura inspecionada; grade e decalques ainda diagnósticos, sem qualidade visual final. E4 funcional automatizado confirmado para o recorte, E4 visual final/E5/E6 pendentes.
