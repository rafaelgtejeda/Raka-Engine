# RAKA Engine — Mandatory Excellence Policy

## Mission
Excellence in everything. Deliver professional commercial-grade quality, not merely functional demos. RAKA remains a 2D and 2.5D isometric engine. Do not migrate to a 3D renderer or require 3D assets without explicit owner approval. Internal height, depth, lighting and physics calculations are permitted.

## Mandatory engineering standards
- Preserve existing behavior and architecture; audit before changing. Use modular contracts, typed APIs, documented configuration and deterministic simulation where appropriate.
- Integrate systems through explicit interfaces; validate relevant interactions among roads, buildings, terrain, water, weather, disasters, vegetation, lighting, physics and navigation.
- Aim for exceptional visual fidelity: coherent art direction, detailed sprites and materials, correct occlusion, lighting, shadows, animation, weather and surface effects. Avoid placeholder visuals in accepted deliverables.
- Establish measurable performance budgets for target devices and report frame time, memory and relevant scalability results. Do not claim unmeasured performance.
- Apply security, accessibility, maintainability, error handling and data validation appropriate to each feature. Avoid unnecessary hardcoding and duplication.
- Document public APIs, architectural decisions, examples, limitations and migration impact. Keep Studio, Player and Playground consistent with engine contracts.
- Do not hide failures, weaken tests to obtain green CI, or represent unfinished work as production-ready.

## Definition of done
For each change, record scope, acceptance criteria, relevant automated tests (unit, integration, regression), visual evidence for graphical changes, performance measurements for performance-sensitive changes, security review where applicable, documentation and known limitations. Exercise representative playground scenarios, including edge cases and cross-system interactions. Mark non-applicable checks with rationale. Green CI alone is never full homologation. Distinguish implementation, automated verification, visual/manual validation and final acceptance. Missing evidence remains pending.

## Continuous improvement
Apply this policy retroactively through prioritized audits, without destructive rewrites or unauthorized architecture changes. Temporary scaffolding must be clearly identified and tracked. Report blockers and tradeoffs honestly. Never claim excellence solely on the basis of intent or test status.

## Mandatory universal system integration
Every RAKA system must expose documented integration contracts and communicate with all other systems whenever a functional, physical, environmental or logical relationship exists. No isolated feature may be accepted with missing relevant integrations. Use typed events, explicit interfaces, ECS and authoritative state ownership; avoid direct all-to-all dependencies, circular dependencies, event feedback loops and unnecessary processing. Define deterministic ordering, lifecycle, units, error handling, optional-module behavior and performance budgets. Maintain a cross-system interaction matrix identifying producers, consumers, expected effects, and test evidence. Examples include rain affecting road grip and water levels; flooding affecting buildings and navigation; wind affecting vegetation, water and fire; terrain deformation affecting roads and structures; day/night affecting lighting; road damage affecting vehicle physics and routing. These are acceptance targets, not claims of existing implementation. Validate relevant interactions in automated integration tests and representative playground scenarios. Missing integration evidence blocks full homologation. Apply retroactively to existing systems, preserve the 2D/2.5D architecture, and document justified non-applicable interactions.
