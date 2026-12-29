# Desempenho
Medir FPS, tempos de quadro, CPU, GPU e memória em cenários representativos. Registrar hardware, resolução, quantidade de entidades e percentis. Usar culling, batching, pooling e níveis de detalhe quando comprovadamente úteis. Definir metas por plataforma antes da homologação; não inventar benchmarks.

## Orçamento e perfil
Fixar antes da execução o dispositivo, resolução, FPS-alvo, entidades, densidade e sistemas ativos. Como referência inicial de discussão, 60 FPS equivale a 16,67 ms por frame; 30 FPS a 33,33 ms. Não são metas homologadas para hardware desconhecido. Registrar warmup, duração, seed, frame time (p50/p95/p99), CPU/GPU quando disponíveis, heap, GC, draw calls e entidades ativas. Testar cenário nominal e stress comparável à versão anterior. Permitir simulação em níveis de fidelidade, com atualização distante reduzida, sem romper estado lógico. O orçamento de picos e tolerância de regressão precisam de aprovação por plataforma.
