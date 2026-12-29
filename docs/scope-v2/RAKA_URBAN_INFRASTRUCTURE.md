# Urbanismo e infraestrutura — especificação de escopo

Versão 2.0. Todos os itens foram aprovados como escopo, não como implementação. Estado técnico: não auditado. Dependências/integrações são relações conceituais; reconciliar com contratos reais. Aplicar os padrões da Constituição. A prova específica abaixo complementa os gates comuns; não os substitui.

## URB01 — Road
- **Escopo:** Ruas, avenidas, rodovias, calçadas, faixas, cruzamentos, semáforos, placas, buracos, lombadas e drenagem superficial.
- **Relações:** NAT02,NAT04,FND04,FND05.
- **Aceitação específica:** Marcações não atravessam cruzamentos; parada correta, rampas e lombadas coerentes; testar seco e molhado.
- **Estado:** não verificado.

## URB02 — Railway
- **Escopo:** Trilhos, ferrovias, metrôs, desvios, estações, blocos e passagens de nível.
- **Relações:** NAT02,FND04,FND03.
- **Aceitação específica:** Grafo conectado e ocupação de blocos sem conflitos; passagens integradas a trânsito.
- **Estado:** não verificado.

## URB03 — Bridges & Tunnels
- **Escopo:** Pontes, viadutos, túneis, níveis de elevação, rampas e ligações.
- **Relações:** URB01,URB02,NAT02,NAT03.
- **Aceitação específica:** Níveis não conectados não colidem; navegação e oclusão respeitam entradas e saídas.
- **Estado:** não verificado.

## URB04 — Buildings
- **Escopo:** Casas, prédios, comércios, igrejas, escolas, hospitais, favelas e estilos regionais.
- **Relações:** NAT02,FND05,FND04.
- **Aceitação específica:** Implantação sem invadir vias; colisão, portas, telhados e fachadas coerentes.
- **Estado:** não verificado.

## URB05 — Urban Planning
- **Escopo:** Lotes, bairros, zoneamento, densidade, assentamentos formais e informais, expansão.
- **Relações:** URB01,URB04,NAT01.
- **Aceitação específica:** Geração respeita acessos, relevo, ocupação e parâmetros regionais.
- **Estado:** não verificado.

## URB06 — Electricity
- **Escopo:** Linhas, postes, subestações, capacidade e distribuição.
- **Relações:** URB05,FND03.
- **Aceitação específica:** Carga, falta e restauração de energia propagam aos consumidores.
- **Estado:** não verificado.

## URB07 — Street Lighting
- **Escopo:** Postes brasileiros e internacionais, luminárias, sombras, fotocélulas, falhas e energia.
- **Relações:** URB01,URB06,NAT06,FND05.
- **Aceitação específica:** Variação dia/noite, lâmpada falha sem luz fantasma, escala/postes coerentes.
- **Estado:** não verificado.

## URB08 — Water Supply
- **Escopo:** Captação, tratamento, reservatórios, tubulações, demanda e pressão abstrata.
- **Relações:** NAT03,URB04,URB06.
- **Aceitação específica:** Balanço de volume e atendimento à demanda; falhas e recuperação.
- **Estado:** não verificado.

## URB09 — Sewage
- **Escopo:** Coleta, tubulações, estações de tratamento e efluentes.
- **Relações:** URB04,URB08,NAT15.
- **Aceitação específica:** Fluxo sem mistura indevida com rede potável; vazamentos afetam ambiente.
- **Estado:** não verificado.

## URB10 — Drainage
- **Escopo:** Bocas de lobo, sarjetas, galerias, permeabilidade e vazão.
- **Relações:** URB01,NAT03,NAT04.
- **Aceitação específica:** Chuva intensa alaga quando capacidade é excedida; drenagem reduz água acumulada.
- **Estado:** não verificado.

## URB11 — Telecommunications
- **Escopo:** Redes cabeadas, sem fio e cobertura abstrata.
- **Relações:** URB04,URB06.
- **Aceitação específica:** Interrupções localizadas afetam cobertura e serviços dependentes.
- **Estado:** não verificado.

## URB12 — Waste Management
- **Escopo:** Coleta, contêineres, reciclagem, tratamento e descarte.
- **Relações:** URB01,URB04,NAT15.
- **Aceitação específica:** Resíduos acumulam com falta de coleta e são contabilizados na destinação.
- **Estado:** não verificado.

## URB13 — Airports
- **Escopo:** Pistas, taxiways, terminais, hangares, helipontos, sinalização e capacidade.
- **Relações:** NAT02,URB04,URB01.
- **Aceitação específica:** Rotas de solo válidas, reservas de pista e embarque em cenário multimodal.
- **Estado:** não verificado.

## URB14 — Ports
- **Escopo:** Portos, marinas, píeres, canais, calado e terminais.
- **Relações:** NAT03,URB04,URB01.
- **Aceitação específica:** Embarcações compatíveis atracam e transferem cargas sem atravessar margens.
- **Estado:** não verificado.

## URB15 — Construction
- **Escopo:** Etapas, materiais, obras, reparos, demolição e máquinas.
- **Relações:** URB04,FND03,FND04.
- **Aceitação específica:** Construção altera ocupação e recursos por fase, atualiza navegação.
- **Estado:** não verificado.

## URB16 — Interiors
- **Escopo:** Pisos, cômodos, portas, janelas, móveis, iluminação e ocultação de telhados.
- **Relações:** URB04,FND05.
- **Aceitação específica:** Entrar e sair sem atravessar paredes, oclusão e interação sem sobreposição inválida.
- **Estado:** não verificado.
