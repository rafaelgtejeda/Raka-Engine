# RAKA Road Multilevel — fundação autorada

## Contrato
`GeoProjectOptions.levels` é opcional e retrocompatível com GeoWorld v1. Contém nós com ID e coordenadas métricas XYZ relativas à origem e trechos com IDs, endpoints, material, largura, tipo (ground, bridge, viaduct, tunnel, ramp), direção opcional, espessura do tabuleiro e altura livre do túnel. A referência vertical deve ser a mesma da região hidráulica. Não são inferidas alturas de OSM/GeoJSON nem estruturas reais. Os dados validados são persistidos, não as células derivadas.

O grafo usa exclusivamente IDs compartilhados: cruzamentos em XY, mesmo com Z igual, não criam ligações. `route` retorna uma rota de menor número de segmentos, respeitando mão única; uma rotatória pode ser descrita por trechos unidirecionais, ainda sem geometria de faixas/fluxo. `at` devolve todos os pavimentos sob a posição, ordenados por altura; `sample` usa distância 3D e inclinação; `headroom` é o menor vão até a face inferior de um tabuleiro sobreposto ou teto autorado. Não é um solver de colisão estrutural. Limites defensivos: 4.096 nós/trechos, 128 trechos por bin, bins de 64 metros, orçamento 100.000 referências, grade longitudinal limitada a 25% como configuração inicial de jogo, não norma.

## Integração
- O RoadNetwork mantém a rede de células 2D e a nova topologia autorada; os consumidores antigos não mudam. O clima avança as duas redes pelo mesmo `RoadNetwork.step` (incluindo a chamada de desastres e água). Túneis não recebem chuva solar/direta.
- GeoWorldSession expõe consulta dos níveis, rota e amostra veicular. A altura do veículo pode bloquear uma passagem por vão insuficiente. Água superficial só altera aderência se alcançar a altitude da via; não altera o balanço hidráulico. O túnel ainda não recebe água de portais; não é seguro interpretar isso como imunidade real a enchentes.
- A rede autorada não cria, por enquanto, entidades ECS por tabuleiro, nem reclassifica solo/bioma, não solicita malha de terreno ao importador, não conecta drenagem de túneis nem aplica dano estrutural de desastres. A conexão com água é leitura do estado e clima compartilhado, não transferência de massa.
- Amenidades/placas/semáforos da rede 2D continuam intactos, mas não são automaticamente duplicados em cada nível. Navegação multinível é um grafo separado; filtro por volume e passo contínuo implementados conforme [contrato de colisão](../acceptance/level-body-collision.md). Integração com agentes ECS, editor Studio, corpos móveis, rampas curvas, streaming e rotatórias com prioridades permanece pendente.

## Aceitação inicial
Testes de cruzamento isolado, vão livre, sentido único, interpolação de rampas, round-trip GeoWorld, água por altitude, clima de túnel, e preservação de sessão inválida. O playground é sintético e usa os métodos GeoWorldSession; a renderização 2.5D e motorista são demonstrativos. Necessária validação visual, desempenho em dispositivo e integração real com física e desastres antes de homologação integral.

