# Roadmap proposto
1. Auditar arquitetura e checklist existentes.
2. Corrigir regressões visuais e consolidar ruas, cruzamentos, lombadas e sinalização brasileira.
3. Validar água, clima, biomas e desastres integrados.
4. Evoluir construções, veículos, trânsito, pessoas e animais.
5. Expandir sistemas complementares.
Prioridades finais dependem da auditoria; não rebaixar pendências críticas.

## Áreas e macrofases
A sequência é recomendação técnica, não promessa de prazo. Não esperar a conclusão de uma área para testar integrações críticas de outras.
| Área | Total | Direção |
|---|---:|---|
| Fundamentos | 12 | Reconciliar core, ECS, contratos, runtime, renderização e física existentes |
| Mundo e natureza | 15 | Água, clima, terreno, biomas e desastres integrados |
| Urbanismo e infraestrutura | 16 | Revisar ruas/asfalto, cruzamentos, lombadas, pontes/túneis, construção e iluminação |
| Veículos e mobilidade | 11 | Mobilidade terrestre, ferroviária, aquática e aérea; rotas multimodais |
| Pessoas e sociedade | 16 | NPCs, fauna na natureza e pessoas em ambientes e transportes |
| Economia e produção | 13 | Inventário, produção, comércio e cadeias |
| Desenvolvimento de jogos | 13 | Sistemas reutilizáveis de jogo e persistência |
| Ferramentas profissionais | 17 | Ferramentas em paralelo, começando por testes, profiler e playground |
| Total | 113 | Sem exclusão de sistemas |

### Primeiro passo após anexar fontes
1. Ler repositório e checklist atuais, registrar branch e commit; identificar evidências por ID.
2. Mapear cada sistema para arquivos/pacotes existentes e regressões conhecidas. Não assumir ausência só porque um nome difere.
3. Confirmar prioridades: bloqueadores e altas primeiro; demais médias por padrão.
4. Retomar a prioridade real: ruas/asfalto e integração com água/clima, caso auditoria confirme que continuam pendentes.
5. A cada recorte, executar gates pertinentes, atualizar documentação, checklist e playgrounds; informar resultado e bloqueios concretos.
