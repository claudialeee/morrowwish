---
name: morrowwish-game-development
description: Mandatory Morrow Wish workflow for game design, narrative, implementation, bug fixes, UI, browser playtesting and release QA. Use for all game-related changes.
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
