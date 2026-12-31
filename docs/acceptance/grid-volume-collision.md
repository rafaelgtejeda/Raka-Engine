# Colisão contínua por volume 2.5D — FND04 / CORE-007, 008, 009, 010 / GAM05

2026-12-31. Base candidata PR #21, commit `ccd07166487884f9877213a6fa264ffd030f5fe4`:
22/22 workflows push/PR concluídos com sucesso; Quality [push](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52908909472/job/163801373361) e [PR](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52908943415/job/163801474901) confirmam 330/330 testes/95 arquivos, typecheck, builds. [Water Browser push](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52908909454) também terminou success. Preservar histórico e não declarar E6.

## API e propriedade do estado

- `GridVolume`: semiextensões horizontais positivas em unidades de célula (máx. 8); `bottom/top` finitos e ordenados, em unidade vertical do consumidor (metros no cenário de evacuação). Grade centrada em inteiros; não confundir pixels do sprite com sua área física.
- `sweepGridVolume(from,to,{volume,isBlocked,maxCells,canEscapeStart})`: varredura analítica do segmento contra caixas expandidas pela semiextensão (Minkowski); detecta impacto lateral mesmo sem centro entrar na célula. Retorna clear/blocked(cell)/budget, primeiro impacto (empate por y,x), contato horizontal inclusivo e rejeição atômica da movimentação. AABB fixa, não é solver 3D. Limite de coordenada 2^30, até 4096 células de broadphase (configurável até 16384), rejeita orçamento antes de consultar ocupação. Diagonais muito longas podem esgotar orçamento; subdividir no consumidor em passos limitados.
- `HeightCollisionGrid`: intervalos verticais autorados por célula, substituição atômica copiando entradas, até 32 intervalos/célula e 65536 colunas configuráveis. Intervalos verticais apenas em contato não colidem (apoio sobre uma plataforma). Consulta de bloqueio recebe o span do corpo; produtores podem bloquear toda a coluna, como limites/obstáculos do cenário. Integrar futuros decks e túneis ao contrato; **ainda não há sincronização automática com LevelRoadNetwork**, salto, rampa ou movimento vertical contínuo.
- `canOccupyGridVolume` usa a mesma consulta com deslocamento zero sem exceção de escape. Navegação cardinal usa essa ocupação para os centros dos nós; movimento utiliza a mesma regra durante o passo, respeitando a autoridade do cenário. `moveVolumeTowardsOnGrid` reaproveita velocidade/tempo em células/s e segundos, mantendo o contrato atômico. APIs antigas de ponto permanecem intactas.
- `DisasterWorldSession` aceita `citizenFootprintMeters: {width,depth,height}`; converte largura/profundidade por cellMeters, altura em metros relativa ao chão; modo ausente mantém ponto legado. Valida spawn, abrigos e vegetação. A* usa a área ocupada e o custo ambiental existente. Revalidação contínua usa ocupação de construções, postes, vegetação, água e perigos. Exceção de saída só permite perigo ambiental já intersectado no início, nunca geometria estática ou célula nova; permite pequenos passos dentro do perigo durante a saída, não é teleporte. Não há colisão entre cidadãos.
- Playground principal: alternar ponto/volume e barreira frontal/lateral, testar travessia e liberar. O renderizador Pixi 2D desenha a área amarela com a mesma semiextensão da física (sem alterar os demais tiles); altura visual é diagnóstica em pixels, não escala real. No cenário lateral o centro x=1,35 passa no modo ponto mas o corpo de semilargura .22 toca a célula x=2; deve parar antes de y=2,27. A tela de desastre usa volume métrico de .6 × .6 × 1,8 m; parâmetros próprios do cenário, não novos defaults globais.

## Testes e desempenho

- 13 testes novos: lateral, alta velocidade, primeiro contato, empate, tangência, diagonais sem falso positivo, separação vertical/suporte, validação atômica, limites, saída de perigos, movimento ECS determinístico, passagem estreita, projeção e validação de dimensões de cidadão.
- 46 cenários focados passaram localmente no Node 24.24.0 com adaptador de asserções Node/assert, incluindo os 5 testes do cenário de desastre e o corredor inundado. Não substitui Vitest/typecheck/build/browser completos. Smoke World ampliado para comparação real de ponto/volume em Chromium e capturas. Sem alteração dos workflows.
- Microbenchmark sintético reproduzível: `node --experimental-transform-types scripts/benchmark-volume.mjs` (Linux x64 Node 24, 20.000 varreduras curtas/lote, 7 lotes após warmup); medianas 2,428 e 2,492 ms/lote em duas execuções, 3,9423 consultas de ocupação/varredura, 870 colisões idênticas. Não mede FPS, GPU, memória ou cenário completo; resultados variam com hardware e JIT.

## Gates
| Gate | Estado |
|---|---|
| E0 | Recorte e contratos definidos |
| E1 | APIs, integração e compatibilidade descritas |
| E2 | 46 casos focados aprovados; Vitest/typecheck/build deste commit pendentes |
| E3 | Movimento, navegação e evacuação locais aprovados; CI/browser pendentes |
| E4 | Comparativo de render real e inspeção de capturas pendentes |
| E5 | Limites e microbenchmark sintético; hardware físico, p95, memória e stress pendentes |
| E6 | Não homologado |

Limites: sem rotação, deslizamento, impulso, massa, colisão entre corpos móveis, portais/níveis, terreno inclinado ou suporte vertical simulado. O renderer é 2D/2.5D; arte diagnóstica. Próxima etapa: acoplar superfícies por nível e occupancy ao grafo de pontes/túneis, validar veículos, tráfego e visual em hardware real.
