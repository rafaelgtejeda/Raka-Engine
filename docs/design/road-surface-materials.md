# RAKA — Materiais de pavimento

Requisito aprovado; implementação e homologação pendentes.

Asfalto com variação procedural determinística por trecho: remendos de diferentes idades, asfalto novo e envelhecido, trincas, manchas, desgaste de pintura, diferenças de tonalidade e rugosidade. Usar atlas de texturas, máscaras e decals agrupados, evitando repetição evidente e excesso de draw calls. Integrar chuva, brilho de superfície molhada, poças, buracos e lombadas; separar aparência de propriedades físicas configuráveis. Studio: pincel de remendo, intensidade de desgaste, seed, materiais e edição manual. Gerador geográfico: usar tipo de superfície OSM quando disponível, sem presumir localização real de remendos. Validar continuidade entre chunks, regressão visual, memória e desempenho desktop/mobile. Manter homologação de animação como prioridade.

## Primeira etapa — parâmetros e integração
- `asphaltMaterial` expõe albedo, roughness, metallic (zero), normalStrength e specular, parâmetros artísticos não calibrados. A chuva e a água usam a condição já existente; GeoWorldSession.roadConditionAt consulta a mesma fonte usada pela movimentação.
- `asphaltGrain` é determinístico nas coordenadas globais. `clipRoadMarking` corta segmentos de pintura em áreas de exclusão, inclusive quando apenas parte de um traço invade uma travessia.
- A visualização Canvas 2D do Road Lab pode usar mapa procedural pré-calculado, reutilizado por quadro, com brilho aproximado; não constitui iluminação PBR GPU, reflexos físicos ou suspensão completa. A integração Pixi inicial usa albedo compartilhado.
- Ainda pendentes: atlas normal/roughness e shader PBR GPU, desgaste acumulado por tráfego, continuidade com geometria de faixas, homologação em dispositivos reais e orçamento medido de FPS/memória.
- Pontes, viadutos, túneis: etapa futura com identificação por nível, conectividade por altura, vãos, portais, colisão e integração água/clima. Não inferir essas estruturas de um cruzamento 2D.

## Segunda etapa — geometria e laboratório
`sampleRoadIrregularity` agora é a função comum do perfil longitudinal e do sombreamento de lombadas (altura assinada em metros); preserva a física cinemática existente. `sampleQuarterTurn` oferece arco circular e saída tangente para manobras demonstrativas.
O Road Lab v4 usa as duas funções, quatro aproximações com faixas e retenções, sinais por eixo, cantos arredondados, texturas urbanas em cache, inspeção por ponto e conversões selecionáveis. As dimensões e ativos gráficos desse circuito são sintéticos e específicos do laboratório.
Não equivale a um editor de junções genérico, rede de faixas, simulação multiagente, suspensão física ou homologação de norma de trânsito. Essas etapas e medidas de desempenho continuam pendentes.
