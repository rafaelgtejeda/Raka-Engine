# RAKA 1.0 — critérios de entrega

Decisão de 26/12/2026: o teste de estresse com 100 personagens simultâneos permanece no backlog de otimização, sem bloquear a versão 1.0. Preservar o cache e a instrumentação existentes; não declarar suporte homologado a multidões.

## Próxima entrega: integração jogável

- Inventariar os pacotes existentes e verificar suas APIs públicas antes de implementar novos módulos.
- Integrar Studio, Player e Playground ao workspace conforme suas estruturas reais, sem duplicar o runtime.
- Validar uma cena isométrica representativa com câmera, entrada, colisão, navegação, animação e ordenação de profundidade.
- Usar 1 e 10 personagens como cenários iniciais de regressão; ajustar a carga conforme o primeiro jogo. Meta proposta: 30 FPS estáveis em hardware de referência documentado.
- Executar typecheck, testes unitários e smoke test de navegador; validar também em computador com GPU e dispositivo móvel real.
- Registrar resultados, limitações e instruções de reprodução antes de marcar cada módulo como homologado.

## Escopo posterior

- Otimização de multidões: 100 personagens, profiling de GPU e batching.
- Toolkit paranormal e terror: módulos opcionais, desacoplados do núcleo.

Este documento define critérios e prioridades, não certifica implementação ou resultados de testes.
