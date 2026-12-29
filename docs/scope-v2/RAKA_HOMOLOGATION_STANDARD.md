# Homologação
Estados: não verificado, em desenvolvimento, CI aprovado, validação parcial, homologado ou bloqueado. Exigir commit identificado, testes relevantes, evidência visual, integração, desempenho e registro de pendências. CI aprovado isoladamente não autoriza homologação integral.

## Gates obrigatórios por ID
- E0 — escopo e requisitos aceitos; critérios específicos e dependências registrados.
- E1 — implementação e revisão: commit/PR, documentação, contrato e compatibilidade.
- E2 — testes unitários/relevantes: comando, logs, resultado e casos extremos.
- E3 — integração: cenário entre sistemas e validação de regressões.
- E4 — visual e funcional no playground: versão, seed/configuração, capturas ou vídeo; quando não aplicável, justificar e demonstrar comportamento por teste/harness.
- E5 — desempenho e estabilidade: device, duração, métricas e comparação; aprovar orçamento.
- E6 — homologação: evidência de todos os gates necessários, pendências resolvidas ou exceções formalmente aceitas.
Estados de cada gate: não verificado, pendente, aprovado, falhou, não aplicável justificado. CI é apenas uma evidência de E2/E3 conforme cobertura; não aprova automaticamente E4/E5/E6. Não emitir percentual de homologação sem denominador e evidências consistentes.
## Registro mínimo
ID | prioridade | status | branch/commit | PR/workflow | evidências E0–E6 | limitações | próximo passo | responsável | data.
Se não houver execução de workflow, não inventar resultado. Notificações de acompanhamento apenas após conclusão nova, sem repetir resultados já comunicados. Diferenciar pendência, falha e CI verde de homologação.
