# Gate de qualidade profissional
Aplicável a todos os módulos, sem substituir critérios específicos existentes. O objetivo não é certificação de sistemas reais; os parâmetros urbanos são de simulação.

## Evidência obrigatória por entrega
| Gate | Evidência |
|---|---|
| Escopo | ID do checklist, requisitos, cenários e limites explícitos |
| Arquitetura | Contratos autoritativos, migração, integração e ausência de duplicação de simulação |
| Código | Typecheck, testes unitários/integração, regressões reproduzíveis e entradas inválidas |
| Visual | Capturas do resultado real em vistas relevantes; continuidade geométrica, ausência de z-fighting/oclusão incorreta, escalas e materiais; revisão humana de referências |
| Desempenho | Dispositivo, navegador, tamanho de cena, perfil, resolução, p50/p95 de frame time, FPS, CPU/GPU/memória quando disponíveis; condições de medição |
| Aceitação | Commit, workflow e logs, pendências, aprovação explícita do responsável |

Para gráficos, cenários mínimos: dia/noite, seco/molhado, câmera próxima/distante, cruzamentos em níveis distintos, mobile/desktop; regressão de imagens com baseline aprovada e tolerância documentada. Captura sintética não comprova desempenho real. A automação deve falhar com imagem ausente, mas aprovação visual continua humana.

Meta inicial proposta (não medição nem garantia): 30 FPS no perfil baixo em aparelho Android de referência, 60 FPS no perfil alto em desktop de referência, com orçamento p95 de 33,3/16,7 ms respectivamente. Validar em sessões estáveis, documentar hardware, resolução, aquecimento e tamanho da cena antes de promover metas a critérios de release. Evitar regressão superior a 10% sobre baseline aprovada nas mesmas condições; se não há baseline, marcar pendente.

## Registro de evidências
- Commit, PR, IDs, escopo/limites.
- Resultados locais e CI separados; links para logs e artefatos.
- Configuração, cenas, sementes, capturas e dispositivos.
- Resultados de desempenho, não estimativas.
- Resultado por gate: aprovado, falhou, pendente ou não aplicável justificado.
- Aprovação do responsável; CI sozinho nunca é homologação H.
