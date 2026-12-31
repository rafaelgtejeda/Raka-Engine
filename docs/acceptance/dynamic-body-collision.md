# Colisão contínua entre entidades móveis — FND04 / FND02 / GAM05 / SOC / MOB

Estado: implementação parcial, não E6/H. Base PR #23 (354 Vitest/99 arquivos, 22/22 workflows verdes), arquitetura exclusivamente 2D/2.5D.

## Contrato e invariantes
- `DynamicBody`: ID estável, centro XY em tiles e `GridVolume` (semi-extensões XY em tiles, altura bottom/top no mesmo datum usado pela região). Sem corpo 3D, orientação livre ou mudança vertical dentro do tick. Validação de dimensões, IDs e coordenadas; rejeita nascimento sobre outro corpo. Contato XY conta como colisão, contato só vertical permitido.
- `movingVolumeContact(a,aTo,b,bTo)`: tempo normalizado de primeiro contato (0..1) via velocidade relativa e expansão AABB, ou null. Verifica todo o intervalo, incluindo troca de posições, cruzamento intermediário e corpos estacionários, não apenas endpoints. Sem física de choque/impulso.
- `DynamicBodyIndex`: índice espacial em bins de 4 tiles, até 1.024 corpos, 4.096 bins por varredura, 32.768 referências consultadas e 100.000 referências indexadas. Budget excedido = recusa atômica. Cada corpo ainda não processado é tratado estacionário; cada movimento aceito reserva trajetória com tempo relativo. Prioridade determinística (empate de contato por ID), uma tentativa de movimento dinâmico por tick. Conservador: não presume que um corpo irá sair do caminho; pode recusar movimentos coordenados que uma solução simultânea mais sofisticada aceitaria. Índice transitório; `beginStep` recompõe início no endpoint; `body` retorna cópia e `canOccupy` consulta ocupação atual, excluindo ID próprio. A consulta de movimento revalida reservas. `tryAdd` também verifica trajetória reservada.
- `moveDynamicVolumeTowardsOnGrid`: proprietário da posição é o índice durante o tick; mesma consulta de volume estático (mapa/hazards) antes do sweep dinâmico. Recusa não modifica posição. Escape ambiental nunca permite atravessar outra entidade. `GridMovementResult.sweep` representa geometria estática; campo `dynamic` indica resultado corpo/corpo ou not-checked.
- `KinematicBodySystem` (movement) integra ECS: componentes pose, intent (opcional, entidades sem intent são sólidas), outcome. Cada tick usa snapshot dos corpos vivos, valida intent, cria índice, processa em ordem rotativa, escreve resultados após consultas. Destruição/detach são observados no próximo tick; não exige que renderizador avance simulação. Produtor de ambiente fornece callback estável e puro; alvo e velocidade em tiles/s. Sem controlador de rota, tráfego, suspensão, física por massa ou movimentação vertical. Exemplo:
```ts
const system = new KinematicBodySystem();
const entity = runtime.world.create();
runtime.world.set(entity, system.pose, {position:{x:1,y:1}, volume:{halfWidth:.2,halfDepth:.2,bottom:0,top:1.8}});
runtime.world.set(entity, system.intent, {target:{x:4,y:1}, speed:2});
runtime.addSystem((world, dt) => system.step(world, dt, {isBlocked:(_id,x,y) => grid.isBlocked(x,y)}));
```

## Integração com evacuação e Playground
- `DisasterWorldSession` usa a ocupação dinâmica quando o footprint métrico está configurado. Modo por ponto legado mantém comportamento. Água, vegetação, edificações e desastres continuam autoridades estáticas e ambientais. A* consulta a ocupação atual; espera local de até quatro ticks diante de outro corpo antes de replanejar, prioridade rotativa e preferência por abrigo próximo; não garante resolução de todos os congestionamentos.
- Entrada em abrigo: entidade em interior abstrato (`insideShelter`), não mantém corpo externo; reserva de entrada ocupa o tick completo. Visual oculta sprite interior (não usa deslocamento fictício), HUD informa total exterior/interior. Se abrigo fica perigoso, os ocupantes mudam para evacuação e esperam materializar no portal quando o volume estiver livre. Contagem permanece conservada. Interior sem capacidade configurável, sem planta física e sem corredor modelado; futuro sistema de edifícios. `citizenOccupancy()` expõe contagem de espera, conflitos (recusas) e budget; conflito não significa sobreposição.
- Playground principal: "Colisão entre entidades" executa no Runtime/ECS dois corpos cruzando em um tick; nível igual bloqueia a segunda trajetória, alturas distintas liberam. Marcadores 2.5D diagnósticos, não sprites finais. Browser smoke compara os dois casos. Playground de desastres preserva seis evacuados em 10 s; testa ausência de sprites fantasmas nos abrigos e conta interior/exterior.
- A integração com veículos reais, rede de faixas, transições métricas de LevelRoadNetwork, pedestres urbanos, curvas, oclusão final, capacidades de abrigos, deadlock global, multidões em vias densas e salvamento ainda não foi implementada.

## Evidência e limites
- 17 novos testes: 9 pair/índice, 1 movimento, 3 ECS, 3 evacuação e 1 cenário integrado com verificação de todos os pares durante os 40 ticks. 84 testes focados locais aprovados via Node 24.24.0 e adaptador Node/assert (não Vitest); typecheck dos módulos centrais aprovado. CI própria e capturas de navegador pendentes ao commit.
- Microbenchmark CPU em Linux/Node 24.24.0, ECS + intenção + índice + movimento, 120 ticks/lote, 7 lotes após 2 aquecimentos, espaço esparso, zero bloqueios: 32 corpos mediana 0,065 ms/tick, 100 corpos 0,198 ms/tick, 256 corpos 0,544 ms/tick. Script `scripts/benchmark-dynamic-bodies.mjs` com resolver TS. Não representa FPS, GPU, memória, dispositivo alvo nem carga de tráfego congestionado.
- Não há certificação de segurança para evacuação real; parâmetros pertencem à simulação de jogo.
