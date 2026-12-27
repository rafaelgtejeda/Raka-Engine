# GeoWorld — importação offline, chunks e prévia no Studio

## Contrato
O pacote `@raka/world` expõe `importRoadDocument(json, options)`, `RoadNetwork`, `RoadChunkIndex` e `RoadChunkWindow`. Não depende de Pixi, React, serviços de mapa ou conexão de rede.

- GeoJSON: FeatureCollection WGS84, somente Features de vias com tag `highway`, LineString ou MultiLineString. Coordenadas longitude/latitude; altitude não é consumida. Features que não são vias são ignoradas; geometrias de vias não suportadas ou inválidas interrompem a importação. IDs explícitos são preservados como identificadores de origem; partes recebem sufixos; quando não há ID, usa-se a posição da feature no arquivo.
- Overpass JSON: ways com tag `highway`, geometria inline (exportação com geometria) ou referências resolvíveis a nodes presentes no arquivo. Relações e áreas não são convertidas em vias.
- Materiais: tags conhecidas são agrupadas nos cinco materiais da engine e a tag original é guardada. Tags ausentes ou não reconhecidas usam um fallback explícito, registrado como `project-default`. O desgaste introduzido pelo projeto é procedural, não um levantamento de pavimento.
- Origem local fixa e metros por tile: use os mesmos parâmetros quando combinar regiões; a prévia usa o primeiro ponto se a origem não for informada. A projeção é local, de precisão limitada longe da origem, e rejeita latitudes fora de ±85°.
- Limites: tamanho máximo do texto de entrada 8 Mi unidades de código; o seletor de arquivo do Studio limita a 8 MiB; 100 mil elementos/pontos e orçamento de 100 mil passos de rasterização e 100 mil defeitos procedurais cumulativos. Divida cidades maiores em regiões e ajuste a resolução. O Raster atual é uma linha central conectada em grade, sem largura de pista ou separação de cruzamentos em níveis.
- Chunks: endereços globais inteiros, inclusive negativos, não duplicam células; perfis e condições do clima continuam no RoadNetwork. RoadChunkWindow calcula os conjuntos de entrada e saída de uma janela. Não descarrega simulação, nem carrega dados de disco ou rede ainda.

## Reproduzir no Studio
1. `npm install` e `npm run dev -w @raka/studio`.
2. Abrir GeoWorld; selecionar arquivo GeoJSON/Overpass autorizado ou clicar em Carregar exemplo sintético.
3. Configurar origem, escala, seed, desgaste, tamanho do chunk e material padrão; clicar em Gerar prévia geográfica.
4. Navegar pelos chunks. Cinza/terra/cascalho são cores de diagnóstico. A prévia é independente do editor existente; falhas de importação preservam a última prévia válida.
5. Para OSM, o Studio inclui atribuição “© OpenStreetMap contributors” e link de licença. Se GeoJSON for derivado do OSM, mantenha também sua atribuição; confira a licença do dataset e dos dados derivados antes de distribuir. O importador não baixa dados nem grava em serviços externos.

## Evidência requerida
- `geo-import.test.ts`: formatos, coordenadas, IDs, provenance, material, limites e rejeição de dados inválidos.
- `road-chunks.test.ts`: grade negativa/positiva, continuidade de IDs, janelas e persistência de clima.
- `geo-preview.test.ts`: prévia por chunk e origem, erros transacionais.
- Workflow RAKA GeoWorld Studio Browser: importação GeoJSON, arquivo Overpass, navegação, erro controlado, regressão do editor e viewport de celular. A validação em viewport móvel headless não equivale a dispositivo real.
- Workflow RAKA World Browser: preserva a regressão de ruas e clima com lookup por chunk.

## Continuidade
O projeto de autoria v1 agora preserva o arquivo de origem e parâmetros, permite reabrir no Studio e hidratar um chunk no Player. Consulte [GeoWorld project](geoworld-project.md). Não é um save do estado climático ou um sistema de streaming físico.

## Ainda pendente
Aquisição/importação de mapa real de Taquaritinga, verificação de cobertura e licenças, editor de geometria de vias persistente, integração do mapa com terreno/personagens, elevação, conexão com World Generator, carregamento/descarga física de setores, renderização de vias curvas e largura, materiais PBR, tráfego e navegação, otimização em GPU e dispositivos reais. Este recorte é uma base de importação e prévia, não homologação integral da engine.
