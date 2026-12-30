# Colisão contínua de ponto — recorte CORE-007/008/009

2026-12-30 — entrega incremental sobre o recorte de lifecycle. Mantém projeção isométrica 2D/2.5D; não introduz renderização 3D.

## Contrato

- `sweepGrid(from, to, options)`: coordenadas contínuas em unidades de célula, centros inteiros, convenção `Math.round`. Consulta todas as células atravessadas e ambas as vizinhas ortogonais no cruzamento diagonal exato; uma trajetória ao longo da borda pertence à célula arredondada.
- A ocupação é produzida pelo cenário (obstáculo, limite ou perigo), compartilhada com o A*. A física não altera a grade. Retorna `clear`, `blocked` (célula) ou `budget` (não avançar). Entradas inválidas geram erro; orçamento máximo de 4096 cruzamentos e coordenadas finitas de magnitude até 2^30.
- `moveTowardsOnGrid` conserva a API de movimento existente e rejeita integralmente o passo quando a varredura não está livre. Velocidade em células/s, delta em segundos. O runtime preserva seu passo fixo.
- Playground aplica o fator de movimento existente de água e via, revalida ocupação e cancela rota bloqueada. Evacuação consulta perigos atuais, permite sair da célula inicial perigosa sem autorizar entrada em novas células perigosas e invalida rota bloqueada.

## Evidências locais

- Typecheck e builds de Playground/Studio aprovados; 313 testes em 94 arquivos (12 adicionais ao recorte anterior).
- Sete testes da varredura, quatro de movimento/runtime/superfície e um teste adicional de evacuação integrada.
- Smoke de mundo e smoke de desastres em Chromium headless (software). Ver [métricas de mundo](evidence/continuous-grid-collision/world-browser-metrics.json), [desastres](evidence/continuous-grid-collision/disaster-browser-metrics.json) e capturas [interditado](evidence/continuous-grid-collision/blocked.png) e [liberado](evidence/continuous-grid-collision/cleared.png). Asserções: agente em x=1 para antes de y=2,5; rota liberada chega a (1,5); ausência de erros JavaScript. Smoke de desastre preserva exportação, inundação, evacuação e demais cenários existentes.

## Gates

| Gate | Situação neste recorte |
|---|---|
| E0 | Escopo localizado definido |
| E1 | API e implementação localizadas |
| E2 | Testes unitários e regressões locais aprovados |
| E3 | Integrações e dois smokes locais aprovados |
| E4 | Pendente benchmark/hardware de referência e regressão visual completa |
| E5 | Pendente revisão e validação humana |
| E6 | Não homologado; CI remoto específico a confirmar |

Limites: colisor de ponto, não representa o volume do sprite; não há deslizamento, resolução de contato, forças, massa, corpos rígidos, suspensão ou separação por nível. Não cobre todos os consumidores de movimento. Não há medição de FPS em hardware de referência. O cenário visual é diagnóstico técnico, não arte final.

## Teste manual

Na raiz: `npm install`, `npm run dev -w @raka/playground`; abrir o endereço local indicado pelo Vite. Na página inicial, marcar **Interditar passagem**, clicar **Testar travessia** e observar o personagem amarelo parar antes da barreira vermelha. Desmarcar e repetir: deve alcançar o destino. Testar também clique em tile livre, chuva, secagem e a página de desastres. Registrar dispositivo, FPS, falhas visuais e observações antes de homologar.
