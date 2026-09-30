#!/usr/bin/env bash
# run - serve the project root at http://localhost:8000, bound to localhost only (brief D15).
set -euo pipefail
cd "$(dirname "$0")/.."
exec python -m http.server 8000 --bind 127.0.0.1
