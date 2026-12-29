# Pessoas e sociedade — especificação de escopo

Versão 2.0. Todos os itens foram aprovados como escopo, não como implementação. Estado técnico: não auditado. Dependências/integrações são relações conceituais; reconciliar com contratos reais. Aplicar os padrões da Constituição. A prova específica abaixo complementa os gates comuns; não os substitui.

## SOC01 — Human
- **Escopo:** Personagens, aparência diversa, idades, habilidades, locomoção e estados.
- **Relações:** FND02,FND06,FND04.
- **Aceitação específica:** Caminhar, interagir, embarcar e ocupar ambientes com animação e colisões coerentes.
- **Estado:** não verificado.

## SOC02 — NPC Intelligence
- **Escopo:** Percepção, decisões, objetivos, rotinas, memória limitada e replanejamento.
- **Relações:** SOC01,FND03,GAM05.
- **Aceitação específica:** NPC reage a mudanças, reprograma rotas e não fica preso em ciclos.
- **Estado:** não verificado.

## SOC03 — Population
- **Escopo:** Demografia, nascimentos, envelhecimento, migração e residência.
- **Relações:** SOC01,URB05.
- **Aceitação específica:** Mudanças populacionais reproduzíveis e capacidade residencial coerente.
- **Estado:** não verificado.

## SOC04 — Family
- **Escopo:** Vínculos familiares, cuidadores, lares e relacionamentos.
- **Relações:** SOC01,SOC03.
- **Aceitação específica:** Relações e domicílios persistem; eventos atualizam vínculos coerentemente.
- **Estado:** não verificado.

## SOC05 — Needs
- **Escopo:** Fome, sede, sono, higiene, conforto e satisfação.
- **Relações:** SOC01,SOC02.
- **Aceitação específica:** Necessidades orientam rotinas e se recuperam ao usar serviços.
- **Estado:** não verificado.

## SOC06 — Emotions
- **Escopo:** Humor, personalidade, preferências e reações contextuais.
- **Relações:** SOC01,SOC05.
- **Aceitação específica:** Estados variam com eventos sem oscilações artificiais, com limites.
- **Estado:** não verificado.

## SOC07 — Health
- **Escopo:** Saúde, fadiga, doenças, ferimentos, tratamento e recuperação abstratos.
- **Relações:** SOC01,SOC05.
- **Aceitação específica:** Eventos ambientais alteram estado e recuperação segue regras configuradas.
- **Estado:** não verificado.

## SOC08 — Education
- **Escopo:** Escolas, universidades, aulas, matrículas, horários e aprendizado.
- **Relações:** SOC01,SOC03,URB04.
- **Aceitação específica:** Estudantes frequentam e evoluem conforme capacidade e calendário.
- **Estado:** não verificado.

## SOC09 — Employment
- **Escopo:** Profissões, vagas, turnos, contratação e produção laboral.
- **Relações:** SOC01,SOC03,URB04.
- **Aceitação específica:** Trabalhadores deslocam-se, cumprem turnos e registram produção.
- **Estado:** não verificado.

## SOC10 — Social
- **Escopo:** Amizades, grupos, conversas, convivência e espaços públicos.
- **Relações:** SOC01,SOC06.
- **Aceitação específica:** Interações alteram relações de modo persistente e contextual.
- **Estado:** não verificado.

## SOC11 — Crime
- **Escopo:** Eventos ficcionais abstratos de infrações, risco, impactos e investigação sistêmica.
- **Relações:** SOC03,SOC10,FND03.
- **Aceitação específica:** Eventos parametrizados geram notificações e consequências sem detalhar métodos reais.
- **Estado:** não verificado.

## SOC12 — Police
- **Escopo:** Patrulhamento, atendimento, segurança pública e encaminhamentos abstratos.
- **Relações:** SOC11,MOB06.
- **Aceitação específica:** Chamados produzem resposta priorizada e registro de atendimento.
- **Estado:** não verificado.

## SOC13 — Emergency
- **Escopo:** Bombeiros, ambulâncias, resgate, evacuação e triagem abstrata.
- **Relações:** SOC07,NAT11,NAT12,MOB06.
- **Aceitação específica:** Resposta a incidentes com rotas disponíveis, capacidade e resolução registrada.
- **Estado:** não verificado.

## SOC14 — Government
- **Escopo:** Administração, políticas configuráveis, serviços, orçamento e planejamento.
- **Relações:** SOC03,URB05,ECO01.
- **Aceitação específica:** Mudanças de política refletem nos serviços e orçamento simulado.
- **Estado:** não verificado.

## SOC15 — Crowd
- **Escopo:** Grupos, densidade, fluxo de pedestres, filas e dispersão.
- **Relações:** SOC01,SOC02,GAM05.
- **Aceitação específica:** Multidão evita obstáculos, respeita capacidade e mantém desempenho.
- **Estado:** não verificado.

## SOC16 — Accessibility
- **Escopo:** Rotas acessíveis, rampas, travessias, elevadores e necessidades de mobilidade.
- **Relações:** SOC01,URB01,URB16,GAM05.
- **Aceitação específica:** Agentes com perfis distintos usam rotas válidas e não são enviados a caminhos inacessíveis.
- **Estado:** não verificado.
