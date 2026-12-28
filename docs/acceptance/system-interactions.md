# Matriz de integração — evidências iniciais (2026-12-28)

Este é um registro incremental, não uma certificação. Sistemas devem comunicar efeitos relevantes por contratos explícitos, sem dependências circulares. Não presentes = pendentes; não presumir relações aprovadas.

| Produtor | Consumidor | Contrato / efeito | Evidência disponível | Pendente |
|---|---|---|---|---|
| Clima | Pavimento | RoadNetwork.step / molhamento, aderência | road-weather.test.ts, geoworld.test.ts | visual e hardware |
| Água | Pavimento e nível viário | GeoWorldSession.vehicleRoadAt / levelVehicleAt / profundidade e movimento | road-levels-integration.test.ts, geoworld.test.ts | retenção subcélula, água em portais |
| Vias | Navegação multinível | LevelRoadNetwork.route / IDs e mão única | road-levels.test.ts | integração ECS e agentes |
| Infraestrutura | Veículos | vehicleRoadAt / fase, perfil, velocidade, aderência | road-infrastructure.test.ts | controlador, parada e suspensão |
| Desastre | Vias / água / vegetação | estado compartilhado em GeoWorld; impactos | disaster.test.ts, geoworld.test.ts | dano estrutural por nível |
| Vias, terreno | Construções e postes | lotes, acessos e altura | — | geração, energia e colisão |
| Pessoas | Trânsito, construções, economia | demanda, travessias, ocupação | — | agentes, regras e testes |
| Biomas, água, clima | Animais | habitat, água, risco, necessidades | — | catálogo, comportamento e testes |
| Relógio e energia | Iluminação e veículos | luminosidade e estado de rede | — | integração postes e veículos |
| Pessoas, animais | Desastres e navegação | evacuação e replanejamento | — | agentes integrados |

Ordem atual: o runtime é autoridade do tempo, RoadNetwork é autoridade de condição e infraestrutura viária, GeoWorldSession compõe consultas; renderizadores só consomem estado. Unidades de nível: metros; fixtures: célula global e deslocamento em metros; velocidade de consulta: km/h; duração: segundos. O projeto v1 admite módulos opcionais ausentes. Importação inválida não deve substituir a sessão válida. Matriz deve ser ampliada em cada entrega; confirmar CI da branch atual, testes visuais, dispositivo real, persistência e orçamento de frame antes de H.
