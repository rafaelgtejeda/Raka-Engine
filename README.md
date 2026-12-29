# RAKA Game Engine

Create worlds. Bring dreams to life.

**Version:** 0.1.0-alpha — modular foundation and integration in development. This is not a certified 1.0 release.

RAKA is a proprietary, modular game engine focused on 2D and 2.5D isometric games.

## Workspace

TypeScript monorepo (npm workspaces). Packages include Core/fixed-step runtime, ECS, isometric projection, graphics/PixiJS adapter, camera, collision, movement/pathfinding, animation and skeletal foundations, lighting, weather, inventory, dialogue and additional foundations. Studio, Player and Playground compose engine packages rather than game-specific rules.

## Run locally

```sh
npm install
npm run typecheck
npm test
npm run dev -w @raka/studio
# or, in a separate terminal:
npm run dev -w @raka/playground
```

- Studio: basic tile/height editing, version-1 JSON scene download and offline GeoWorld road preview.
- Playground: isometric movement, collision, lighting, weather and a synthetic road scene. Open `/scene.html` to import and inspect a Studio tile scene through Player / ECS / Pixi. See [scene pipeline acceptance](docs/acceptance/scene-pipeline.md).
- Quality and browser workflows validate individual capabilities; their results apply only to the specific commit and test scenario.

## GeoWorld

Offline GeoJSON/Overpass JSON import, bounded coordinate projection and centerline rasterization, deterministic road profiles, per-road climate conditions, spatial chunk indexing and viewport selection. The Studio previews occupied chunks and exports a portable GeoWorld project with original input, resolved origin, provenance and generation options. Playground `/geoworld.html` reloads that project in Player/ECS, displays one occupied chunk at a time and explicitly advances pavement weather. Not a fully editable or physically streamed world.

See [GeoWorld project acceptance](docs/acceptance/geoworld-project.md), [GeoWorld import and chunks](docs/acceptance/geoworld-import-chunks.md), [road/weather integration](docs/acceptance/world-integration.md) and [release qualification](docs/acceptance/raka-1.0-integrated-qualification.md).

## Brazilian Play

Optional turn-based Brazilian minigame toolkit: 14 models, including pipa and carrinho de rolimã, deterministic saves, Studio configuration export and Playground at `/brincadeiras.html`. See [Brazilian Play acceptance](docs/acceptance/brazilian-play.md).

## Qualification

The [master roadmap](docs/roadmap.md) tracks requirements beyond the latest integration slice. The [release criteria](docs/release-1.0-acceptance.md) distinguish foundations, functional/browser evidence and physical GPU/mobile qualification. Real geographic datasets, streaming and terrain, full authoring, graphical fidelity and performance remain development/qualification work. No game-specific rules belong in engine packages.

## Português

RAKA é uma engine proprietária modular para jogos isométricos 2D/2.5D. O núcleo e as integrações evoluem incrementalmente; CI verde não equivale a homologação integral. As aplicações Studio e Playground permitem experimentar os recursos implementados.

## License

All rights reserved. No public license is granted.

- [RAKA Weather — Tempestades](docs/design/storm-system.md): descargas determinísticas, rajadas, trovões espaciais, acessibilidade e Studio/Playground. [Critérios de aceitação](docs/acceptance/storm-system.md).

- [RAKA Water](docs/design/water-system.md): praia/oceano, rio, lago e água urbana; hidráulica conservativa leve com rugosidade, laboratório Playground `agua.html`, controles de ondas, material Pixi, pincel Studio e região autoral integrada ao clima GeoWorld. [Aceitação](docs/acceptance/water-system.md).
- [RAKA Biome](docs/design/biome-system.md): 6 biomas brasileiros + 14 habitats mundiais, 37 arquétipos de vegetação, floração, seca, inundação, vento/queda, combustível e água compartilhados, collision/pathfinding, Studio e laboratório `biomas.html`. [Aceitação](docs/acceptance/biome-system.md).
- [RAKA Disaster](docs/design/disaster-system.md): 11 modelos de eventos, clima/água/vias compartilhados, dano, colisão, evacuação, recuperação, roteiro Studio e laboratório `desastres.html`. [Aceitação](docs/acceptance/disaster-system.md).


- [Drenagem viária](docs/acceptance/road-drainage.md): primeira integração autorada de bueiros com volume contabilizado no mesmo solver de água, chuva, desastres e movimento; controles no GeoWorld Playground, ainda em validação parcial.
- [Checklist v2 — 113 sistemas](docs/systems-v2-checklist.md): rastreabilidade de escopo, sem substituir o [checklist histórico de requisitos](docs/master-checklist.md).
- [Diagnóstico GeoWorld](docs/acceptance/geoworld-profiler.md): medição opt-in de frame com movimento de câmera, percentis, tempo CPU e exportação de cenário; hardware/baseline final pendentes.
