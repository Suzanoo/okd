#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
ROOT="$PWD"
ENGINE="$ROOT/services/progress"
[[ -f .env.local && -f "$ENGINE/app.py" ]] || { echo 'Place this script in the OKD repository root.'; exit 1; }
[[ -x "$ENGINE/.venv/bin/python" ]] || { echo 'Missing services/progress/.venv; install Python 3.12 service dependencies first.'; exit 1; }
command -v pnpm >/dev/null || { echo 'pnpm not found'; exit 1; }
# Read only the local engine secret, without executing the dotenv file.
OKD_ENGINE_SECRET=$("$ENGINE/.venv/bin/python" -c 'from pathlib import Path; import sys; lines=[s.split("=",1)[1].strip().strip("\"\047") for s in Path(sys.argv[1]).read_text().splitlines() if s.startswith("OKD_ENGINE_SECRET=")]; print(lines[-1] if lines else "")' "$ROOT/.env.local")
[[ ${#OKD_ENGINE_SECRET} -ge 32 ]] || { echo 'Missing or short OKD_ENGINE_SECRET'; exit 1; }
for port in 8000 3000; do
  if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then echo "Port $port is already in use. Stop the existing server first."; exit 1; fi
done
ENGINE_PID=''
cleanup() { if [[ -n "$ENGINE_PID" ]]; then kill "$ENGINE_PID" 2>/dev/null || true; wait "$ENGINE_PID" 2>/dev/null || true; fi; }
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
(cd "$ENGINE"; export OKD_ENGINE_SECRET; exec .venv/bin/python -m uvicorn app:app --host 127.0.0.1 --port 8000 --workers 1 --no-access-log) &
ENGINE_PID=$!
for ((i=0;i<60;i++)); do
  kill -0 "$ENGINE_PID" 2>/dev/null || { echo 'Python engine failed to start'; exit 1; }
  if curl -s --max-time 1 -o /dev/null http://127.0.0.1:8000/; then break; fi
  sleep 1
done
curl -s --max-time 1 -o /dev/null http://127.0.0.1:8000/ || { echo 'Python engine startup timed out'; exit 1; }
echo 'Studio: http://localhost:3000/studio'
echo 'Press Ctrl+C to stop both servers.'
pnpm dev
