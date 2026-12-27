# Aceitação — Tempestades

| Critério | Evidência esperada |
|---|---|
| Relâmpago e trovão ordenados, atraso proporcional à distância, ganho/pan, evento único | `packages/weather/src/storm.test.ts` |
| Seed determinística, intensidade, estado sem chuva, fila bounded, entrada inválida | testes unitários do clima |
| Flashes reduzidos no padrão; opt-in para renderizar raio limitado | teste unitário e `scripts/storm-browser.mjs` |
| Trovão Web Audio após gesto, volume e mute; evento continua após chuva | browser e teste unitário; escuta humana ainda necessária |
| Studio export e importação segura no Playground, erro preservando configuração | browser |
| Transição climática compartilha molhamento e rajadas; regressão de estradas | browser tempestade e World Browser |
| Capturas Studio/Playground e controles em viewport 390px | artifact `storm-browser-evidence` |

Executar `npm run typecheck`, `npm test`, builds Studio/Playground e seis workflows CI. Chromium headless e viewport móvel não substituem teste com GPU, alto-falantes, fones, smartphones reais, avaliação de acessibilidade ou performance a 30 FPS. Não afirmar homologação integral.
