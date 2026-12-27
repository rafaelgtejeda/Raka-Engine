# RAKA Water System

Primeira integração 2D/2.5D: pacote opcional `@raka/water`, material de água Pixi e laboratório de superfícies WebGL2 (fallback Canvas2D), editor de pincel e configurações versionadas no Studio.

## Simulação
Grade métrica limitada a 64×64 células. Profundidade, relevo, infiltração, drenos, chuva/evaporação (mm/h), fonte de contorno e maré. Fluxos de quatro vizinhos calculados por diferença de nível hidráulico, profundidade e condutância; todas as transferências são aplicadas em conjunto, limitadas pela disponibilidade do doador. Balanço em m³: armazenamento, chuva, entrada/saída de contorno, infiltração, evaporação, drenagem e excesso além de 20 m. Não representa CFD, ondas individuais ou previsão de inundação real. Passos limitados a 10 s e subdivididos até .25 s. Velocidades normalizadas/limitadas para o jogo, não medições reais de corrente.

- **Praia/oceano:** terreno costeiro sintético, profundidade crescente, contorno marítimo com maré senoidal, avanço/recuo na margem. Período de 120 s no preset diagnóstico (configurável até 100000 s).
- **Rio:** canal sintético sinuoso, desnível, entrada e saída com nível imposto, correnteza aproximada.
- **Lago:** bacia fechada e margem rasa; equilíbrio inicial.
- **Urbano:** chuva cria poças e escoa para áreas baixas, dreno e infiltração. Na cena principal Playground, clima e chuva física compartilham a transição Weather System, escala de demonstração ×30; profundidade reduz velocidade do personagem, sem física de natação ou bloqueio de passagem.
- Wetness decai ao secar. Ripple visual por toque, até oito eventos ativos. Sem simular cada gota.

## Renderização
`agua.html` abre na praia com shader procedural WebGL2 vista aérea: cores por profundidade, transparência aproximada, ondas superficiais, caustics aproximadas, glints de céu (sem captura real de reflexos), espuma de rebentação, areia seca/molhada, maré e chuva. Ondas/run-up visual não alteram o balanço físico e não são uma simulação 3D. Perfis leve/equilibrado/cinematográfico reduzem resolução e octavas de ruído; Canvas2D simplificado para falta de WebGL2. Cenas sintéticas sem uso de foto estática ou dataset real. Pixi utiliza estilo leve por célula com transparência, brilho e espuma, preservando o renderer isométrico e oclusão existente; não é o shader completo do laboratório.

Studio permite alterar profundidade, elevação, infiltração e drenagem por célula, amplitude/período da maré, condutância, exportação JSON. Playground importa com validação antes de trocar configuração, limite 600 KB e cancelamento de importações obsoletas.

## Pendências
Ondas oceânicas 3D, altura de onda física, reflexo real de objetos/refração, geometria costeira contínua e DEM real, água integrada ao GeoWorld/streaming de chunks, áudio ambiental e natação/flutuação, corrente de objetos/personagens, persistência da sessão, edição do contorno e dos níveis, oclusão/relevo avançados, perfis de memória/FPS medidos e teste GPU/device real. Não declarar fotorrealismo ou homologação integral por um smoke test.
