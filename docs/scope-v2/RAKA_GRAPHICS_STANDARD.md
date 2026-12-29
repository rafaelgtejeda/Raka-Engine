# Gráficos
Priorizar sprites, camadas, materiais e iluminação compatíveis com 2D/2.5D. Garantir ordenação de profundidade, oclusão, sombras coerentes, transições suaves e ausência de flickering. Asfalto deve apresentar desgaste, irregularidades e resposta à chuva; cruzamentos não devem ter marcações conflitantes. Usar referências brasileiras para postes, placas e urbanismo. Validar zoom, câmera, resoluções e movimento.

## Aceitação visual
- Construir direção de arte consistente: escala métrica, atlas, pivôs, orientação, paleta, contraste, perspectiva e linhas de contorno coerentes.
- Materiais com mapas de normal, rugosidade e emissivo quando suportados em 2D/2.5D; não vender efeito puramente visual como física real. Usar desgaste, variações não repetitivas, poças, reflexos e sombras com consistência.
- Cenários urbanos: postes de iluminação brasileiros, ruas/avenidas com placas, faixas, semáforos, calçadas, sarjetas, buracos, lombadas e sinalização regional configurável; evitar marcas de faixa atravessando área de cruzamento. Construções e favelas com acessos, orientação e escala coerentes, sem encavalamento.
- Água: ondas, espuma, transparência, recuo, margens arenosas/rochosas e resposta ao vento e chuva. Evitar bordas que se desconectam ao mover a câmera.
- Pessoas/animais/veículos: silhuetas distintas, animações direcionais, oclusão e escala. Iluminação e clima devem alterar a aparência de forma coerente.
- Testes visuais: capturar cenários de referência com seed fixa, movimento de câmera, dia/noite, zoom, chuva e resolução; inspecionar frames de transição, não apenas captura estática. Qualquer regressão visível bloqueia homologação até revisão.
