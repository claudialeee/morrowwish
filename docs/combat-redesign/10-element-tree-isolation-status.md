# #56 Element-tree isolation — status snapshot

## What "isolated" means in the shipped code
`skills.js learnableSkills(cat)` (lines 894-941) enforces strict element eligibility:

```
const elemOk = s.element === el
  || (s.element === splash && !isUlt && (sideChoices.slice(0,sideLimit).includes(s.id)
                                        || (cat.skillAwakened && cat.awakenedSkill === s.id)));
if (!elemOk) continue;
```

Where:
- `el` = the cat's **primary** element (from `elementOf(cat.species)`).
- `splash` = a single **secondary** element selected via trainer/bond progression (`secondaryOf(cat)`).
- `sideLimit` = how many splash-element skills the cat can learn (role + bond-gated).
- Signature/ult skills **cannot splash** — they're primary-only.

Net effect per cat:
1. **Default pool**: primary-element skills only.
2. **After splash unlock**: primary + up to `sideLimit` secondary-element non-ult skills.
3. **Signature/ult**: still primary-only, no cross-element.
4. **Learned skills from old cross-element saves**: `isGated(s)` branch re-checks `gatedElementEligible(cat, s)` so legacy loadouts can no longer re-equip disallowed elements.

Element separation is therefore **already live**. A fire tank 元宝 cannot slot electric/light/grass skills; a dps 星星 cannot cross-learn tank/support-only skills either (role gate via `roleAllowsSkill`).

## What #56 could still want
Owner's ask was `元素技能树独立 + 互相隔离`. Interpretation 1 (strict) = no splash ever; each cat forever locked to one element. The shipped code allows ONE splash per cat. If owner wants Interpretation 1, we'd remove the splash branch in learnableSkills. This doc flags the choice without landing it — it's a game-feel decision for owner review.

## Verdict
Status: **substantively shipped**. Whether the splash allowance stays is a one-line toggle the owner can direct. Not re-opened unless owner says "no splash".
