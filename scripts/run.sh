#!/usr/bin/env bash
# run - serve only index.html at http://127.0.0.1:8000 via scripts/server.py (D15, item 3.2).
set -euo pipefail
cd "$(dirname "$0")/.."
exec python "$(dirname "$0")/server.py"
