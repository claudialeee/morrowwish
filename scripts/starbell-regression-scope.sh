#!/usr/bin/env bash
# Incremental exact acceptance, anchored in a proven full campaign. A changed
# ownership policy must reclassify against a proven full baseline.
set -u
candidate="$1"
pinned=44a28bdc58dab2b35eca54208930ded1acc4170c
full_jobs() {
  jq -e '([.jobs[]|select((.name=="fresh-campaign (wide)" or .name=="fresh-campaign (portrait)" or .name=="browser (wide)" or .name=="browser (portrait)") and .conclusion=="success")]|length)==4' >/dev/null
}
approved_jobs(){
  jq -e '
   def ok($n): any(.jobs[]; .name==$n and .conclusion=="success");
   def skip($n): any(.jobs[]; .name==$n and .conclusion=="skipped");
   ok("select-regression") and ok("report-exact-candidate") and
   ( (ok("scoped-focused") and skip("telemetry-focused") and skip("browser") and skip("fresh-campaign")) or
     (ok("telemetry-focused") and skip("scoped-focused") and skip("browser") and skip("fresh-campaign")) )
  ' >/dev/null
}
if [[ "$candidate" == --self-test ]]; then
  fixture='{"jobs":[{"name":"select-regression","conclusion":"success"},{"name":"report-exact-candidate","conclusion":"success"},{"name":"scoped-focused","conclusion":"success"},{"name":"telemetry-focused","conclusion":"skipped"},{"name":"browser","conclusion":"skipped"},{"name":"fresh-campaign","conclusion":"skipped"}]}'
  approved_jobs <<<"$fixture" || exit 1
  if approved_jobs <<<"$(jq '.jobs[1].conclusion="failure"' <<<"$fixture")"; then exit 1; fi
  if approved_jobs <<<"$(jq '.jobs[2].conclusion="cancelled"' <<<"$fixture")"; then exit 1; fi
  if approved_jobs <<<"$(jq '.jobs[5].conclusion="failure"' <<<"$fixture")"; then exit 1; fi
  approved_jobs <<<"$(jq '.jobs[2].conclusion="skipped"|.jobs[3].conclusion="success"' <<<"$fixture")" || exit 1
  echo 'Exact accepted-baseline job contracts passed'
  exit 0
fi
[[ "${GITHUB_EVENT_NAME:-}" == push ]] || { echo full; exit 0; }
pick_base(){
  local runs id sha jobs
  runs=$(gh api "repos/$GITHUB_REPOSITORY/actions/workflows/starbell-canon3-acceptance.yml/runs?branch=starbell-echoes&status=completed&per_page=50") || return 1
  while read -r id sha; do
    [[ -n "$id" && "$sha" != "$candidate" ]] || continue
    jobs=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$id/jobs?per_page=100") || continue
    # Only successful exact gates qualify. The old pinned full run has separately
    # verified evidence; all new full baselines require the exact report.
    if full_jobs <<<"$jobs" && { [[ "$sha" == "$pinned" ]] || jq -e 'any(.jobs[]; .name=="select-regression" and .conclusion=="success") and any(.jobs[]; .name=="report-exact-candidate" and .conclusion=="success")' <<<"$jobs" >/dev/null; }; then
      git fetch --no-tags --depth=1 origin "$sha" >&2 || continue
      echo "Full baseline: $sha ($id)" >&2; echo "$sha"; return 0
    fi
    if approved_jobs <<<"$jobs"; then
      git fetch --no-tags --depth=1 origin "$sha" >&2 || continue
      # No old hash-exception policy can become a transitive baseline. All
      # ownership/selector/runner changes invalidate this optimization.
      git cat-file -e "$sha:scripts/starbell-shared-impact.mjs" 2>/dev/null || continue
      git diff --quiet "$sha" "$candidate" -- scripts/starbell-test-impact.mjs scripts/starbell-shared-impact.mjs scripts/starbell-regression-scope.sh scripts/starbell-run-scoped.sh scripts/starbell-impact-deps.sh .github/workflows/starbell-canon3-acceptance.yml .github/actions/starbell-browser-setup || continue
      echo "Exact accepted incremental baseline: $sha ($id)" >&2; echo "$sha"; return 0
    fi
  done < <(jq -r '.workflow_runs[]|select(.conclusion=="success")|[.id,.head_sha]|@tsv' <<<"$runs")
  jobs=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/46210352873/jobs?per_page=100") || return 1
  full_jobs <<<"$jobs" || return 1
  git fetch --no-tags --depth=1 origin "$pinned" >&2 || return 1
  echo "$pinned"
}
base=$(pick_base) || { echo full; exit 0; }
if [[ -n "${STARBELL_SCOPE_BASE_FILE:-}" ]]; then printf '%s\n' "$base" > "$STARBELL_SCOPE_BASE_FILE"; fi
plan=$(node scripts/starbell-test-impact.mjs "$base" "$candidate") || { echo full; exit 0; }
# No handwritten commit exemptions. Reject malformed/multiline output rather
# than accidentally launching an incorrect gate.
if [[ "$plan" == full ]]; then echo full; exit 0; fi
if [[ ! "$plan" =~ ^[a-z-]+(,[a-z-]+)*$ ]]; then echo 'Malformed impact plan' >&2; echo full; exit 0; fi
if [[ -n "${STARBELL_SCOPE_PLAN_FILE:-}" ]]; then printf '%s\n' "$plan" > "$STARBELL_SCOPE_PLAN_FILE"; fi
if [[ "$plan" == telemetry ]]; then echo telemetry; else echo scoped; fi
