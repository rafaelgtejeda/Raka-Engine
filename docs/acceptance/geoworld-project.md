# GeoWorld project v1 — Studio → Player → Playground

## Contrato e escopo
O pacote `@raka/world` expõe `prepareGeoWorld`, `exportGeoWorldProject` e `openGeoWorldProject`. O formato JSON de autoria usa `format: "raka-geoworld"`, `version: 1` e contém:
- `source`: texto original GeoJSON/Overpass importado offline; não é um URL ou script a executar.
- `options`: origem WGS84 resolvida, metros/tile (1–1000), chunk (4/8/16/32), seed inteira, material de fallback e desgaste procedural.
- `provenance`: natureza declarada (sintética/externa), nome de fonte, atribuição e licença declaradas. Não certifica licenças; ausência de licença aparece como não informada. Overpass mantém automaticamente a atribuição OpenStreetMap, independentemente do texto declarado.

O importador usa o mesmo pipeline limitado de geometria/perfis/chunks da engine tanto no Studio quanto no Player. Coordenadas negativas, IDs estáveis, cruzamentos, materiais e defeitos procedurais são reconstruídos pelo documento e seed; nenhuma célula ou perfil derivado é confiado a partir de JSON externo. O projeto aceita até 18 Mi unidades de texto e o seletor de arquivo limita a 32 MiB, respeitando o limite original de 8 Mi unidades do documento geográfico. Importações inválidas preservam a prévia/mapa anterior.

O formato conserva **configuração de autoria**, não o estado da simulação. Molhamento, lama, gelo e aderência reiniciam no estado seco quando o arquivo é aberto novamente. Mudanças transitórias ficam no RoadNetwork durante a sessão. Não se presume uma licença de distribuição a partir de um arquivo importado.

## Reprodução
1. No Studio, selecionar GeoJSON/Overpass autorizado ou **Carregar exemplo sintético**. Preencher dados de origem, escala, seed, desgaste, chunk e informações de proveniência.
2. **Gerar prévia geográfica**. **Baixar projeto GeoWorld** exporta a última prévia gerada, não alterações de formulário ainda não aplicadas.
3. Reabrir pelo seletor **Importar projeto GeoWorld** no Studio; a origem resolvida, a configuração, a prévia e a fonte reaparecem.
4. Abrir `/geoworld.html` no Playground e selecionar o projeto exportado. O `GeoWorldSession` em `@raka/player` hidrata apenas células de via do chunk selecionado no Runtime/ECS. Outros componentes/entidades do Runtime são preservados.
5. Navegar pelos chunks; o renderizador Pixi mostra o material por célula em coordenadas locais do chunk (seleção apresenta as coordenadas globais). O fundo é uma grade de diagnóstico, não levantamento de terreno.
6. **Chuva (+60 s)** e **Sol (+60 s)** avançam explicitamente o tempo simulado no RoadNetwork global. A cor e o molhamento das vias mudam; a condição é mantida ao navegar entre chunks. Isso não é chuva visual nem dado meteorológico real. A simulação manual não depende do relógio de parede e não pretende simular drenagem física.

## Regressão e evidências
- `world/src/geo-project.test.ts`: round-trip do arquivo, origem, proveniência, determinismo, perfil/células/chunks, OSM, limites, rejeição e reset de clima.
- `player/src/geoworld.test.ts`: hidratação ECS de chunk, preservação de coordenadas e clima, simulação explicitamente avançada, substituição transacional, snapshots e outras entidades.
- Workflow **RAKA GeoWorld Project Browser**: exportação real do Studio, reimportação, hidratação e seleção no Playground, condição ao trocar de chunk, arquivo inválido e viewport móvel; capturas e métricas.
- Validação local em 2026-12-27: typecheck, 77 arquivos e 204 testes aprovados (19 novos), builds do Studio e Playground aprovados; navegador depende da execução CI.

## Limitações atuais
Importação continua offline e de linhas centrais rasterizadas, sem largura de pista, níveis de viaduto, altimetria real, terreno/água ou cidade real incluída. O índice geográfico permanece em memória; somente as entidades ECS do chunk ativo são removidas/criadas. Streaming físico de disco/rede, persistência de edição/estado climático, navegação de personagens e colisão geográfica, chuva visual, vegetação, compatibilidade e desempenho em GPU/dispositivos físicos são próximas entregas. Capturas headless e CI verde não são homologação integral.
