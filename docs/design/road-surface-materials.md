# RAKA — Materiais de pavimento

Primeira implementação parcial; homologação pendente.

Asfalto com variação procedural determinística por trecho: remendos de diferentes idades, asfalto novo e envelhecido, trincas, manchas, desgaste de pintura, diferenças de tonalidade e rugosidade. Usar atlas de texturas, máscaras e decals agrupados, evitando repetição evidente e excesso de draw calls. Integrar chuva, brilho de superfície molhada, poças, buracos e lombadas; separar aparência de propriedades físicas configuráveis. Studio: pincel de remendo, intensidade de desgaste, seed, materiais e edição manual. Gerador geográfico: usar tipo de superfície OSM quando disponível, sem presumir localização real de remendos. Validar continuidade entre chunks, regressão visual, memória e desempenho desktop/mobile. Manter homologação de animação como prioridade.

## Primeira etapa — parâmetros e integração
- `asphaltMaterial` expõe albedo, roughness, metallic (zero), normalStrength e specular, parâmetros artísticos não calibrados. A chuva e a água usam a condição já existente; GeoWorldSession.roadConditionAt consulta a mesma fonte usada pela movimentação.
- `asphaltGrain` é determinístico nas coordenadas globais. `clipRoadMarking` corta segmentos de pintura em áreas de exclusão, inclusive quando apenas parte de um traço invade uma travessia.
- O Playground Pixi usa o albedo compartilhado; um laboratório Canvas 2D poderá usar texturas pré-calculadas. Não constitui iluminação PBR GPU, reflexos físicos ou suspensão completa.
- Ainda pendentes: atlas normal/roughness e shader PBR GPU, desgaste acumulado por tráfego, continuidade com geometria de faixas, homologação em dispositivos reais e orçamento medido de FPS/memória.
- Pontes, viadutos e túneis: grafo autorado parcial por nível, conectividade, vãos e condição água/clima; portais, colisão, visual e integração ECS pendentes. Não inferir essas estruturas de um cruzamento 2D.

## Segunda etapa — geometria e laboratório
`sampleRoadIrregularity` define o perfil longitudinal; `sampleQuarterTurn` define arco e saída tangente. São funções matemáticas compartilháveis para futuros sprites e controladores 2.5D.
O playground incluído no repositório é diagnóstico; o Road Lab independente não faz parte desta entrega. Não há editor de junções genérico, rede de faixas, simulação multiagente, suspensão física ou homologação de norma de trânsito. A qualidade gráfica e o desempenho permanecem pendentes.
