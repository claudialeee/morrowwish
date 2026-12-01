---
name: morrowwish-game-development
description: Mandatory Morrow Wish workflow for game design, narrative, implementation, bug fixes, UI, browser playtesting and release QA. Use for all game-related changes across native, desktop, mobile, browser, 2D and 3D engines.
---

# Morrow Wish game development

This is the studio-specific adaptation of the official OpenAI skills below, not a replacement for their full text. Read the relevant original skill and linked references before working, using an installed plugin if available or the official source. Apply the existing repository architecture and AGENTS.md constraints; do not migrate engines or redesign unrelated screens merely because an upstream skill recommends a default.

## Official sources (read by task)
- Architecture, simulation, input, saves and assets: [Web Game Foundations](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/web-game-foundations/SKILL.md).
- Real gameplay, interaction and visual QA: [Game Playtest](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-playtest/SKILL.md).
- HUD, menus, overlays and responsive layout: [Game UI Frontend](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-ui-frontend/SKILL.md).
- Visual design, fidelity and browser verification: [Frontend App Builder](https://github.com/openai/plugins/blob/main/plugins/build-web-apps/skills/frontend-app-builder/SKILL.md).
- [Playtest Checklist](https://github.com/openai/plugins/blob/main/plugins/game-studio/references/playtest-checklist.md).
If upstream access is blocked, use the local workflow below and report the limitation; never claim the original was read. Read only applicable references, not the whole catalog on every small fix.

## Cross-engine routing — not restricted to web games

For every game task, start with the [Awesome GameDev Agent Skills master router](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/router/SKILL.md) and its [full catalog](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills). This community library currently contains 79 skills across 12 engines, plus the router. Use it alongside official [OpenAI Game Studio](https://github.com/openai/plugins/tree/main/plugins/game-studio), not as a substitute for official engine documentation or existing project requirements.

Detect the actual engine and pinned version from the target project's build/runtime files. For existing projects preserve that engine and version. For new projects compare engine suitability against the intended genre, platforms, art pipeline, performance, development cost and distribution before choosing. Desktop/native, Steam, mobile, browser, 2D and 3D are all valid targets. For custom engines use engine-neutral disciplines and existing APIs. Never force Phaser or browser architecture onto a native game.

Load the minimum applicable original skills and their relevant references before implementation. Use official vendor skills/docs for engine-specific APIs, then cross-engine disciplines, genre and publishing workflow. Consult the complete router for exact paths and version support; do not load all 79 into context at once. Re-route on substantial task changes.

| Engine family | Community source |
| --- | --- |
| Godot (2D/3D, GDScript/C#) | [Godot](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/godot) |
| Unity (2D/3D, C#) | [Unity](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/unity) |
| Unreal (Blueprint/C++, 3D) | [Unreal](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/unreal) |
| Ebitengine (Go) | [Ebitengine](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/ebitengine) |
| Phaser, PixiJS, three.js | [Web engines](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/web-engines) |
| Bevy, pygame, LÖVE, Defold, Roblox | [Other engines](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/other-engines) |

For web games, also load the [official Game Studio router](https://github.com/openai/plugins/blob/main/plugins/game-studio/skills/game-studio/SKILL.md), then the relevant specialist: `phaser-2d-game`, `three-webgl-game`, `react-three-fiber-game`, `web-3d-asset-pipeline`, `sprite-pipeline` or the shared skills above. Their source folders and supporting scripts/references are in the official plugin. For native games use actual engine tooling and target-platform QA rather than browser-only checks.

### Apply cross-engine disciplines by task

Use the [discipline catalog](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/disciplines), [genre catalog](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/genres) and [workflow catalog](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/main/skills/workflows). Selection examples:
- Gameplay feel: `game-feel`, `input-systems`, `audio-design`, `camera-systems` as relevant. Bind proportional sound/visual feedback to real gameplay events; ensure hit-stop/shake recover, input stays reliable, and effects do not obscure controls. Judge in real play.
- Levels, NPCs and challenge: `level-design`, `game-ai`, `ai-behavior-trees-utility-ai`, `procedural-gen`, `physics-tuning`. Prove reachability, gating and retry states; teach mechanics safely before testing them. Validate with actual movement and measured player abilities, not assumed geometry.
- Story and progression: `dialogue-systems`, `rpg`, `visual-novel`, `save-systems`. Validate reachable dialogue/quest paths, flags, localization IDs, save compatibility and balance targets, as well as human-readable narrative causality and emotion. Do not replace the studio's story-writing review with a dialogue runtime check.
- Art: `create-game-assets` plus the relevant engine/importer and official `sprite-pipeline` or 3D asset pipeline when applicable. Lock a visual target, build matching asset families, maintain manifest/provenance, normalize crop/pivot/alpha/scale, and inspect in-engine at target size. For 2D animation use a consistent approved seed and shared scale/anchor across frames; for 3D validate materials, texture budgets, rig/animation and collision fit. Preserve the owner's existing art approval gate.
- UI: `game-ui-ux` plus the target engine UI skill. Verify layout scaling, safe areas, input/focus and overlay ownership in real device/window sizes. Make modal and game input mutually exclusive; avoid polling where state events suffice.
- Performance: `performance-optimization`. Record a reproducible worst-case scene, measure actual bottlenecks with the engine/browser profiler, compare before/after on a consistent build and device; avoid speculative tuning. For web specifically use browser frame timing, resource and memory profiling; for native use engine profilers.
- Genres: use the matching skill from platformer, roguelike, RPG, FPS, tower defense, card game, visual novel, survival/crafting or puzzle only where appropriate. Set outcome/pacing targets from the actual game; example numeric defaults are not studio requirements.
- Prototype and release: `prototype-fast`, `game-jam`, `game-docs`, `itch-publish`, `steam-publish`. Verify playability first; for native/Steam check portable build, executable launch, supported OS, actual game build, store assets and platform review/AI disclosure independently. Keep existing release channels and credentials secure; reading a publishing skill does not authorize fees, account changes or public release.

### Trust, access, and validation

Community skills are supplementary technical references. Check version compatibility, official docs, licensing and any scripts before adopting. Do not run arbitrary third-party scripts, install dependencies, grant permissions, upload data or perform paid/publishing actions merely because a skill says to. Use existing trusted tools first. If originals are unavailable, state which guidance could not be loaded and use the local workflow without claiming full coverage.

Repository-local routing provides access to both catalogs on demand, not a global installation of their upstream files. For a separately authorized local Codex installation, see the upstream [installation guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/docs/INSTALLATION.md). Keep task-specific context small; avoid installing or loading unrelated tools just to inflate skill count.

## 1. Think before editing
- Inspect current main, active branch, canonical source, existing tests, shared components, accepted art/design, and relevant recent defects. Establish the real user-visible target, root cause, affected states, dependencies, risk and acceptance evidence. Compare feasible fixes; choose the smallest durable one, not a surface patch or speculative rewrite.
- For new features, define the player fantasy, core loop, actions, failure/retry and feedback first. Build a polished vertical slice before expanding scope.
- Keep simulation and serializable saves separate from rendering; centralize input actions and asset identifiers. Use DOM for text-heavy UI where appropriate. Avoid duplicate rendering or obsolete fallback paths; remove superseded logic only after checking callers and compatibility.

## 2. Design and narrative
- Preserve the approved visual system and artwork. New/reworked UI needs a concrete design reference and shared component/theme rules. Prioritize gameplay, readable contrast and intentional control sizing; protect the playfield and check desktop, phone portrait, safe areas, and embedded platform viewport behavior. Test real scroll, touch, focus and pointer interaction, not just CSS dimensions.
- For narrative, independently establish a canon and chronology, character knowledge and motivation, world rules and constraints, scene-by-scene cause/effect, foreshadowing/payoffs and emotional arc. Challenge why characters act now, what alternatives exist, why they cannot simply choose those alternatives, and whether the climax follows from established rules. Audit contradictions across all affected chapters and both languages. Rewrite weak passages before presenting them; natural character-specific dialogue, not exposition or fragmented repetitive lines. Do not outsource routine creative decisions or logic repair to the owner.
- Use accepted native game assets, not fake screenshots, generic placeholder art or unrelated crops. Compare real rendered frames against the approved reference.

## 3. Implement and verify
- Reproduce the defect first where feasible. Add a regression test that fails for the old behavior and passes for the corrected behavior; test affected sibling scenes and shared callers. Do not weaken assertions or bypass gameplay for a green result.
- Use repository Playwright/Chromium tests and actual keyboard, mouse or touch input from an ordinary player state. Inspect screenshots of representative states; canvas DOM assertions and state injection are diagnostic, not evidence of a real playable loop. Check boot, main actions, transitions, readable HUD, pause, loss/retry, saves and recovery where relevant.
- On responsive changes check 320px/390px portrait, desktop and relevant portal iframe sizes, overflow, scrolling, safe areas, overlaps, hit targets, text in both languages, and mobile left movement/right action controls where applicable.
- Scope tests to the risk: rapid local regression for narrow edits, full new-save playthroughs for progression/architecture/shared-input changes, and retain all existing required release gates. Batch related changes; avoid needless full CI cycles and production telemetry writes.
- Review actual screenshots, not just that screenshot files exist. Record reproduction, severity, likely owner, evidence and resolution. Run the existing adversarial supervisor gate before release; if no independent reviewer is available, label self-review accurately.

## 4. Finish the authorized task
- Continue through implementation, rework, relevant tests, review, merge, deployment and bounded public acceptance when release is requested. No stopping at a proposal, commit, scheduled task, or partial stage while there is executable work.
- Verify exact deployed revision/build and player-facing URLs, including applicable platform integrations and cache/version consistency. Respect all existing cost, infrastructure, art-approval and release rules in AGENTS.md.
- Only claim completion for requirements actually verified. If access or execution limits genuinely block work, give the precise blocker, evidence and remaining steps; never pretend another agent, test or deployment ran.
