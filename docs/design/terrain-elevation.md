# RAKA Terrain Elevation

Requisito aprovado; implementação e homologação pendentes. Escopo 2D/2.5D, sem renderer 3D nativo.

- Campo de altura Z sobre XY, interpolação de rampas e ladeiras, morros, montanhas, vales, escadas e pontes em camadas distintas.
- Projeção isométrica, ordenação por profundidade, oclusão, sombras e colisões coerentes com elevação.
- Navegação e física: inclinação máxima, velocidade em rampas, transições entre níveis, veículos e escoamento aproximado de água.
- World Generator: importar modelos digitais de elevação licenciados, reprojetar e alinhar com ruas OSM, registrar resolução e origem; não inventar precisão.
- Studio: pincéis elevar, rebaixar, suavizar, nivelar e editar rampas; chunks e níveis de detalhe.
- Homologação: ruas inclinadas, montanhas, pontes sobre vias, navegação, água, regressão visual e desempenho desktop/mobile. Piloto Taquaritinga. Preservar prioridade da homologação de animação.
