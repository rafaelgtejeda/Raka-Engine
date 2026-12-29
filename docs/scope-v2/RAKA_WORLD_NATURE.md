# Mundo e natureza — especificação de escopo

Versão 2.0. Todos os itens foram aprovados como escopo, não como implementação. Estado técnico: não auditado. Dependências/integrações são relações conceituais; reconciliar com contratos reais. Aplicar os padrões da Constituição. A prova específica abaixo complementa os gates comuns; não os substitui.

## NAT01 — GeoWorld
- **Escopo:** Coordenadas, mapas, chunks, elevação, regiões e escala.
- **Relações:** FND01,FND09.
- **Aceitação específica:** Conversões consistentes coordenada-tela-mundo e continuidade entre chunks.
- **Estado:** não verificado.

## NAT02 — Terrain
- **Escopo:** Solo, relevo, encostas, tipos de superfície, erosão e colisão.
- **Relações:** NAT01,FND04,FND05.
- **Aceitação específica:** Movimento e água respeitam inclinação e limites; sem emendas visuais.
- **Estado:** não verificado.

## NAT03 — Water
- **Escopo:** Rios, lagos, mar, praias, ondas, marés, correntes, profundidade, inundação e flutuabilidade.
- **Relações:** NAT01,NAT02,FND04,FND05.
- **Aceitação específica:** Ondas e retorno à praia visíveis; volume/fluxo dentro das tolerâncias documentadas; chuva e navegação integradas.
- **Estado:** não verificado.

## NAT04 — Weather
- **Escopo:** Chuva, granizo, neve, tempestades, vento, umidade, temperatura e visibilidade.
- **Relações:** NAT01,FND03,FND12.
- **Aceitação específica:** Chuva visível e parametrizável altera solo, água, aderência e sensação ambiental.
- **Estado:** não verificado.

## NAT05 — Seasons
- **Escopo:** Calendário sazonal, temperatura, precipitação, ciclos biológicos e variação por latitude.
- **Relações:** NAT04,NAT01.
- **Aceitação específica:** Mudanças sazonais coerentes com perfis regionais e vegetação.
- **Estado:** não verificado.

## NAT06 — Day & Night
- **Escopo:** Tempo civil simulado, sol, lua, sombras, iluminação e horários.
- **Relações:** FND01,FND05,NAT01.
- **Aceitação específica:** Transição contínua e sincronização com iluminação urbana e rotinas.
- **Estado:** não verificado.

## NAT07 — Biomes
- **Escopo:** Amazônia, Cerrado, Mata Atlântica, Caatinga, Pantanal, Pampa e outros biomas mundiais parametrizáveis.
- **Relações:** NAT02,NAT04,NAT05.
- **Aceitação específica:** Distribuição coerente de solo, flora, fauna e clima por região.
- **Estado:** não verificado.

## NAT08 — Vegetation
- **Escopo:** Árvores, florestas, gramíneas, flores, crescimento, vento e propagação.
- **Relações:** NAT07,NAT02,FND05.
- **Aceitação específica:** Geração por semente, fases de crescimento, resposta a água e fogo.
- **Estado:** não verificado.

## NAT09 — Wildlife
- **Escopo:** Fauna terrestre, aquática e aérea, locomoção, alimentação, reprodução e migração.
- **Relações:** NAT07,NAT03,NAT08,FND04.
- **Aceitação específica:** Espécies respeitam habitat, necessidades e obstáculos.
- **Estado:** não verificado.

## NAT10 — Ecosystem
- **Escopo:** Cadeias alimentares, recursos, populações, capacidade de suporte e equilíbrio.
- **Relações:** NAT08,NAT09,NAT05.
- **Aceitação específica:** Simulação de abundância e escassez sem explosão numérica não configurada.
- **Estado:** não verificado.

## NAT11 — Natural Disasters
- **Escopo:** Enchentes, deslizamentos, secas, terremotos, tsunamis, tornados, furacões e outros eventos regionais.
- **Relações:** NAT02,NAT03,NAT04,NAT13,FND03.
- **Aceitação específica:** Impactos propagam por terreno, edificações, rotas, agentes e recuperação.
- **Estado:** não verificado.

## NAT12 — Fire
- **Escopo:** Combustão, ignição, propagação, umidade, combustível, fumaça e extinção.
- **Relações:** NAT04,NAT08,FND12.
- **Aceitação específica:** Fogo reage ao vento e à água; propagação e extinção respeitam parâmetros.
- **Estado:** não verificado.

## NAT13 — Geology
- **Escopo:** Rochas, minerais, camadas, estabilidade, erosão e recursos subterrâneos.
- **Relações:** NAT01,NAT02.
- **Aceitação específica:** Distribuição reproduzível e estabilidade das camadas após alterações.
- **Estado:** não verificado.

## NAT14 — Atmosphere
- **Escopo:** Nuvens, neblina, bruma, visibilidade e composição atmosférica visual.
- **Relações:** NAT04,NAT06,FND05.
- **Aceitação específica:** Transições consistentes sem cintilação e com influência na visibilidade.
- **Estado:** não verificado.

## NAT15 — Environmental Pollution
- **Escopo:** Poluição de ar, água, solo e ruído, fontes e dissipação.
- **Relações:** NAT03,NAT04,NAT14.
- **Aceitação específica:** Fontes, difusão e recuperação mensuráveis; efeitos ambientais configuráveis.
- **Estado:** não verificado.
