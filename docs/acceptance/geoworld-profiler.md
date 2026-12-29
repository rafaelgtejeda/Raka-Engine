# GFX-017 / QA-005 / QA-006 / TLS11 — diagnóstico de frame e regressão de câmera

29/12/2026. Recorte P0, sobre PR #14 (`2fe7cefe9c5f6de726f1515b74dae00981f271ca`), compatível com 2D/2.5D. Não é homologação de performance nem garantia de 30/60 FPS.

## Reproduzir

1. Execute `npm run dev -w @raka/studio` e `npm run dev -w @raka/playground`. Abra GeoWorld, exporte um projeto (seed, escala, chunk e autoria conhecidos) e importe em `/geoworld.html`.
2. Escolha chunk, chuva, água/vegetação/desastre e hora. Abra **Diagnóstico de desempenho** e clique **Medir desempenho**. Mantenha a página visível e a resolução estável.
3. Aquece por 1000 ms; mede por pelo menos 5000 ms de intervalos reais, com pequeno movimento determinístico de câmera e reconstrução Pixi do chunk. A simulação manual de clima não é avançada. Cancelar ou alterar o cenário interrompe a amostra; não exporta amostra cancelada.
4. Depois, exporte o diagnóstico JSON. O campo commit vem de `GITHUB_SHA` ou `RAKA_BUILD_COMMIT` no build/dev; local sem valor é explicitamente não identificado. Registra versão, seed, chunk, qualidade, água, clima, iluminação, quantidade de vias/tiles/luzes, resolução de tela/canvas, navegador, núcleos lógicos e heap inicial/final quando disponível.

## Contratos e interpretação

- `FrameStats` (debugger): janela circular limitada, gravação O(1), média/descarte de amostras antigas e percentis nearest-rank apenas no resumo. Capacidade 1–65536; no probe 4096. Durações em ms; intervalos positivos e tempos CPU podem ser zero. `reset()` não conserva medições antigas.
- `FrameProbe`: idle/warming/recording/complete/cancelled. Ignora integralmente frame que atravessa aquecimento. FPS estimado = frames / tempo medido, percentis sobre amostras armazenadas; se truncar, flag explícita. Sem inferir desempenho a partir de simulação fixa.
- `Player.setFrameObserver`: observação opcional sobre o tick real e callback de render. Sem observador não há leituras extras de relógio. Com observador, duração CPU do callback não representa fila/presentação ou execução da GPU. Browser pode limitar rAF; heap é campo aproximado e não existe em todo navegador. GPU, draw calls e modelo físico não medidos são explicitamente nulos.
- O Playground usa o runtime e renderizador existentes. A câmera retorna ao fit original após amostra; não muda autoria, clima, água ou seleção subjacente. Estado alterado invalida a medição em andamento. Este é um cenário de redesenho de um chunk, não um benchmark integrado de tráfego/pessoas ou stress.

## Gates

- E0/E1: requisito de instrumentação parcial, contrato tipado, compatibilidade com Player e cena existentes.
- E2: 5 testes de FrameProbe/FrameStats e 2 regressões do Player; localmente typecheck, 289 testes em 91 arquivos e builds aprovados.
- E3: cenário GeoWorld integra diagnostico com o callback real; browser verifica cancelamento, 5 s amostrados, JSON versionado e clima inalterado.
- E4: teste browser compara imagens do mesmo canvas (antes, durante e após movimento). Pixel RGB com variação >8 conta como diferente; movimento >0,1% pixels, retorno <0,5% pixels diferentes. Artefatos de movimento e resultado para inspeção. Não é baseline visual aprovada entre versões, não detecta todo flickering, e não substitui revisão humana. Execução e inspeção no CI deste commit pendentes.
- E5: medição do runner/browser software identifica cenário e estatística, não comprova desktop/Android/iOS físico, CPU/GPU, memória completa, GC, draw calls ou orçamento aprovado. Sem gate FPS artificial em CI.
- E6: pendente. A seguir: ampliar cenários e comparação temporal de sprites/oclusão, device de referência e baseline aprovada, testar 1/10 personagens, água/clima integrados e cenários de stress comparáveis.

## Evidência real do head PR #15

[Quality push](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52564300904) confirma 289 testes/91 arquivos, typecheck e builds. [Browser GeoWorld](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52564300911) / [artefato](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52564300911/artifacts/18160984875): HeadlessChrome 161, 2 núcleos lógicos, seed 317, perfil médio, 66 tiles, viewport CSS 858×431, buffer 729×366; 155 amostras em 5016,4 ms; 30,90 FPS estimados; p50 33,30 ms, p95 49,90 ms, p99 50,10 ms; CPU callback p95 1,00 ms. Heap aproximado 17,1 MB antes/depois; GPU, draw calls e modelo físico não medidos. Movimento mudou 6,347% dos pixels; retorno 0%; sem erros. Captura de resultado inspecionada: cenário ainda diagnóstico. O p95 excede 33,3 ms; nenhum gate de referência física passou por inferência desses dados.
