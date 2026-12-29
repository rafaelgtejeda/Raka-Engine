# Fundamentos da engine — especificação de escopo

Versão 2.0. Todos os itens foram aprovados como escopo, não como implementação. Estado técnico: não auditado. Dependências/integrações são relações conceituais; reconciliar com contratos reais. Aplicar os padrões da Constituição. A prova específica abaixo complementa os gates comuns; não os substitui.

## FND01 — Core
- **Escopo:** Ciclo de vida, relógio, jobs, passo fixo e pausa.
- **Relações:** —.
- **Aceitação específica:** Reprodução determinística com semente e comandos equivalentes; passo variável de renderização não altera simulação.
- **Estado:** não verificado.

## FND02 — ECS
- **Escopo:** Entidades, componentes, consultas, ciclo de vida e IDs estáveis.
- **Relações:** FND01.
- **Aceitação específica:** Criar, destruir e consultar entidades sem referências órfãs; benchmark de entidades.
- **Estado:** não verificado.

## FND03 — Event System
- **Escopo:** Eventos tipados, versionados, filas, ordenação e assinaturas.
- **Relações:** FND01,FND02.
- **Aceitação específica:** Teste de ordem, duplicidade, cancelamento e pressão da fila.
- **Estado:** não verificado.

## FND04 — Physics
- **Escopo:** Colisões, massa, forças, atrito, impulso e restrições adequados a 2D/2.5D.
- **Relações:** FND01,FND02.
- **Aceitação específica:** Corpos estáveis, colisões sem atravessamento indevido e integração com superfícies.
- **Estado:** não verificado.

## FND05 — Rendering
- **Escopo:** Sprites, camadas, materiais, iluminação, sombras, reflexos, composição e depth sorting.
- **Relações:** FND02,FND08.
- **Aceitação específica:** Cena isométrica sem cintilação, recortes ou artefatos de oclusão em movimento.
- **Estado:** não verificado.

## FND06 — Animation
- **Escopo:** Sprites direcionais, skeletal 2D, blends, máquinas de estado e eventos.
- **Relações:** FND02,FND05.
- **Aceitação específica:** Transições coerentes e sincronização dos eventos sem saltos.
- **Estado:** não verificado.

## FND07 — Camera
- **Escopo:** Projeção 2D/2.5D/isométrica, zoom, pan, follow, shake e limites.
- **Relações:** FND05.
- **Aceitação específica:** Selecionar e seguir entidades em diferentes escalas sem deslocamento incorreto.
- **Estado:** não verificado.

## FND08 — Asset Manager
- **Escopo:** Importação, cache, carregamento assíncrono, atlas, referências e descarte.
- **Relações:** FND01.
- **Aceitação específica:** Carregar/descarregar cenas repetidamente sem vazamento de memória.
- **Estado:** não verificado.

## FND09 — Scene Manager
- **Escopo:** Cenas, streaming, chunks, hierarquia e transições.
- **Relações:** FND02,FND08.
- **Aceitação específica:** Trocar cenas mantendo estado persistente e sem travamentos perceptíveis.
- **Estado:** não verificado.

## FND10 — Input
- **Escopo:** Mapeamento configurável de teclado, mouse, toque e gamepad.
- **Relações:** FND01.
- **Aceitação específica:** Comandos equivalentes nos dispositivos-alvo, sem entradas duplicadas.
- **Estado:** não verificado.

## FND11 — Audio
- **Escopo:** Mixagem, buses, fontes 2D/espaciais, ambientes, oclusão e volume.
- **Relações:** FND08,FND09.
- **Aceitação específica:** Volume e posição coerentes, sem saturação ou fontes órfãs.
- **Estado:** não verificado.

## FND12 — Particles
- **Escopo:** Emissores, pooling, vento, chuva, poeira, fumaça e faíscas.
- **Relações:** FND05,FND08.
- **Aceitação específica:** Stress test de emissões com custo limitado e descarte automático.
- **Estado:** não verificado.
