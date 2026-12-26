# RAKA 1.0 — Plano de homologação

Nenhum módulo é homologado apenas por compilar ou passar no CI geral. Registrar commit, ambiente, cenário, métricas, evidências e resultado por módulo.

| Módulo | Evidência requerida | Estado inicial |
|---|---|---|
| Animação | 1/10/100 personagens, poses, IK, profundidade, memória | Em validação; 100 personagens ~4,45 FPS no último teste conhecido; meta >=30 FPS no cenário headless |
| Iluminação e sombras | luz dinâmica, oclusão, sobreposição, regressão visual | Pendente de evidência específica |
| Clima | transições, chuva, vento, relâmpagos, trovões, acessibilidade | Pendente de evidência específica |
| Partículas e pós-processamento | emissão, limites, composição, regressão visual | Pendente de evidência específica |
| Áudio | espacialização, mixagem, ciclo de vida | Pendente de evidência específica |
| Física | colisões, estabilidade, determinismo quando aplicável | Pendente de evidência específica |
| Vegetação | distribuição, vento, interação, sombras, desempenho | Planejado |
| Studio | desktop, tablet, celular; editores de roteiro e vegetação | Planejado; verificar implementação |
| Analytics e Ads | eventos, consentimento, integração por plataforma | Planejado |

## Protocolo
1. Inventariar implementação e testes existentes; não presumir cobertura.
2. Criar cenários isolados reproduzíveis e testes de regressão funcional e visual.
3. Medir FPS, tempos de frame e memória após aquecimento, em execuções repetidas; verificar crescimento de memória após ciclos de carga e descarte.
4. Validar navegador desktop e dispositivos Android/iOS reais; distinguir resultados headless de GPU real. Definir limites específicos por perfil antes de aprovar.
5. Executar cenário integrado com personagens, iluminação, clima, vegetação, partículas, áudio e física; registrar capturas, métricas e erros.
6. Corrigir regressões e repetir testes; somente marcar aprovado com evidências vinculadas. Recursos planejados não contam como implementados.

## Ordem inicial
Concluir animação, inventariar os demais módulos e estabelecer testes isolados, implementar requisitos novos, validar integração e compatibilidade. A meta de 30 FPS com 100 personagens não pode ser satisfeita reduzindo silenciosamente a carga do cenário.
