# RAKA Urban System — próximo módulo integrado

Requisito solicitado: geração inteligente de casas, prédios, bairros, condomínios, áreas comerciais, industriais, rurais e comunidades/favelas. O BuildingGrid existente é apenas a base de ocupação; não constitui um gerador urbano.

## Arquitetura planejada
1. Parcelas e lotes determinísticos dependentes de terreno, zoneamento (configurável, não regras legais reais), vias e acessos por nível; respeitar obstáculos, relevo, rios, vegetação e reserva de circulação.
2. Catálogo de tipologias e parâmetros: casa térrea/sobrado, edifícios de diferentes alturas, comércio, galpões, escolas, igrejas, equipamentos comunitários; fachadas, telhas, lajes, materiais, cores e detalhes procedurais. Comunidades e assentamentos informais com variedade de formas, ruas, escadarias, vielas e serviços; não presumir precariedade, pobreza ou risco a partir da tipologia.
3. Regras de implantação: posição, frente, recuos configuráveis, acesso ao nível correto da via, fundações/declive, vãos, passagens, interiores opcionais, colisões e navegação de pedestres.
4. Infraestrutura e simulação: energia, água, esgoto/drenagem, iluminação, uso/ocupação, economia; integrar a rede de vias, terreno, água, clima, biomas e desastres com eventos e estados autoritativos, evitando duplicação. Danos estruturais só quando houver modelo e testes; não inferir vulnerabilidade social.
5. RAKA Studio: edição de lotes, regras, densidade, estilos regionais brasileiros/mundiais, parâmetros, sementes, edição manual, serialização e proveniência.
6. Desempenho: chunks, pooling, instancing/atlas, LOD, culling, orçamento por região, métricas de CPU/GPU/memória e mobile; gerar sob demanda sem alterações ao revisitar chunk.

Preservar calçadas, bueiros, sarjetas, postes, fiação, iluminação, muros envelhecidos, pichações, infiltrações, musgo, terrenos abandonados, lixo, folhas, toldos e letreiros como detalhes configuráveis. O Studio deve controlar conservação por bairro, seed e edição manual, separando dados importados e procedurais.

## Critérios de aceitação
Geração consistente por seed, sem sobreposição ou acessos impossíveis, variação urbana, integração com terreno/vias/água, continuidade de chunks, navegação e colisões, cenários de clima e desastres, testes de regressão/visuais e playground próprio. Planejado, não implementado nesta entrega.

A iluminação pública deve usar o [catálogo brasileiro e regras de implantação](brazilian-street-lighting.md), a representação 2D/2.5D definida em [AGENTS.md](../../AGENTS.md) e o [gate de qualidade](../acceptance/professional-quality.md).
