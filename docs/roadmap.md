# RAKA — roadmap mestre de requisitos e homologação

Este índice evita perder os requisitos aprovados ao longo do projeto. Estado significa fundação documentada ou implementada, nunca homologação integral por CI verde. Os documentos de design e aceitação mantêm os critérios específicos. O objetivo é completar cada área com evidência de integração, testes, documentação e validação em dispositivos de referência.

| Área | Estado / próxima entrega | Referência |
|---|---|---|
| Core, ECS, Runtime, câmera, input, colisões e navegação | Fundações em código; fluxo inicial de cena v1 Studio → Player/ECS → Playground com elevação e seleção de superfícies; integração de entidades jogáveis, física e cenas geográficas pendente | [Arquitetura](architecture-audit.md), [cenas](acceptance/scene-pipeline.md) |
| Graphics, animação, iluminação, sombras, partículas, pós-processamento e atmosfera | Fundações e smoke tests; validar profundidade, oclusão, poses independentes, GPU, memória e regressão visual | [Graphics](advanced-graphics.md), [animação](skeletal-animation-validation.md) |
| GeoWorld / World Generator / Road System | Importação offline, grade e prévia de chunks, clima de pavimento em demonstração; cidade real, persistência e streaming físico pendentes | [GeoWorld](acceptance/geoworld-import-chunks.md), [World Generator](design/world-generator.md), [integração](acceptance/world-integration.md) |
| Elevação e infraestrutura urbana | Terreno, rampas, escadas, pontes, calçadas, bueiros, postes, trânsito, pedestres, buracos e lombadas | [Elevação](design/terrain-elevation.md), [urbano](design/urban-system.md), [buracos](design/road-potholes.md), [lombadas](design/road-speed-bumps.md), [pavimento](design/road-surface-materials.md) |
| Clima, água e vegetação | Transições, precipitação, rajadas, raios determinísticos, trovões espaciais com atraso, flash reduzido, Studio/Playground; água em grade, maré, rio/lago/praia e drenagem; material Pixi e laboratório WebGL2; efeitos elétricos, vegetação, integração GeoWorld e física de água avançada pendentes | [Tempestades](design/storm-system.md), [Aceitação](acceptance/storm-system.md), [Água](design/water-system.md), [Atmosfera](atmosphere.md) |
| Gameplay, quests, inventário, crafting, economia, construção, diálogo, relacionamentos, save e IA/multiplayer | Fundações; integrar em cenas de demonstração, persistência, edição e testes de jogo | [Qualidade](quality.md) |
| Brazilian Play | 14 adaptações jogáveis por turnos, exportação Studio, Playground e replay; física contínua, sprites, áudio, variantes regionais, minijogos em cena, controles/gamepad e E2E em hardware real pendentes | [Design](design/brazilian-play.md), [Aceitação](acceptance/brazilian-play.md) |
| Sports Toolkit | Futebol, basquete, vôlei, corrida, skate; física, IA, placar, regras e templates | [Esportes](design/sports-toolkit.md) |
| Brazilian Regional Cuisine | Pacote opcional: alimentos, ingredientes, receitas, variantes regionais, preparo, estabelecimentos, consumo e economia; implementação pendente | [Culinária](design/brazilian-regional-cuisine.md) |
| Cultural & Religious Heritage | Pacote opcional: arquitetura, tradições culturais/religiosas plurais, celebrações, calendários, procissões, NPCs e eventos; sem atribuir crenças a indivíduos nem associar religiões reais ao mal | [Patrimônio cultural](design/cultural-religious-heritage.md) |
| Brazilian Folklore | Pacote opcional, narrativas e entidades originais inspiradas no folclore; validação cultural, fontes e licenças pendentes | [Folclore](design/brazilian-folklore.md) |
| Story Editor, Cinematics, horror/paranormal e áudio | Roteiro, gatilhos, pistas, diálogos, câmera, suspense adaptativo, eventos, acessibilidade, áudio espacial e integração; toolkit opcional | [Horror](design/paranormal-horror-toolkit.md) |
| Studio, Player, Playground, SDK | Editor completo, 2D/2.5D, lifecycle, APIs públicas e adaptadores; React, React Native e Flutter requerem integração e testes reais | [SDK mobile](mobile-sdk.md) |
| RAKA Hub, Cloud, Marketplace, Analytics e Ads | Requisitos de produto; arquitetura, consentimento, segurança, CI/CD, distribuição, licenciamento e testes pendentes | [Aceitação geral](acceptance/raka-1.0-integrated-qualification.md) |

## Regras de entrega
Cada correção precisa de teste de regressão. Avaliar unitário, integração, E2E, visual, desempenho/stress, compatibilidade, segurança, persistência e determinismo por módulo. Não confundir smoke test de navegador com validação em dispositivo móvel real. Preservar a decisão de manter o estresse com 100 personagens fora do bloqueio 1.0, sem declarar multidões homologadas. A meta de 30 FPS permanece para os cenários de referência acordados.

TaquaCity é um jogo posterior, não uma dependência da engine. Pacotes culturais, esportivos e de terror devem ficar opcionais; dados reais precisam de proveniência e licenças, e elementos procedurais devem ser identificados.
