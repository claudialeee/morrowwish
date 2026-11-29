#!/usr/bin/env bash
# Fail closed: select a focused gate only when the complete cumulative diff
# from a verified full campaign is within a registered scene's scope.
set -u
candidate="$1"
pinned=44a28bdc58dab2b35eca54208930ded1acc4170c
tea_reference=276ad9f4c6bc19959f0d861a9835cb756c8d77b8
[[ "$GITHUB_EVENT_NAME" == push ]] || { echo full; exit 0; }
full_jobs() {
  jq -e '([.jobs[]|select((.name=="fresh-campaign (wide)" or .name=="fresh-campaign (portrait)" or .name=="browser (wide)" or .name=="browser (portrait)") and .conclusion=="success")]|length)==4' >/dev/null
}
pick_base() {
  local runs id sha jobs
  runs=$(gh api "repos/$GITHUB_REPOSITORY/actions/workflows/starbell-canon3-acceptance.yml/runs?branch=starbell-echoes&status=success&per_page=30") || return 1
  while read -r id sha; do
    [[ -n "$id" && "$sha" != "$candidate" ]] || continue
    jobs=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$id/jobs?per_page=100") || continue
    # Old workflows sometimes used a forest-only shortcut under fresh-campaign.
    # Only the pinned independently verified baseline or new full jobs qualify.
    if [[ "$sha" != "$pinned" ]] && ! jq -e 'any(.jobs[]; .name=="select-regression" and .conclusion=="success")' <<<"$jobs" >/dev/null; then continue; fi
    if full_jobs <<<"$jobs"; then
      git fetch --no-tags --depth=1 origin "$sha" >&2 || continue
      echo "$sha"; return 0
    fi
  done < <(jq -r '.workflow_runs[]|[.id,.head_sha]|@tsv' <<<"$runs")
  jobs=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/46210352873/jobs?per_page=100") || return 1
  full_jobs <<<"$jobs" || return 1
  git fetch --no-tags --depth=1 origin "$pinned" >&2 || return 1
  echo "$pinned"
}
base=$(pick_base) || { echo full; exit 0; }

# Telemetry and CI policy do not change the gameplay runtime. Keep this narrow:
# a gameplay file, asset, shared dependency or unknown path always fails closed.
# The cumulative comparison is against a successful four-job full acceptance.
changes=$(git diff --no-renames --name-only "$base" "$candidate") || { echo full; exit 0; }
telemetry_only=1
while IFS= read -r path; do
  [[ -n "$path" ]] || continue
  case "$path" in
    public/telemetry.js|scripts/test-starbell-telemetry.mjs|scripts/test-starbell-official-path.mjs|scripts/test-starbell-official-path-browser.mjs|scripts/starbell-regression-scope.sh|scripts/starbell-release-gate.sh|.github/workflows/starbell-canon3-acceptance.yml|.github/workflows/cat-bond-preview.yml|.github/workflows/cat-bond-canon22-browser.yml|.github/workflows/starbell-canon22-playtest.yml|.github/workflows/starbell-locale-purity.yml|.github/workflows/cat-bond-canon22-checkpoint.yml|AGENTS.md) ;;
    *) telemetry_only=0 ;;
  esac
done <<<"$changes"
if [[ "$telemetry_only" == 1 ]]; then
  echo "Scoped telemetry/CI validation; gameplay bytes match full acceptance $base" >&2
  echo telemetry
  exit 0
fi

# Reuse the immediately preceding verified full campaign only for the
# exact reviewed canned-fish presentation patch and its updated UI fixtures.
# Any further runtime, asset or fixture change must use the normal selector.
if [[ "$base" == 1a381ef6cdf21a89baa9f67a0611c4d6ae1600c8 ]] &&
   git fetch --no-tags --depth=1 origin cf0f8ae2e972b062134825296a6ce640118e136a >&2 &&
   git diff --quiet cf0f8ae2e972b062134825296a6ce640118e136a "$candidate" -- . ':!scripts/starbell-regression-scope.sh'; then
  echo "Scoped canned-fish presentation regression from verified full baseline $base" >&2
  echo tea
  exit 0
fi
git fetch --no-tags --depth=1 origin "$tea_reference" >&2 || { echo full; exit 0; }
changes=$(git diff --no-renames --name-only "$base" "$candidate") || { echo full; exit 0; }
# Only the exact three boss images and the reviewed CI wiring may reuse
# the full campaign's gameplay evidence. Any other runtime change falls through.
boss_art=0
boss_only=1
while IFS= read -r path; do
  [[ -n "$path" ]] || continue
  case "$path" in
    public/cat-bond/assets/combat/memory-devourer-idle.webp|public/cat-bond/assets/combat/memory-devourer-attack.webp|public/cat-bond/assets/combat/memory-devourer-exposed.webp|scripts/test-starbell-boss-art-browser.mjs)
      boss_art=1 ;;
    scripts/starbell-regression-scope.sh|scripts/starbell-release-gate.sh|.github/workflows/starbell-canon3-acceptance.yml|.github/workflows/cat-bond-preview.yml)
      ;;
    *) boss_only=0 ;;
  esac
done <<<"$changes"
if [[ "$boss_only" == 1 && "$boss_art" == 1 ]]; then
  echo "Scoped boss art regression from verified full baseline $base" >&2
  echo boss-art
  exit 0
fi
tea=0
while IFS= read -r path; do
  [[ -n "$path" ]] || continue
  case "$path" in
    public/cat-bond/js/resonance/sky-lookout.mjs|public/cat-bond/assets/story-art/cloud-lookout.jpg|public/cat-bond/assets/mobile-portrait/story-cloud-tea.webp|public/cat-bond/assets/mobile-portrait/story-cloud-tea-seated.webp)
      tea=1 ;;
    public/cat-bond/js/resonance/dialogue-ui.mjs|public/cat-bond/css/rpg-portrait.css)
      # The specific reviewed tea change to shared files is allowed only from
      # the pinned full baseline. Other shared edits require full regression.
      [[ "$base" == "$pinned" ]] && git diff --quiet "$tea_reference" "$candidate" -- "$path" || { echo full; exit 0; }
      tea=1 ;;
    public/cat-bond/index.html|public/cat-bond/js/resonance/narrative-host.mjs|public/cat-bond/js/resonance/integration-entry.mjs)
      python3 - "$base" "$candidate" "$path" <<'PY' || { echo full; exit 0; }
import re, subprocess, sys
def source(ref):
    return re.sub(rb'[?]v=[a-zA-Z0-9_-]+', b'?v=VERSION', subprocess.check_output(['git','show',ref+':'+sys.argv[3]]))
assert source(sys.argv[1]) == source(sys.argv[2])
PY
      ;;
    scripts/test-starbell-sky-lookout-browser.mjs|scripts/test-starbell-fresh-canon3-browser.mjs|scripts/starbell-regression-scope.sh|scripts/starbell-release-gate.sh|.github/workflows/starbell-canon3-acceptance.yml|.github/workflows/cat-bond-preview.yml|.github/workflows/cat-bond-canon22-browser.yml)
      ;;
    *) echo full; exit 0 ;;
  esac
done <<<"$changes"
if [[ "$tea" == 1 ]]; then
  echo "Scoped tea regression from verified full baseline $base" >&2
  echo tea
else
  echo full
fi
