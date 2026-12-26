# RAKA Advanced Graphics — design contract
Status: proposed architecture, not a claim of implemented GPU features.
## Architecture
Keep deterministic simulation separate from rendering. Use PixiJS adapters, explicit resource ownership, capability detection and composable passes. Render order: world geometry, lighting/occlusion, atmosphere, post processing, UI. Support 2D and isometric elevation. Never silently substitute unsupported effects.
## Quality
Profiles are configurable, with particle budgets, light budgets, resolution scale and optional effects. Adaptive quality must use sustained frame measurements and hysteresis; do not change gameplay simulation. Targets: 60 fps on capable devices and 30 fps on constrained devices, measured on named hardware, not guarantees. Track p50/p95 frame times, draw calls, GPU/CPU timing when supported, resource counts and memory trends.
## Milestones
1. Integrate a real rendered reference scene with lighting and atmosphere, camera and resize.
2. Add occlusion and shadows including endpoint/collinear cases, normal maps and material support.
3. Add pooled particles, weather, day/night and audio adapters.
4. Add post effects and configurable horror director, accessibility overrides.
5. Studio inspector, scene serialization, preview and quality profiles.
6. Browser screenshot regression, deterministic simulation tests, device benchmarks, lifecycle and context-loss tests.
## Acceptance
No claim of completion without actual build, test and visual verification. Test desktop/mobile viewport, resource cleanup, context loss, reduced motion/flashing, quality fallback, and performance. Keep UI unaffected by world post effects. No game-specific rules or changes to Katia game.
