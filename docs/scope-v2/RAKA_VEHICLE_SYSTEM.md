# RAKA Vehicle & Mobility System
Versão 1.0 — especificação normativa; implementação não verificada.

## Escopo obrigatório
- Rodoviário: carros, utilitários, motos, scooters, bicicletas, ônibus, micro-ônibus, caminhões, carretas, veículos de emergência, agrícolas e de construção.
- Ferroviário: locomotivas a vapor, diesel e elétricas, trens de passageiros e carga, metrôs, VLTs, bondes e alta velocidade; trilhos, desvios, blocos, estações, túneis, pontes e passagens de nível.
- Aquático: barcos, lanchas, veleiros, canoas, caiaques, jet skis, navios cargueiros, cruzeiros, balsas, rebocadores, pesqueiros e submarinos; portos, canais e atracadouros.
- Aéreo: aviões comerciais, particulares, agrícolas e cargueiros, helicópteros, drones, balões e planadores; aeroportos, pistas, hangares e helipontos.

## Arquitetura proposta
Vehicle Core mantém identidade, estado, massa, energia, ocupantes, carga, danos e ciclo de vida. Adaptadores Road, Rail, Marine e Aviation implementam dinâmica e restrições próprias. Traffic & Mobility coordena rotas multimodais, reservas de infraestrutura, horários, prioridades e transferências. Contratos tipados e eventos versionados; dependências explícitas, sem ciclos entre módulos. Catálogo configurável de veículos e parâmetros, sem valores de balanceamento espalhados pelo código.

## Física e comportamento
- Rodoviário: aderência, frenagem, suspensão, inclinação, buracos, lombadas, derrapagem e colisões; equilíbrio simplificado para duas rodas.
- Ferroviário: composição, acoplamento, curvas, rampas, frenagem, ocupação de blocos e sinalização; impedir conflitos de rota.
- Aquático: empuxo, arrasto, calado, ondas, correntes, marés, vento, encalhe e profundidade; submarinos com controle de profundidade.
- Aéreo: sustentação, arrasto, empuxo, altitude, vento, turbulência, decolagem, pouso e voo pairado quando aplicável.
- Simulação em passo fixo, interpolação visual e parâmetros calibráveis; aproximações físicas documentadas e testadas.

## Mobilidade e integração
Motoristas, pilotos, passageiros e pedestres; embarque, desembarque, capacidade, carga, horários e itinerários. IA respeita sinalização, prioridades, obstáculos, animais e interdições. Integração com clima, água, terreno, ruas, construções, desastres, economia, energia, áudio, iluminação, navegação e animação. Eventos de colisão, mudança de rota, falha, chegada e transferência devem ter consumidores definidos e testes de integração. Combustível, recarga, manutenção e desgaste configuráveis.

## Gráficos e desempenho
Exclusivamente foco em 2D, 2.5D e isometria; nenhum modelo 3D obrigatório. Sprites direcionais, ordenação por profundidade, oclusão, sombras, luzes, reflexos e animações de rodas, portas, hélices e componentes. Altitude e profundidade são estados de simulação projetados na renderização. Atlas, batching, culling, pooling, níveis de detalhe e frequência de atualização adaptativa; medir FPS, tempo de frame, memória e quantidade de entidades em dispositivos de referência. Não prometer metas sem medições.

## Playground e critérios de aceitação
- [ ] Cenário rodoviário com cruzamentos, lombadas, chuva e emergência.
- [ ] Cenário ferroviário com metrô, trem de carga, desvios e passagem de nível.
- [ ] Cenário aquático com barcos, navios, ondas e porto.
- [ ] Cenário aéreo com avião, helicóptero, vento e pouso.
- [ ] Cenário multimodal com transferência de passageiros e cargas.
- [ ] Testes unitários de dinâmica, capacidade, energia e estados.
- [ ] Testes de integração de clima, física, pessoas, animais e desastres.
- [ ] Testes de conflitos de rota, colisões, estabilidade e determinismo.
- [ ] Validação visual de oclusão, animações e ausência de flickering.
- [ ] Benchmark reproduzível e comparação contra regressões.
- [ ] Documentação de APIs, configuração, limitações e exemplos.
- [ ] Homologação com evidências, não apenas CI verde.
