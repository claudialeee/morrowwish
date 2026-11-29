#!/usr/bin/env bash
# scripts/rsi/run-cycle.sh — background-safe RSI cycle launcher.
#
# Owner 2026-11-28 ask #3: let RSI run in background without me watching.
# Usage:
#   bash scripts/rsi/run-cycle.sh                 # one cycle, logs to scripts/rsi/rsi-cycle.log
#   bash scripts/rsi/run-cycle.sh --daemon        # loop every 1h (nohup-safe)
#   bash scripts/rsi/run-cycle.sh --once-tee      # one cycle, log to file AND stdout (for debugging)
#
# Safety: never pushes, never applies to game code. Just runs propose.mjs via rsi-loop.mjs
# which is already findings-only per cron rule.

set -euo pipefail
cd "$(dirname "$0")/../.."    # repo root

LOG="scripts/rsi/rsi-cycle.log"
STAMP_UTC="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

run_once() {
  local stamp="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "===== RSI cycle $stamp =====" >> "$LOG"
  if RSI_STAMP="$stamp" node scripts/rsi/rsi-loop.mjs >> "$LOG" 2>&1; then
    echo "===== cycle $stamp OK =====" >> "$LOG"
    return 0
  else
    echo "===== cycle $stamp FAILED =====" >> "$LOG"
    return 1
  fi
}

case "${1:-}" in
  --daemon)
    # Owner 2026-11-29: switched 3h → 1h cadence. Launch via:
    #   nohup bash scripts/rsi/run-cycle.sh --daemon &
    echo "[$(date -u)] daemon start (1h cadence)" >> "$LOG"
    while true; do
      run_once || true
      sleep 3600  # 1h
    done
    ;;
  --once-tee)
    RSI_STAMP="$STAMP_UTC" node scripts/rsi/rsi-loop.mjs 2>&1 | tee -a "$LOG"
    ;;
  *)
    run_once
    ;;
esac
