# RAKA Game Engine

Create worlds. Bring dreams to life.

**Version:** 0.1.0-alpha (Foundation) — planning and initial development.

RAKA is a proprietary, modular game engine focused on 2D and 2.5D isometric games.

## Architecture

TypeScript monorepo with independent packages for core, ECS, isometric projection, rendering, camera, tilemaps, collision, pathfinding, animation, input, assets and diagnostics. Studio, Player and Playground are separate applications. PixiJS is the proposed rendering backend; React and Vite are proposed for Studio.

## Foundation milestones

- [ ] Establish workspace, TypeScript configuration and automated tests.
- [ ] Implement coordinate projection and inverse projection, with unit tests.
- [ ] Implement entity lifecycle, fixed-step simulation and rendering abstraction.
- [ ] Implement camera, depth sorting, tilemaps and input.
- [ ] Implement collision and pathfinding.
- [ ] Build a playable sample and basic visual editor.
- [ ] Measure performance and configure CI.

No game-specific rules belong in engine packages. The existing Kátia: Escola dos Sonhos game remains independent during Foundation development.

## Português

RAKA é uma engine proprietária e modular para jogos isométricos 2D e 2.5D. A primeira etapa estabelece o núcleo, testes, renderização e um editor visual básico. A implementação será incremental; os módulos acima ainda não estão disponíveis.

## License

All rights reserved. No public license is granted.
