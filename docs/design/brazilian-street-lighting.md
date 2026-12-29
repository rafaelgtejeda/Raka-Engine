# Iluminação pública brasileira — especificação planejada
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
- Estado: planejado; nenhuma geração, iluminação ou física de postes homologada.
