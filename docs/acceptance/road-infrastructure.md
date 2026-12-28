# RAKA Road Infrastructure — primeira integração (2026-12-28)

Escopo: infraestrutura opcional em vias já rasterizadas de GeoWorld, usando coordenadas globais e a mesma simulação de pavimento, água, desastres e vegetação. ROAD-001/004/009/010/011/012 permanecem parciais. Não é homologação integral.

## Autoria e contrato

Em Studio → GeoWorld → Infraestrutura viária, inserir/editar/remover objetos no JSON, gerar prévia e baixar o projeto. Há um exemplo sintético para a origem padrão e 10 m/tile. O projeto preserva uma lista opcional `options.fixtures` no formato v1; arquivos anteriores continuam válidos. Somente a autoria é persistida, não a fase dos semáforos.

Cada elemento tem ID único, x/y inteiros em células de via e procedência `manual`, `surveyed` ou `procedural`. A procedência declarada não é verificação de levantamento. Não se inferem objetos reais de mapas externos. Limite: 4096 elementos, sem duplicatas em slots incompatíveis.

| kind | Campos específicos |
| --- | --- |
| speed-bump / pothole | axis x/y; lengthMeters (.05 até a escala do tile), heightMeters (.01–.5), magnitude positiva |
| patch / crack | axis x/y; severity 0–1 |
| speed-limit | axis x/y; kmh 5–130 |
| stop / yield / crosswalk | axis x/y |
| signal | greenSeconds 1–300, amberSeconds 1–15, clearanceSeconds 1–15; cruzamento de quatro braços |

A consulta de veículo `GeoWorldSession.vehicleRoadAt(x,y,axis,offsetMeters,speedKmh)` combina o fator de movimento existente (água, aderência, vegetação e desastres), desgaste local adicional, regras/fase e perfil suave da irregularidade. A aceleração vertical é um diagnóstico cinemático (curvatura × velocidade²), não suspensão, forças de pneu ou danos. O controlador futuro aplica sinais, parada, prioridade, ocupação da faixa e zonas de velocidade. Semáforos não bloqueiam pedestres nem alteram a navegação de evacuação. O relógio de cada semáforo avança uma única vez pela rede viária, inclusive fora do chunk ativo, alternando eixos com intervalo todo vermelho.

No Playground GeoWorld, carregar o projeto e avançar a sinalização em passos de 1 s ou as condições climáticas. A superfície projeta marcas localizadas sobre o albedo existente: linhas, faixas, bandas da lombada, desgaste, buracos e indicadores de semáforo/placas. A seleção continua mostrando tipo, altura/depressão e regras. Cores de desastre seguem diagnósticas. Não são sprites finais, geometria real de pista nem sinalização normativa.

## Evidências e limites

- Histórico reportado no PR #11 original: typecheck, 84 arquivos / 249 testes e builds Studio + Playground aprovados localmente. Esta composição 2D/2.5D exige nova execução de CI. 15 testes novos (14 no módulo e 1 no Player).
- Testes cobrem ciclo sem verdes conflitantes, perfis simétricos, procedência, limites, ida/volta do projeto e uso do estado de água/desastre.
- O script de navegador GeoWorld Project inclui autoria Studio, exportação, hidratação, mudança de fase e permanência ao trocar de chunk. Execução local bloqueada pelo binário Chromium ausente; CI histórica do PR #11 passou; CI desta composição e validação visual ainda pendentes.
- Futuros: pista com largura/faixas/direção, calçadas/bueiros/postes, importação OSM de elementos mapeados, marcações e placas com atlas, sinais por abordagem e pedestrian phase, agentes e frenagem, suspensão/colisão, depressões no terreno hidráulico (volume conservado), materiais remendados visuais, inspeção desktop/mobile e orçamento de desempenho. Os buracos ainda não mudam a elevação da malha nem retêm água em uma subcélula.

## Incremento 2.5D — critérios de visualização
- `RoadNetwork.connectionsAt` e `GeoWorldSession.roadConnectionsAt` usam células globais, inclusive vizinhos de outro chunk; não definem topologia de faixas. `roadArtwork` usa esses dados, condição física e fixtures autorados. Centro de cruzamentos, curvas e fundos de rua não recebem linhas; a fase do tracejado é global; faixa em cruzamento de geometria ambígua permanece somente no inspector.
- A projeção de polígonos normalizados do renderer ocorre depois do pavimento e antes da água. Detalhes limitados a 32 por tile, 16 pontos por detalhe. Lombada usa comprimento autorado e bandas de tonalidade; indicadores de sinal exibem os dois eixos. São representações simplificadas e não equivalem a atlas, normais ou iluminação física. Não se altera a simulação de água, clima, tráfego ou colisão.
- Regressões: `road-surface.test.ts`, `geoworld.test.ts` e browser GeoWorld com contagem de detalhes e zero linhas centrais em junções. Capturas e FPS/memória reais continuam pendentes de execução e inspeção.
