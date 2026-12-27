# RAKA — Recorte de integração GeoWorld / Road System / clima

## Escopo
- O Playground usa geometria geográfica sintética (não derivada de levantamento real), projetada em metros e convertida em células transitáveis pelo pacote `@raka/world`.
- O seed determina desgaste e imperfeições; as imperfeições são procedurais e nunca apresentadas como observações de vias reais.
- O Player existente executa o Runtime de passo fixo. A mesma seleção climática governa partículas e iluminação, bem como umidade, lama, gelo e aderência calculada por trecho, com transição de dois segundos.
- A escala climática de 30× vale APENAS para a demonstração, para tornar a mudança observável. As cores de diagnóstico não equivalem a materiais PBR, reflexos ou decals; a aderência não modifica ainda a velocidade ou as colisões.

## Reproduzir
1. `npm install`
2. `npm run typecheck && npm test`
3. `npm run dev -w @raka/playground` e abrir a página inicial.
4. Selecionar rain, observar escurecimento de asfalto e terra, umidade crescente, lama e redução de aderência. Selecionar clear e observar secagem gradual.
5. Executar o workflow RAKA World Browser. Ele registra capturas e valores para os estados seco, molhado e secando, valida movimento por clique e ausência de exceções de página.

## Critérios
| Critério | Evidência |
|---|---|
| Projeção, junções e continuidade na grade | `road-network.test.ts` |
| Estados independentes, limites e clima | `road-network.test.ts` |
| Adaptação climática e cores | `road-demo.test.ts` |
| Execução integrada de navegador | RAKA World Browser, artefato world-browser-evidence |
| Renderização real em GPU e mobile | Pendente |
| Decodificação offline GeoJSON/Overpass e índice de chunks, prévia Studio | Ver [GeoWorld importação e chunks](geoworld-import-chunks.md); evidências específicas no workflow |
| Dataset real de Taquaritinga, streaming físico, edição persistente e relevo | Pendente |
| Texturas, reflexos, poças, decalques, aderência aplicada ao movimento | Pendente |

O workflow browser é um smoke test funcional em Chromium headless, não uma certificação visual em GPU real. Nenhuma homologação integral é declarada por este documento.
