# Auditoria de arquitetura — 26/12/2026

## Evidências verificadas
- `package.json`: monorepo npm, workspaces `packages/*`, Vitest e TypeScript.
- `tsconfig.json`: strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes; escopo apenas packages.
- `packages/core/src/index.ts`: relógio de simulação fixed-step independente de renderização.
- `packages/ecs/src/index.ts`: entidades, componentes tipados, armazenamento e consultas; não foi verificado um scheduler de sistemas.
- `packages/isometric/src/index.ts`: projeção e inversa independentes de Pixi.
- `packages/animation/src/index.ts`: amostragem de clips e eventos sem dependência gráfica direta no entrypoint.
- `packages/graphics/src/index.ts`: adaptador Pixi, porém combina projeção, iluminação, efeitos, assets, animação e desenho; importa diretamente fontes internas de animation, lighting e shadows. Seu package.json declara apenas pixi.js.

## Correções prioritárias
1. Declarar dependências entre pacotes e migrar imports cruzados para APIs públicas, atualizando lockfile e verificando resolução TypeScript e bundler antes de merge.
2. Consolidar projeção isométrica em um contrato compartilhado, preservando semântica de altura e origem.
3. Separar contratos de renderização, preparação de cena e backend Pixi incrementalmente; manter lógica de jogo fora dos pacotes.
4. Inventariar aplicações reais e incluir Studio/Player/Playground no workspace e typecheck conforme necessário; não presumir caminhos ou frameworks já implementados.
5. Adicionar verificações automatizadas de ciclos, imports internos cruzados e dependências não declaradas; validar com typecheck, testes e smoke test.

## Direção de dependências proposta
Core/ECS e matemática não dependem de UI ou Pixi. Módulos de domínio dependem apenas de contratos e utilitários necessários. Adaptadores gráficos dependem dos contratos de domínio, nunca o inverso. Aplicações compõem os módulos por APIs públicas.

## Limites
Auditoria estática parcial de arquivos acessados; não é homologação de todos os módulos, não executa testes e não modifica runtime. O teste de 100 personagens permanece fora do gate 1.0.
