# Iluminação pública brasileira — fundação de primeira integração
A referência é visual e contextual, não certificação elétrica ou de engenharia civil. Dimensões, afastamentos e potência são parametrizáveis por catálogo, região e projeto; não inferir padrões legais de um modelo visual.

## Catálogo
- Poste de concreto circular ou duplo T, metálico e ornamental; braços simples, duplos ou curvos, luminárias LED e legadas de descarga. Modelos de rede elétrica com cruzetas, isoladores e transformadores opcionais, independentes da luminária.
- Dimensões, altura, tipo de fundação, braço, material PBR, desgaste, lâmpada, temperatura de cor e distribuição fotométrica autorável (perfil IES com origem/licença quando houver).
- Instalação em calçada, canteiro, praça e acostamento permitido pelo cenário, sem ocupar faixa de circulação, faixa de pedestre, acessos, lotes, obstáculos, rios ou vãos de viadutos. Respeitar a camada XYZ e espaçamento configurável; manter corredor de acessibilidade.

## Estados e integração
Geração determinística por trecho e ID, chunks sem duplicação. Terrain/GeoWorld define posição e elevação; RoadSystem fornece limites e interseções; UrbanSystem fornece acessos/ocupação; rede de energia determina disponibilidade; relógio/astronomia determina acionamento; iluminação consome intensidade e perfil; clima e desastre publicam impactos (não simulados duas vezes); física decide dano/queda e colisão. Persistir ID e estado, não malha derivada. Nunca simular cabos energizados reais como orientação de instalação.

## Qualidade e aceitação
- Testar determinismo, posição fora da pista e acessos, inclinação/elevação, chunks, circuitos desligados, ciclo de noite, chuva, tempestade e restauração.
- Testar geometria, cabos com flecha, sombras e reflexão no asfalto molhado; LOD/instancing, culling e orçamento de luzes (somente luzes próximas com sombras).
- Playground deve exibir dados reais de geração e energia. Comparar com referências urbanas brasileiras em dia/noite; verificar FPS/memória em mobile e desktop.
- Estado: **parcial**, implementação autorada, ainda sem homologação.

## Entrega autorada 2.5D
- `GeoProjectOptions.streetLamps` é opcional e retrocompatível; IDs, coordenadas globais inteiras, célula de via adjacente, modelo, altura em metros, circuito e procedência. Três silhuetas originais ilustrativas (concreto duplo T, circular, metal curvo). O autor confirma espaços livres: raster não prova existência de calçada, afastamento, norma ou autorização. Sem geração automática nesta etapa.
- `RoadNetwork.lighting` valida até 4096 postes; rejeita pista, posições/IDs repetidos, bordas de travessias e semáforos e sobreposição com vias multinível. `GeoWorldSession` consulta postes e mantém hora/circuito por sessão e entre chunks; desligamento ambiental enquanto profundidade >= 0,3 m ou perigo >= 0,65 (parâmetros de gameplay, não normas). Importação reinicia estado temporário. Não simula falha elétrica ou dano permanente.
- Colisão aproximada por célula integra evacuação e vegetação; edifícios de desastre não podem sobrepor poste. Sem volume preciso, áreas legais de acessibilidade, rede elétrica, cabos, física de queda ou persistência de falha. Água e perigo são consultados do estado já existente.
- Studio: JSON autorado e prévia diagnóstica; Playground: dia/noite, circuito ligado/desligado, sprites 2D reutilizados, luz colorida por perfil existente e marcações escurecidas com iluminação. Raio em metros convertido para tiles (limite visual 8 tiles); amostra halo de 8 tiles, até 128 sprites/chunk e orçamento de luzes da qualidade média (12). Chunks sem vias não são exibidos isoladamente; luz adjacente pode aparecer.
- Sem mapa de terreno/XYZ nos postes, fotometria IES, sombras/exposição realistas, reflexos, procedência de referência visual ou dispositivo real. Aprovação visual, integração completa e desempenho seguem pendentes.
