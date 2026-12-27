# Scene pipeline v1 — Studio → Player → Playground

## Escopo
O contrato `@raka/tilemap` exporta `Scene`, `SceneTile`, `parseScene` e `paint`. O formato existente `{"version":1,"tiles":[{"x":0,"y":0,"z":24,"color":7382637}]}` continua sendo a base. x/y são coordenadas inteiras de grade; z é elevação em pixels de projeção, e não metros. Cores são RGB inteiras de 0 a 0xffffff. O arquivo não contém código executável; atributos extras são descartados. A versão desconhecida, células duplicadas, coordenadas não inteiras e dados fora do orçamento são rejeitados. O orçamento do contrato é 100.000 tiles e 16 Mi unidades de texto.

O Player expõe `SceneSession` com seu Runtime/ECS. A substituição valida primeiro o documento e o orçamento opcional do consumidor, cria componentes e remove só as entidades da cena anterior. Outros sistemas e entidades no mesmo Runtime são preservados. `tiles()` devolve cópias para o consumidor; `clear()` remove a cena. O teste de integração usa o Player real e o relógio de passo fixo.

## Reprodução
1. `npm install`, `npm run dev -w @raka/studio -- --port 5174` e, em outro terminal, `npm run dev -w @raka/playground -- --port 5173`.
2. No Studio, ajuste a cor e elevação, pinte tiles e selecione **Baixar cena JSON** (também é possível copiar o JSON).
3. Abra `http://localhost:5173/scene.html`, escolha o arquivo ou cole o JSON e selecione **Carregar cena**.
4. A prévia instancia o Player e renderiza os tiles via PixiJS. Em desktop e viewport móvel a cena é enquadrada pela geometria projetada; clicar na face superior inspeciona x/y, z e cor.
5. Tente importar uma versão desconhecida ou célula duplicada: a cena anterior permanece. O arquivo é lido localmente, sem upload.

## Evidências e limites
- `tilemap/src/scene.test.ts`: validação, limites, duplicação e edição.
- `player/src/scene.test.ts`: substituição transacional, preservação de entidades não pertencentes à cena, snapshots e passo fixo.
- `playground/src/scene-preview.test.ts`: enquadramento de coordenadas negativas/elevação, seleção e limites.
- Workflow **RAKA Scene Browser**: exportação real no Studio, download, importação no Playground, seleção, rejeição/recarga e viewport móvel headless; capturas e JSON como artefatos.
- A visualização é limitada a 4096 tiles e valores absolutos de x/y/z de até 100.000. Elevação positiva usa extrusão vertical; negativa apenas desloca a face. Não há seleção de paredes, navegação/collision, personagens, física, água ou estradas importadas nesta prévia. O Playground existente de mundo permanece separado.
- A validação local em 2026-12-27 passou typecheck, testes e builds; o executável Chromium local está incompleto e o teste de navegador depende do workflow. Sem homologação integral, GPU física ou dispositivo móvel real. O pipeline de cena não é ainda um editor de mapas geográficos persistente ou runtime completo de jogos.
