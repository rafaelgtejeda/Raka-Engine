# RAKA World Generator

Status: requisito aprovado; implementação e homologação pendentes.

## Fluxo
Pesquisar cidade por geocodificador configurável, selecionar região, importar dados vetoriais OpenStreetMap via Overpass ou extrato local, pré-visualizar e gerar mapa editável. Primeiro cenário piloto: Taquaritinga/SP, base de TaquaCity.

## Arquitetura
Adaptadores de origem independentes; normalização de vias, edifícios, água, vegetação e pontos de interesse; projeção de coordenadas para unidades locais; geração determinística por seed de tiles, colisões e objetos; divisão em chunks; exportação para formato de cena RAKA. Preservar edições manuais em camada separada. Modos fiel à geometria disponível, estilizado e fictício.

## Restrições
Dados OSM sob ODbL, atribuição e obrigações aplicáveis a bases derivadas; registrar origem e licença. Respeitar limites dos serviços públicos, cache e backoff; usar extratos locais para grandes áreas. Não presumir altura, fachada ou interior real quando ausentes; marcar elementos procedurais. Não depender de serviços externos durante execução do jogo.

## Aceitação
Importação reproduzível de região piloto, conectividade de ruas, geometria válida, colisões, edição manual, exportação offline, atribuição, testes de falhas e desempenho por chunk em desktop/mobile. Integrar vegetação, iluminação e clima após disponibilidade dos módulos. Não bloquear a otimização de animação em andamento.
