# Ferramentas profissionais — especificação de escopo

Versão 2.0. Todos os itens foram aprovados como escopo, não como implementação. Estado técnico: não auditado. Dependências/integrações são relações conceituais; reconciliar com contratos reais. Aplicar os padrões da Constituição. A prova específica abaixo complementa os gates comuns; não os substitui.

## TLS01 — World Editor
- **Escopo:** Edição de mapas, entidades, camadas, seleção, desfazer/refazer e previews.
- **Relações:** NAT01,FND09,GAM06.
- **Aceitação específica:** Alterações são reversíveis e exportadas sem perda de dados.
- **Estado:** não verificado.

## TLS02 — Terrain Editor
- **Escopo:** Pintura, altura, materiais, geometrias de solo e validação.
- **Relações:** NAT02,TLS01.
- **Aceitação específica:** Edições de superfície atualizam representação e colisão.
- **Estado:** não verificado.

## TLS03 — Road Editor
- **Escopo:** Desenho de vias, conexões, faixas, sinalização, pontes e túneis.
- **Relações:** URB01,URB03,TLS01.
- **Aceitação específica:** Detecta nós inválidos e marcações conflitantes antes da exportação.
- **Estado:** não verificado.

## TLS04 — Building Editor
- **Escopo:** Lotes, fachadas, interiores, portas, telhados e variantes.
- **Relações:** URB04,URB16,TLS01.
- **Aceitação específica:** Valida ocupação e acessos; preview de oclusão.
- **Estado:** não verificado.

## TLS05 — Sprite Editor
- **Escopo:** Recortes, pivôs, spritesheets, direções, metadados e previews.
- **Relações:** FND08,FND05.
- **Aceitação específica:** Importar/exportar preserva pivôs e frames sem vazamento de bordas.
- **Estado:** não verificado.

## TLS06 — Material Editor
- **Escopo:** Materiais 2D/2.5D, mapas de normal, emissivo, rugosidade e parametrização.
- **Relações:** FND05,FND08.
- **Aceitação específica:** Preview consistente com runtime e resposta à iluminação.
- **Estado:** não verificado.

## TLS07 — Shader Editor
- **Escopo:** Efeitos, parâmetros, validação e fallback.
- **Relações:** FND05,TLS06.
- **Aceitação específica:** Shader inválido gera diagnóstico e fallback sem travar.
- **Estado:** não verificado.

## TLS08 — Animation Editor
- **Escopo:** Timeline, keyframes, estados, eventos e blends.
- **Relações:** FND06,TLS05.
- **Aceitação específica:** Preview e runtime reproduzem a mesma sequência.
- **Estado:** não verificado.

## TLS09 — Particle Editor
- **Escopo:** Emissores, curvas, módulos, pooling e orçamento.
- **Relações:** FND12,FND05.
- **Aceitação específica:** Efeito editado reproduz o runtime e expõe custos.
- **Estado:** não verificado.

## TLS10 — Visual Scripting
- **Escopo:** Grafo de ações, condições e eventos com validação.
- **Relações:** GAM13,FND03.
- **Aceitação específica:** Detecta tipos incompatíveis e ciclos não permitidos.
- **Estado:** não verificado.

## TLS11 — Profiler
- **Escopo:** CPU, GPU, frame time, memória, entidades, draw calls e eventos.
- **Relações:** FND01,FND05.
- **Aceitação específica:** Medições exportáveis com cenário, versão e hardware identificados.
- **Estado:** não verificado.

## TLS12 — Debugger
- **Escopo:** Inspeção de estado, eventos, logs, breakpoints e diagnósticos.
- **Relações:** FND02,FND03,GAM13.
- **Aceitação específica:** Reproduz falha, identifica entidade e não altera estado sem comando.
- **Estado:** não verificado.

## TLS13 — Playground
- **Escopo:** Demonstrações isoladas e integradas, parâmetros, seed, reset e métricas.
- **Relações:** FND09,TLS11.
- **Aceitação específica:** Cenários reproduzíveis e versão identificada, com testes de casos extremos.
- **Estado:** não verificado.

## TLS14 — Plugin SDK
- **Escopo:** API versionada, extensões, contratos, exemplos e compatibilidade.
- **Relações:** FND08,GAM13,GAM12.
- **Aceitação específica:** Plugin exemplo instala, executa e remove sem regressão.
- **Estado:** não verificado.

## TLS15 — Asset Pipeline
- **Escopo:** Importação, validação de licenças, conversão, atlas, compressão e cache.
- **Relações:** FND08,TLS05.
- **Aceitação específica:** Pipeline determinístico detecta arquivos inválidos e gera assets reproduzíveis.
- **Estado:** não verificado.

## TLS16 — Build & Export
- **Escopo:** Builds por plataforma, configuração, empacotamento, otimização e distribuição.
- **Relações:** FND09,TLS15.
- **Aceitação específica:** Build reproduzível com smoke test em alvos declarados.
- **Estado:** não verificado.

## TLS17 — Automated Testing
- **Escopo:** Testes unitários, integração, regressão visual, performance e CI.
- **Relações:** FND01,FND03,TLS13.
- **Aceitação específica:** Falha proposital detectada; relatórios vinculam cenários, commit e resultados.
- **Estado:** não verificado.
