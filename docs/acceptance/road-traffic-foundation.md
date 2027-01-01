# Fundação veicular e trânsito autorado — VEH / ROAD-011 / ROAD-012 / MOB

Estado: parcial (A/F), não H ou E6. Base PR #24, head `14253c88ed90bcced9e9f640ee39dea9ac26f03c`: 371 testes, 22/22 workflows success. A arquitetura permanece exclusivamente 2D/2.5D.

## Contrato
- `VehicleCatalog` valida e congela classes configuráveis (dimensões em m, massa kg, velocidade m/s, aceleração e frenagem m/s², ocupantes e carga kg). Seis exemplos: carro, moto, bicicleta, ônibus, caminhão e emergência; tipos adicionais configuráveis. Massa, capacidade e carga são metadados/limites, não forças de tração, consumo ou transferência de passageiros.
- `RoadTrafficSession` em Player: faixas autoradas retas, paralelas ou perpendiculares, orientação explícita, deslocamento lateral e largura em m, velocidade km/h; valida mapeamento por célula de via, limites de trabalho e corredores sobrepostos. Não infere faixas legais de OSM. Até 128 faixas, 256 células/faixa, 4.096 células somadas, 128 registros de veículos (inclusive chegados), 128 corpos externos. Identidade ECS e catálogos validados; nascimento em via fechada, interseção ou corpo/intervalo ocupado é recusado. `despawn` libera registro, `dispose` remove componentes/entidades.
- Tick fixo de até 0,25 s. RoadNetwork é autoridade de condições e fases; água é autoridade de profundidade. Por faixa, processa da frente para trás e alterna prioridade entre faixas. Envelope de frenagem, headway, distância mínima, cap de posição na linha, espera PARE configurável, semáforo vermelho/amarelo, reserva conservadora de cruzamento durante o tick e liberação de veículo já comprometido. Fronteira de fim de faixa representa saída explícita (não há transição/teleporte para outra faixa). Confirma posição com sweep de volume e índice dinâmico; colisão é recusa, não impulso ou dano. `hardStops` registra quando a proteção de posição exige correção de velocidade além do modelo; não promete frenagem suave sob mudança súbita.
- Aderência local, água e irregularidade autorada alteram envelope de velocidade; aceleração vertical é `curvatura × velocidade²`, não suspensão. Interdição por água (limite configurável), vegetação ou desastre impede entrada; se uma interdição surgir sob o veículo, ele aguarda reabertura. Limite de velocidade autorado persiste até outro sinal; não é validação do CTB.
- Travessia usa ocupação externa estacionária por tick, com volume/altura, independentemente de nível sem contato vertical. Não é movimento simultâneo pedestre/veículo nem fase pedonal. Não cria novo relógio. O caller avança clima/sinais primeiro e depois trânsito. Restrições de callbacks: snapshot estável, não alterar world nem avançar entidades durante o tick. O índice de segurança é reconstruído; não há solver global de deadlock.

## Integração
```ts
const traffic = session.enableRoadTraffic(catalog, [
  {id:"leste",from:{x:1,y:5},to:{x:11,y:5},
   offsetMeters:1.8,widthMeters:3.2,limitKmh:36}
]);
traffic.spawn({id:"carro-1",laneId:"leste",classId:"car",
               distanceMeters:0,occupants:1,cargoKg:0});
// Do sistema de passo fixo do jogo:
session.advanceClimate(weather, dt);
traffic.step(dt); // dt <= .25 s
const vehicles = traffic.vehicles();
```
GeoWorld usa seu Runtime/ECS, RoadNetwork, waterAt, vegetação e desastre, inclusive após selecionar chunk. Substituição válida do mapa ou clear elimina a sessão; uma importação inválida a preserva. A API não registra scheduler automático nem persiste catálogos/faixas no formato Studio. Corpos externos podem ser fornecidos pelo incorporador; movimento de pessoas exige orquestração única futura.

## Playground e evidência
`trafego.html` usa o mesmo controlador, RoadNetwork, WaterSimulation e roadArtwork. Quatro veículos com volumes métricos coloridos (diagnóstico, **não sprites finais**), semáforo, avanço determinístico, execução contínua, chuva, travessia estacionária, interdição e reset. Browser smoke verifica vermelho/parada, liberação, molhamento, chegada e reset, captura desktop/mobile. Fixtures sintéticas, não levantamento geográfico.
- 11 novos testes Vitest (catálogo 2, controlador/GeoWorld 8, cenário 1); suíte completa local 382/382, 105 arquivos. Typecheck e build Playground locais aprovados com dependências já instaladas (Vite 7.3.8, Node 24.24.0); CI do novo commit ainda pendente. Chromium local indisponível (executável interno ausente); capturas via CI a conferir.
- CPU microbenchmark: Node 24.24.0, 4 veículos, 143 células de água, clima/chão/trânsito, 120 ticks por lote, 7 lotes após 2 aquecimentos; mediana 0,050 ms/tick (0,036–0,089), script `scripts/benchmark-road-traffic.mjs` com resolver TS. Não é benchmark de GPU, FPS, memória, dispositivo móvel ou tráfego denso. Orçamento de frame de 30 FPS e stress precisam prova em hardware.
- Testa invariantes de classificação, rejeição de configuração, nascimento, capacidade, espera, filas e sweep entre pares, limite, lombada, água/interdição/reabertura, ciclo GeoWorld e chuva. Sem persistência, rede, execução de scripts de usuário ou novas permissões. 

## Pendências
Curvas, rotatórias, mudança de faixa, transições de nível/portais, preferência regional completa (incluindo emergência), ultrapassagem, estacionamento, rotas e replanejamento, luzes, sons, sprites finais, suspensão/tração/danos, consumo, passageiros/cargas/serviços e demanda, pedestres móveis em uma reserva comum, animais, sincronização com Studio/save, stress/deadlock/LOD e validação em dispositivos reais. Transporte ferroviário, marítimo e aéreo continuam em tarefas próprias. Nenhum requisito foi marcado H.

### Inspeção visual inicial e correção
- Commit `7709e01117acaa6b981a572913e5b64a36a51a1c`, Quality [52994840620](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52994840620): 382/382 testes e builds. [World Browser](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52994840728), [artefato](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52994840728/artifacts/18342615889), SHA-256 conferido; parada a 32,55 m e 0 m/s aos 5 s, retomada a 47,09 m aos 10 s; chuva/4 chegadas/zero pageerrors; capturas desktop/mobile inspecionadas.
- Observado: chão futuro ocultava parte do volume em posições fracionárias; viewport mobile muito alto para a largura. Adicionada camada de renderização opt-in para overlays **exclusivamente em plano sem edifícios/níveis**, ordenando os próprios atores por profundidade e mantendo o comportamento anterior para cenas sem camada. Altura responsiva reduzida; nova regressão de ordem. A correção requer nova captura. Pintura de travessias em cruzamento ainda não tem metadados de aproximação e é intencionalmente suprimida pelo roadArtwork; HUD e ocupação física continuam funcionais.

### ROAD-011 / VEH-004 / VEH-007 — saída interditada (01/01/2027)

A revisão anterior `ec3befbd` concluiu 22/22 execuções (11 push e 11 pull_request). [Quality](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52995290959) registrou 383/383 testes e os dois builds. O [artefato World Browser da PR](https://github.com/rafaelgtejeda/Raka-Engine/actions/runs/52995291016/artifacts/18342316721) foi conferido pelo SHA-256 `45c1f201a6faeadc337a5f4e3dbb9b13475c62c78a0dfbaf3f414e89ac078449`. Nas capturas de desktop e celular, os veículos aparecem sobre o piso. O cenário cobria sinal, chuva e travessia. Faltava verificar a saída bloqueada.

**Falha reproduzida.** A reserva considerava o líder da fila, mas uma interdição após o cruzamento permitia ao veículo parar dentro dele. Na malha de 10 m, o carro avançava até 52,55 m com a primeira célula de saída fechada. Com uma célula livre antes do alagamento, o ônibus de 11 m avançava até 59,25 m e deixava 1,25 m da traseira no cruzamento.

**Critério.** Antes de entrar, a posição de parada permitida pela primeira interdição deve deixar a traseira fora da área controlada. Se faltar espaço, o controlador recua o limite de avanço até a linha de entrada e repete a comparação para travessias contíguas. Usa o comprimento da classe, a margem de parada e o mesmo snapshot de bloqueios e profundidade do tick. O percurso adicional ocorre uma vez por veículo quando há bloqueio e é limitado pelas células da faixa. Sem nova configuração no Player, dependências, persistência ou permissões.

**Como verificar.** Em `trafego.html`, reinicie, marque “Bloquear saída leste” e avance seis vezes 5 s. Aos 30 s o carro azul deve aguardar a 42,55 m e 0 m/s mesmo com X verde. O ônibus espera atrás dele e ambos os veículos transversais chegam. Desmarque a opção e avance mais 60 s para conferir 4/4 chegadas. “Via interditada” mantém o bloqueio original uma célula adiante.

- Duas regressões falharam antes da correção. A suíte também cobre espaço suficiente para o carro (62,55 m) mas insuficiente para o ônibus (39,25 m), sentido inverso, travessias adjacentes, bloqueio tardio e reabertura.
- Localmente, 388/388 testes em 105 arquivos, typecheck, builds Studio e Playground e `scripts/world-browser.mjs` aprovados. Chromium 158, zero pageerrors. Capturas de saída fechada e viewport móvel revisadas. O workflow registra `world-browser-traffic-blocked-exit.png` e `traffic.exitClosure` nas métricas.
- Microbenchmark local em Node 24.24.0, cenário de quatro veículos com chuva e travessia ocupada, mediana de 0,049 ms/tick em sete lotes de 120 ticks após dois de aquecimento. A medição cobre CPU nesse cenário, sem estimar FPS ou custo de tráfego denso.

**Limite.** Se a saída fechar depois de o veículo entrar, ele pode reter a reserva até reabrir. O controlador não reposiciona o veículo para trás. Rotas alternativas, coordenação com pedestres móveis, prevenção global de impasses, arte final e ensaios em hardware continuam pendentes. Estado parcial.
