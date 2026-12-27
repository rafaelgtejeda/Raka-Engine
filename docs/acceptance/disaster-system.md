# Aceitação — RAKA Disaster System

- `packages/disaster/src/disaster.test.ts`: 11 perfis distinguíveis, temporização e determinismo, cadeias costeiras/inland, supressão de fogo por água, lava e resfriamento, recuperação, validação atômica e 4096 células × 8 eventos com CPU p50/p95 diagnósticos.
- `packages/water/src/water.test.ts`: fonte/sumidouro externo com conservação, overflow, rejeição atômica.
- `packages/playground/src/disaster-scenario.test.ts`: enchente alimenta a água autoritativa, vias, clima e evacuação; terremoto danifica e recuperação repara; tsunami e seca compartilham balanço.
- `packages/player/src/geoworld.test.ts`: desastre na água existente, troca de chunks preserva volume, substituição limpa estado.
- `packages/graphics/src/disaster-fx.test.ts`: orçamento único de partículas, determinismo.
- `scripts/disaster-browser.mjs`: Studio exporta, Playground importa, enchente, terremoto/cadeia, incêndio, tsunami, rejeição de roteiro inválido e viewport móvel. `scripts/geoworld-project-browser.mjs`: ativação de desastre na região existente e conservação de água na troca de chunk.
- O teste Chromium/SwiftShader e testes de CPU são regressões, não homologação integral nem validação 30 FPS em GPU/dispositivo real.
