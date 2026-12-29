# CORE-010 / FND04 / SOC02 — navegação ponderada e estado ambiental

29/12/2026 — recorte P0 (física/navegação). Dependente do PR #17 no fluxo de integração; preserva 2D/2.5D. Sem homologação de tráfego, física de veículos, pedestres em multidão ou segurança humana real.

## Contrato

- findPath continua A* cardinal, retorna endpoints inclusive ou null. Fila de prioridade binária reduz manutenção da fronteira de ordenação completa para inserção/remoção O(log n); desempate por menor f, menor g e entrada mais recente, compatível com a política unitária anterior. Manhattan permanece heurística admissível/consistente porque custo de entrada em cada tile é no mínimo 1.
- costAt(x,y) é opcional: relativo à travessia cardinal, 1..1000, finito, cacheado uma vez por célula durante a busca. Default 1. isBlocked continua decisão absoluta, sem permitir passagem só por aumentar custo. Callbacks devem ler snapshot estável no contexto síncrono. Valida dimensões/budget e limita expansões a 1 milhão por chamada (default 10000).
- DisasterWorldSession planeja evacuação com o mesmo SurfaceImpact que integra água, pavimento/aderência, vegetação e desastres. Custo relativo = (1 + 2 * risk) / max(0,15, min(1, speedFactor)), com risk = max(hazard, clamp(depth / 0,30)); parâmetros são calibração de jogo, não recomendação de evacuação real. Destinos perigosos e células bloqueadas continuam excluídos. Nenhuma duplicação de solver. A busca continua limitada a 512 expansões e 2 novos planejamentos por tick; custo é amostrado ao planejar, não replano contínuo a cada variação.
- Mantém fallback e preserva o cenário de 6 pessoas do Studio/Playground; esta ainda é navegação por células para demo, sem ocupação dinâmica/colisão entre agentes, regras de travessia de rua, multidões ou malha navegável multinível.

## Evidências

- 3 regressões pathfinding: detour de menor custo, limites e snapshots, comparação com Dijkstra em 30 mapas ponderados de seed determinística.
- Integração do Player: corredor de água de 0,25 m ainda transitável, caminho seco alternativo escolhido; agente chega ao abrigo e balanço hidráulico permanece dentro de 1e-6 m³. Cenário histórico dos seis agentes (intensidade 0,85 e 10 s simulados) mantido.
- Local Node 24.24.0: 311 testes em 93 arquivos, typecheck e builds Studio/Playground aprovados (inclui PR #17).
- Microbenchmark `node scripts/benchmark-pathfinding.mjs`: Linux x64, paralelismo lógico 9, grid sintético 90×90 com obstáculo periódico; caminho de 179 células exatamente igual à referência. 7 buscas alternadas, mediana referência de ordenação 14,682 ms, heap 6,484 ms; variação heap 3,496–9,579 ms. Não é orçamento de frame, não mede custo real de consulta hidráulica, GPU ou dispositivo físico.

## Gates

E0/E1: regra e dependências explícitas; E2/E3: testes locais acima; E4: browser existente pendente (sem nova arte); E5: microbenchmark parcial, stress integrado e hardware pendentes. E6: não homologado. PR #17 foi impedido de executar CI por bloqueio de cobrança/limite do GitHub; não mesclar sem CI e demais gates. Não contornar cobrança nem alterar workflows/gates para obter status verde.
