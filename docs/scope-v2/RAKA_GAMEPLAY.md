# Desenvolvimento de jogos — especificação de escopo

Versão 2.0. Todos os itens foram aprovados como escopo, não como implementação. Estado técnico: não auditado. Dependências/integrações são relações conceituais; reconciliar com contratos reais. Aplicar os padrões da Constituição. A prova específica abaixo complementa os gates comuns; não os substitui.

## GAM01 — Quest
- **Escopo:** Missões, objetivos, pré-requisitos, progresso e recompensas.
- **Relações:** FND03,ECO08.
- **Aceitação específica:** Missões não duplicam recompensas; persistem e se recuperam de falhas.
- **Estado:** não verificado.

## GAM02 — Dialogue
- **Escopo:** Conversas ramificadas, escolhas, condições e localização.
- **Relações:** FND03,GAM09.
- **Aceitação específica:** Ramos válidos, estados consistentes e escolhas acessíveis.
- **Estado:** não verificado.

## GAM03 — Combat
- **Escopo:** Combate ficcional configurável, estados, colisões, dano abstrato e feedback.
- **Relações:** FND04,FND06,FND03.
- **Aceitação específica:** Regras e feedback consistentes, sem dano duplicado ou colisões fantasmas.
- **Estado:** não verificado.

## GAM04 — Interaction
- **Escopo:** Seleção, proximidade, ações, uso de objetos e feedback.
- **Relações:** FND10,FND04,FND03.
- **Aceitação específica:** Ação respeita alcance, disponibilidade e contexto.
- **Estado:** não verificado.

## GAM05 — Navigation
- **Escopo:** Grafos, pathfinding, caminhos multicamada, obstáculos dinâmicos e acessibilidade.
- **Relações:** NAT02,URB01,FND04.
- **Aceitação específica:** Rotas válidas entre níveis; replaneja diante de interdição e custos.
- **Estado:** não verificado.

## GAM06 — Procedural Generation
- **Escopo:** Mundos, mapas, terrenos, cidades, cenários e distribuição por sementes.
- **Relações:** NAT01,NAT07,URB05.
- **Aceitação específica:** Mesma semente reproduz resultado; valida conectividade e ocupação.
- **Estado:** não verificado.

## GAM07 — Save & Load
- **Escopo:** Snapshots, versionamento, migração, autosave e integridade.
- **Relações:** FND02,FND09,FND03.
- **Aceitação específica:** Salvar/carregar preserva entidades e estados; corrupção é detectada.
- **Estado:** não verificado.

## GAM08 — Multiplayer
- **Escopo:** Autoridade, sincronização, comandos, replicação, latência e reconexão.
- **Relações:** FND01,FND02,FND03,GAM07.
- **Aceitação específica:** Clientes convergem ao estado autorizado; comandos inválidos rejeitados.
- **Estado:** não verificado.

## GAM09 — Localization
- **Escopo:** Idiomas, pluralização, números, datas, fontes e fallback.
- **Relações:** FND08.
- **Aceitação específica:** Troca de idioma sem textos quebrados ou chaves ausentes.
- **Estado:** não verificado.

## GAM10 — UI
- **Escopo:** HUD, menus, layouts adaptativos, foco, feedback e acessibilidade.
- **Relações:** FND10,FND05,GAM09.
- **Aceitação específica:** Operável por teclado/toque, escala e resoluções sem recorte.
- **Estado:** não verificado.

## GAM11 — Cinematic
- **Escopo:** Sequências, timeline, câmera, diálogos, transições e controle.
- **Relações:** FND06,FND07,FND11,GAM02.
- **Aceitação específica:** Sequências podem pausar/pular e restauram estado de controle.
- **Estado:** não verificado.

## GAM12 — Modding
- **Escopo:** Pacotes de mods, manifests, permissões, sandbox e compatibilidade.
- **Relações:** FND08,GAM13.
- **Aceitação específica:** Mods incompatíveis são rejeitados; falhas não corrompem saves.
- **Estado:** não verificado.

## GAM13 — Scripting
- **Escopo:** API de comportamentos, eventos, limites de execução, sandbox e diagnóstico.
- **Relações:** FND03,FND02.
- **Aceitação específica:** Scripts têm orçamento e permissões; erro isolado não derruba runtime.
- **Estado:** não verificado.
