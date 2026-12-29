# Economia e produção — especificação de escopo

Versão 2.0. Todos os itens foram aprovados como escopo, não como implementação. Estado técnico: não auditado. Dependências/integrações são relações conceituais; reconciliar com contratos reais. Aplicar os padrões da Constituição. A prova específica abaixo complementa os gates comuns; não os substitui.

## ECO01 — Economy
- **Escopo:** Oferta, demanda, preços, mercados, emprego e indicadores.
- **Relações:** FND03,FND02.
- **Aceitação específica:** Transações e estoques reconciliam; choques alteram preços dentro de regras.
- **Estado:** não verificado.

## ECO02 — Commerce
- **Escopo:** Lojas, serviços, preços, estoque, clientes e pontos de venda.
- **Relações:** ECO01,ECO08,SOC01.
- **Aceitação específica:** Compra válida atualiza estoque, dinheiro e entrega sem duplicidade.
- **Estado:** não verificado.

## ECO03 — Industry
- **Escopo:** Fábricas, receitas, capacidade, demanda de energia e mão de obra.
- **Relações:** ECO01,ECO09,ECO13,SOC09.
- **Aceitação específica:** Produção consome insumos e gera saídas contabilizadas.
- **Estado:** não verificado.

## ECO04 — Agriculture
- **Escopo:** Plantio, crescimento, irrigação, colheita, safras e máquinas.
- **Relações:** NAT02,NAT04,NAT05,NAT08.
- **Aceitação específica:** Rendimento responde a água, solo e clima; colheita atualiza inventário.
- **Estado:** não verificado.

## ECO05 — Livestock
- **Escopo:** Criação, alimentação, bem-estar, reprodução e produção animal simulada.
- **Relações:** NAT09,NAT10,ECO04.
- **Aceitação específica:** População e recursos evoluem com limites e histórico.
- **Estado:** não verificado.

## ECO06 — Fishing
- **Escopo:** Pesca, populações, ambientes aquáticos, sazonalidade e sustentabilidade.
- **Relações:** NAT03,NAT09,NAT10.
- **Aceitação específica:** Captura reduz estoque biológico e respeita capacidade de carga.
- **Estado:** não verificado.

## ECO07 — Mining
- **Escopo:** Extração, jazidas, equipamentos, processamento e impacto ambiental.
- **Relações:** NAT13,ECO10,NAT15.
- **Aceitação específica:** Extração reduz reserva e produz recursos contabilizados.
- **Estado:** não verificado.

## ECO08 — Inventory
- **Escopo:** Itens, contêineres, empilhamento, peso, capacidade e transações atômicas.
- **Relações:** FND02,FND03.
- **Aceitação específica:** Transferência preserva quantidades e rejeita excesso.
- **Estado:** não verificado.

## ECO09 — Crafting
- **Escopo:** Receitas, ferramentas, requisitos, tempos e fabricação.
- **Relações:** ECO08,FND03.
- **Aceitação específica:** Insumos são consumidos uma vez e saídas têm rastreabilidade.
- **Estado:** não verificado.

## ECO10 — Resources
- **Escopo:** Catálogo de recursos naturais, unidades, reservas e regeneração.
- **Relações:** NAT02,NAT13,FND02.
- **Aceitação específica:** Quantidade nunca fica negativa sem regra explícita; regeneração auditável.
- **Estado:** não verificado.

## ECO11 — Supply Chain
- **Escopo:** Fornecedores, compras, estoques, pedidos, transporte e entregas.
- **Relações:** ECO08,ECO02,ECO03,MOB08.
- **Aceitação específica:** Fluxo completo fornecedor-consumidor sem duplicação.
- **Estado:** não verificado.

## ECO12 — Financial
- **Escopo:** Moedas fictícias, contas, créditos, tarifas e contabilidade de jogo.
- **Relações:** ECO01,FND03.
- **Aceitação específica:** Lançamentos equilibrados, idempotência e arredondamento consistente.
- **Estado:** não verificado.

## ECO13 — Energy
- **Escopo:** Geração renovável e convencional, armazenamento, balanço e demanda.
- **Relações:** URB06,NAT04,NAT06.
- **Aceitação específica:** Déficit e armazenamento obedecem balanço e afetam consumidores.
- **Estado:** não verificado.
