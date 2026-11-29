#!/usr/bin/env bash
# Small, isolated CI-only parsers; never change the runtime dependency graph.
set -euo pipefail
dir="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/starbell-impact-deps"
if node -e 'const r=require("node:module").createRequire(process.argv[1]+"/package.json"); for(const p of ["acorn","postcss","postcss-selector-parser"])r(p)' "$dir" 2>/dev/null; then exit 0; fi
npm install --prefix "$dir" --no-save --no-package-lock --ignore-scripts --no-audit --no-fund acorn@8.15.0 postcss@8.5.6 postcss-selector-parser@7.1.0
