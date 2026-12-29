# Integração
Definir produtores, consumidores, unidades, frequência e contratos de eventos. Exemplos: chuva altera aderência e água; alagamento afeta trânsito e navegação; desastres afetam construções e pessoas; biomas influenciam vegetação e animais. Testar propagação, ordem, recuperação e limites de custo. Interoperabilidade não exige acoplamento direto entre todos os módulos.

## Contrato mínimo por relação
Produtor; consumidor; dono do estado; tipo/versão; unidade; instante/tick; ID de entidade ou região; limites; ordem; política de duplicação; comportamento se serviço ausente; teste de contrato e integração. Emissões devem ser limitadas, observáveis e recuperáveis. Reações podem ser propagadas no próximo tick para evitar ciclos.
## Cenários transversais obrigatórios
| Cenário | Sistemas cooperantes | Evidência esperada |
|---|---|---|
| Chuva intensa na cidade | Clima, água, drenagem, vias, física, trânsito, pedestres | Água acumula, aderência diminui, rota desviada e recuperação após drenagem |
| Falta de energia noturna | Energia, eletricidade, iluminação, semáforos, edifícios | Apagão coerente, estado de sinalização seguro e restauração rastreável |
| Enchente e evacuação | Água, desastres, construções, pessoas, animais, emergência, transporte | Vias fechadas, rotas disponíveis, abrigos e recuperação contabilizados |
| Viagem multimodal | Pessoas, UI, ônibus, metrô, trem, aeroporto, porto, economia | Embarques, espera, capacidade, tarifa e destino coerentes |
| Cadeia produtiva | Agricultura, inventário, indústria, logística, comércio, finanças | Recursos e dinheiro conciliados, sem duplicações |
| Ecossistema sazonal | Biomas, água, estações, vegetação, fauna e clima | Crescimento, população e habitat respondem às condições |
| Mundo salvo e restaurado | Core, ECS, save/load, todos os domínios ativos | Estado consistente após reload e schema migrado |
| Stress integrado | Core, renderização, física, IA, tráfego, fauna, áudio e clima | Métricas e cenários reproduzíveis sem regressões não explicadas |
| Cenas em múltiplos níveis | Pontes, túneis, ruas, ferrovias, água, câmera, renderização | Colisões, seleção, navegação e oclusão respeitam os níveis |
