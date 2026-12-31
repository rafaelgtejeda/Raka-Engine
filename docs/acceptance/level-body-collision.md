# Colisão por volume em vias multinível — recorte FND04 / GAM05 / URB03

Estado: implementado parcialmente, homologação pendente. Base PR #22 / head 9e833e8549721286fa3433d29b098a8ffefd7b00 (343 testes, 22/22 workflows aprovados). Nenhum renderer 3D foi introduzido.

## Contratos
- `MetricBody`: largura, comprimento e altura como dimensões completas (não semi-extensões) em metros, respectivamente (0,20], (0,40], (0,20]. O retângulo acompanha a direção do trecho; altura vertical, apoio no centro do pavimento. Sem rotação livre, suspensão, forças, inclinação do corpo ou corpos móveis.
- `intersectsSlopedDeck` (physics): varre continuamente o prisma contra o tabuleiro, incluindo projeção da extensão longitudinal/lateral e gradiente de elevação. Intervalos afins, sem substeps nem teste somente no destino. Contato vertical isolado permitido (tolerância 1 nm); a aproximação conservadora dos cantos e da envoltória de altura pode rejeitar passagens muito apertadas, nunca é um solver estrutural. O tabuleiro da própria via é apoio; junções autoradas ignoram colisão com a superfície adjacente somente na vizinhança do nó (raio do volume + meia largura do tabuleiro adjacente). Modelo de junta simplificado: não garante suporte de toda a carroceria nem curva de raio real.
- `LevelRoadNetwork.sweepBody(id, distânciaInicial, distânciaFinal, body)`: consulta síncrona, sem mutação; distâncias métricas ao longo do trecho. Resultados clear / blocked (width, clearance, direction, deck e ID do obstáculo) / budget. Sentido único, largura e teto autorado conferidos; nível é explícito, nunca inferido de XY. Limite compartilhado de 100.000 operações de broadphase por consulta/rota (células/referências e trechos consultados), falha fechada. A ordem dos obstáculos é determinística por ID, não por primeiro tempo de contato.
- `LevelRoadNetwork.route(from,to,body?)`: BFS por menor número de trechos, filtrando cada arco pelo mesmo sweep; cache local à consulta. Sem body mantém a API histórica. Null significa rota não confirmada (desconexão, volume incompatível ou orçamento excedido). Não calcula custo de tráfego, curva de conversão, acessibilidade de calçadas ou inundação da rota.
- `GeoWorldSession.levelConfig/levelBodySweep/levelBodyAt/levelRoute/moveLevelBody`: expõe as consultas do RoadNetwork real. Estado climático e hidráulico vem da sessão; altitude evita aplicar água superficial a um tabuleiro seco ou a um túnel sem portal hidráulico. Movimento cinemático atômico em um trecho, velocidade m/s (0–100), dt s (0–60), modulação por aderência e profundidade locais; colisão geométrica verificada no intervalo integral. Se superfície inicial/final bloquear ou sweep falhar não avança. Retorno `blocked` indica recusa (inclusive água), `sweep` identifica resultado geométrico. Água é amostrada no início/destino, não continuamente; cursor de rota, transição entre trechos, água por portal e colisões entre agentes permanecem pendentes.

Exemplo:
```ts
const body = { width: 2.5, length: 12, height: 5.6 };
const route = session.levelRoute("a", "b", body);
const motion = session.moveLevelBody("road", 0, 40, 10, 4, body);
```

## Evidências
- Novos testes: 4 física analítica, 5 rede viária (rota alternativa, sentido, conectividade, largura/teto, junção local, tamanho inválido), 2 integração GeoWorld (sweep longo e clima/água). 52 casos focados passaram localmente via Node 24.24.0 + adaptador Node/assert (não Vitest).
- Playground GeoWorld: importar projeto autorado com níveis, abrir painel “Colisão em pontes, rampas e túneis”, selecionar trecho e dimensões, verificar travessia e rota. Browser regressão acrescentada: carro sob ponte, caminhão barrado sob ponte e no túnel, caminhão sobre ponte livre, viewport móvel. Painel diagnóstico não renderiza estruturas nem corrige oclusão multinível.
- Microbenchmark sintético CPU: 128 trechos em 64 cruzamentos separados, 20.000 sweeps/lote, 7 amostras após 2 aquecimentos; mediana 17,28 ms/lote (~0,864 µs/sweep), 10.000 bloqueios idênticos por lote. Ambiente Linux Node 24.24.0. Script `scripts/benchmark-level-body.mjs` exige resolver TS; não mede FPS, memória, carga urbana real ou GPU.
- CI do novo commit, renderização/oclusão de pontes/túneis, hardware real e aceitação humana pendentes. Não declarar E6.
- Ainda faltam geometria fina, veículos/pedestres ECS, colisão corpo-corpo, curvas/entradas/saídas e suporte real, transições, barreiras laterais, fundações/pilares, dano estrutural, portais hidráulicos, editor de níveis e gráficos finais.
