#!/usr/bin/env bash
set -euo pipefail
base="$1"
head="$2"
plan="$3"
node scripts/starbell-test-impact.mjs --self-test
node scripts/test-starbell-telemetry.mjs
node scripts/test-starbell-official-path.mjs
for path in $(git diff --no-renames --name-only "$base" "$head" -- public/cat-bond/js); do node --check "$path"; done
if [[ ",$plan," == *,media,* ]]; then node scripts/test-starbell-scoped-media.mjs "$base" "$head"; fi
if [[ "$plan" == media || "$plan" == media,telemetry ]]; then exit 0; fi
node scripts/cat-bond-local-cloud-server.mjs >/tmp/starbell-scoped-server.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for i in {1..30}; do curl -fsS http://127.0.0.1:8765/cat-bond/ >/dev/null && break; sleep 1; done
curl -fsS http://127.0.0.1:8765/cat-bond/ >/dev/null
if [[ ",$plan," == *,npc-dialogue,* ]]; then
  STARBELL_POSTGAME_PLAN=full node scripts/test-starbell-postgame-npc.mjs
elif [[ ",$plan," == *,garden-layout,* || ",$plan," == *,story-gallery,* ]]; then
  postgame=()
  if [[ ",$plan," == *,garden-layout,* ]]; then postgame+=(layout); fi
  if [[ ",$plan," == *,story-gallery,* ]]; then postgame+=(gallery); fi
  # One browser/server pass even when both features changed.
  STARBELL_POSTGAME_PLAN="$(IFS=,; echo "${postgame[*]}")" node scripts/test-starbell-postgame-npc.mjs
fi
if [[ ",$plan," == *,star-steps,* ]]; then node scripts/test-cat-bond-canon22-spatial.mjs; fi
if [[ ",$plan," == *,boss-art,* ]]; then node scripts/test-starbell-boss-art-browser.mjs; fi
if [[ ",$plan," == *,tea,* ]]; then node scripts/test-starbell-sky-lookout-browser.mjs; fi
if [[ ",$plan," == *,title,* ]]; then
  PROLOGUE_LANG=en PROLOGUE_PROFILE=desktop node scripts/cat-bond-release-prologue-qa.mjs
  PROLOGUE_LANG=zh PROLOGUE_PROFILE=portrait node scripts/cat-bond-release-prologue-qa.mjs
fi
if [[ ",$plan," == *,sky,* ]]; then node scripts/test-cat-bond-canon22-glide.mjs; fi
if [[ ",$plan," == *,library,* ]]; then node scripts/test-cat-bond-canon22-mirror.mjs; fi
if [[ ",$plan," == *,harbor,* || ",$plan," == *,forge,* || ",$plan," == *,sky,* || ",$plan," == *,library,* ]]; then
  node scripts/test-starbell-canon3.mjs
  node scripts/cat-bond-experience-knowledge.mjs
  for pair in harbor:H-01 forge:E-01 sky:S-01 library:M-01; do
    chapter=${pair%:*}
    [[ ",$plan," == *,"$chapter",* ]] || continue
    CAT_BOND_TARGET_SCENES="$pair" node scripts/cat-bond-experience-targets.mjs
    fixture="artifacts/cat-bond-experience/synthetic-checkpoints/${pair/:/-}.json"
    for profile in wide portrait; do
      rm -f artifacts/fresh-campaign/chapter-evidence.json
      STARBELL_WORK_PROFILE="$profile" STARBELL_CHAPTER_FIXTURE="$fixture" node scripts/test-starbell-fresh-canon3-browser.mjs
      test -s artifacts/fresh-campaign/chapter-evidence.json
    done
  done
fi
for profile in wide portrait; do
  if [[ ",$plan," == *,regional-ui,* ]]; then STARBELL_BOSS_PROFILE="$profile" node scripts/test-starbell-regional-bosses-browser.mjs; fi
  if [[ ",$plan," == *,finale-ui,* ]]; then STARBELL_WORK_PROFILE="$profile" node scripts/test-starbell-three-ui-browser.mjs; fi
done
