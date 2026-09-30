#!/usr/bin/env bash
# presubmit - every automated check in one command (brief section 7).
# Exits 0 when all checks pass, 1 otherwise. The live browser check is Watson's job.
set -uo pipefail
cd "$(dirname "$0")/.."

failures=0
pass() { echo "PASS $1"; }
fail() { echo "FAIL $1" >&2; failures=$((failures + 1)); }

if [ ! -f index.html ]; then
  fail "index.html exists"
  echo "presubmit: 1 check(s) failed" >&2
  exit 1
fi
pass "index.html exists"

if grep -qF '<title>RocketFreight</title>' index.html; then
  pass "contains <title>RocketFreight</title>"
else
  fail "contains <title>RocketFreight</title>"
fi

# Visible text: the <body>, with inline <script> blocks removed.
if awk '/<body[ >]/{b=1} /<script[ >]/{s=1} b && !s {print} /<\/script>/{s=0}' index.html | grep -qF 'RocketFreight'; then
  pass "visible string RocketFreight in page body"
else
  fail "visible string RocketFreight in page body"
fi

tooling=""
for f in package.json package-lock.json yarn.lock pnpm-lock.yaml node_modules; do
  [ -e "$f" ] && tooling="$tooling $f"
done
if [ -z "$tooling" ]; then
  pass "no build tooling present"
else
  fail "no build tooling present (found:$tooling)"
fi

if grep -qiE '<script[^>]*\bsrc=|<link[^>]*\bhref=|\bimport\s|\b(react|vue|angular|jquery|svelte|preact)\b' index.html; then
  fail "no external scripts, stylesheets, imports, or framework references"
else
  pass "no external scripts, stylesheets, imports, or framework references"
fi

if grep -qE 'https?://' index.html; then
  fail "no network URLs in index.html"
else
  pass "no network URLs in index.html"
fi

if command -v node >/dev/null 2>&1; then
  # Parse (without running) every inline script block, read from stdin.
  if awk '/<\/script>/{s=0} s {print} /<script>/{s=1}' index.html \
      | node -e 'new (require("vm").Script)(require("fs").readFileSync(0, "utf8"), { filename: "index.html inline script" })'; then
    pass "inline script syntax (node)"
  else
    fail "inline script syntax (node)"
  fi
else
  echo "SKIP inline script syntax (node not available)"
fi

if [ "$failures" -ne 0 ]; then
  echo "presubmit: $failures check(s) failed" >&2
  exit 1
fi
echo "presubmit: all checks passed"
exit 0
