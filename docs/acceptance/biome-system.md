# Aceitação — RAKA Biome
Status: implementação inicial; homologação pendente. Não elevar para H apenas com CI verde.

| Critério | Evidência esperada |
|---|---|
| Catálogo 6 + 14, geração determinística, máscaras e edição atômica | `packages/biome/src/biome.test.ts` |
| Estações, estresse hídrico, vento e árvores tombadas | Teste de ecologia, laboratório interativo |
| Água, Manning, infiltração, balanço e consumo de combustível | `packages/playground/src/biome-scenario.test.ts` |
| Estado persistente em memória no GeoWorld, por chunk | `packages/player/src/geoworld.test.ts` |
| Culling e orçamento de sprites, 4096 células | Testes CPU diagnósticos, sem limiar rígido ou garantia de FPS |
| Studio → export → Playground, 20 perfis, imagem, estações, fogo, vento e viewport móvel | `scripts/biome-browser.mjs`, workflow RAKA Biome Browser, screenshots e métricas; sonda de pixels para recorte de atlas (vermelho, sem vazamento do quadro azul) |
| Dispositivo real, memória GPU/CPU, 30 FPS no cenário de referência integrado | Pendente: medição de tempo de frame p50/p95, memória, estabilidade longa em Android/desktop; sem garantia |
| Save físico, streaming, interação com plantas/colheita, queda com colisão multi-tile e editor visual avançado | Backlog, não homologado |

## Execução
`npm run typecheck`, `npm test`, builds de Studio/Playground, workflow de navegador Chromium. Abrir `/biomas.html` em Vite e selecionar biomas, estação e vento; ajustar o LOD, disparar incêndio ou inundação, acompanhar células e balanço de água. O valor de desempenho de ecologia isolado não mede a cena completa.
