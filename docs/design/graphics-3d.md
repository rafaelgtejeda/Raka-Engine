# Evolução gráfica 3D — auditoria e primeira fundação
Baseline auditada: f683cd0f3a0d68280b9bad4ade3dfe309d481cac. O Road Lab v6 é uma visualização Canvas 2D/2.5D orientada por dados do motor, não renderer físico.

## Evidência da arquitetura existente
- packages/renderer/src/index.ts: contrato RenderItem e depthSort por x+y; não há profundidade GPU nesse contrato.
- packages/graphics/src/index.ts: PixiTileRenderer monta Graphics e desenha tiles/sprites/polígonos; projeção isométrica em contracts.ts. Suporta efeitos, animação e texturas 2D, não malha 3D física.
- material.ts: albedo/emissivo/roughness com iluminação de cor; não é BRDF PBR, não possui metallic ou normal map GPU.
- quality.ts: limites de luzes/partículas e resolução; não mede frame times.
- world/src/road-levels.ts: grafo autorado XYZ, condições e vãos. O grafo é fonte de verdade; a mesh não redefine física.

## Decisão
Preservar o caminho Pixi existente como opção 2D. Adicionar API 3D ortogonal no renderer, Z-up em metros, winding CCW, posições relativas à origem local, UV em metros para asfalto. Começar por malhas de tabuleiro com dados reais e contrato PBR linear. WebGL2 é a primeira implementação diagnóstica por ampla disponibilidade, WebGPU será backend separado depois de validar contratos; não há fallback automático ainda. Não substituir Pixi ou o playground atual nesta fase.

## Etapas
1. Malha e material com validação de topologia, normais, UV, winding, índices e testes de altitude. Caminho WebGL2 de iluminação direta metal/roughness; prova de navegador e regressão visual pendentes.
2. Câmera, streaming, culling/instancing, texturas PBR reais, HDR/IBL, sombras, gerenciamento de recursos/contexto; paridade WebGPU/WebGL2.
3. RoadSystem: solver de junções e curvas, rampas suaves, decals de marcação, lombadas e buracos derivados do perfil, pilares/portais e recorte de terreno. Colisores e hidráulica não dependem do renderer.
4. Playground 3D opt-in, time de frame e captura móvel; validação do responsável antes de substituir a apresentação antiga.
5. UrbanSystem e postes brasileiros, usando malhas, materiais, luzes e integração dos mesmos contratos.

Limites da primeira fatia: trechos retilíneos autorados de largura constante; junções não colineares/em T não resolvidas; sem material texturizado, luz indireta física, sombras, WebGPU, terreno ou colisores 3D. Não homologado.

## Diagnóstico de navegador
`packages/playground/renderer3d-smoke.html` e `scripts/renderer3d-browser.mjs` usam o grafo real e o backend WebGL2. O teste verifica pixels em dois níveis com ordem de submissão invertida, amostragem fora do cruzamento, mudança de material por chuva e erro GL; a imagem é apenas evidência diagnóstica. Workflow dedicado `renderer3d-browser.yml` publica captura e métricas. O Chromium local não possui seu binário executável neste ambiente; a tentativa pelo navegador remoto também não alcançou o servidor Vite. Portanto o smoke GPU local não foi concluído; aguardar execução real do workflow. Typecheck e os 267 testes de unidade/integração locais passaram. Não há benchmark ou baseline de imagens aprovado.
