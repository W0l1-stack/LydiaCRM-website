#!/bin/bash
# Rebuilds the LOCAL demo workspace from empty: fresh database, API restart (migrations),
# base seed, story seed. Requires: local Postgres, the CRM repo at /home/user/crm, /tmp/go-api.env.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
export API_URL=http://127.0.0.1:3001/api/v1
export DATABASE_URL=postgres://crm_user:crm_password_dev@127.0.0.1:5432/crm_db

P=$(fuser 3001/tcp 2>/dev/null | tr -d ' ' || true); [ -n "$P" ] && kill $P || true
pkill -f "go run ./cmd/main.go" || true; sleep 2
sudo -u postgres psql -p 5432 -qc "DROP DATABASE IF EXISTS crm_db WITH (FORCE);"
sudo -u postgres createdb -p 5432 -O crm_user crm_db
( cd /home/user/crm/backend-go && export PATH=$PATH:/usr/local/go/bin && env $(cat /tmp/go-api.env | xargs) setsid nohup go run ./cmd/main.go </dev/null >/tmp/go-api.log 2>&1 & )
for i in $(seq 1 80); do grep -qE "server listening|server failed|panic" /tmp/go-api.log && break; sleep 3; done
grep -q "server listening" /tmp/go-api.log || { tail -5 /tmp/go-api.log; exit 1; }
echo "api up"
node "$HERE/seed-base.mjs" | tail -1
node "$HERE/seed-story.mjs" | tail -3
# The bride submits a work request through her customer portal (needs same-origin-proxy.cjs and the frontend running).
node "$HERE/portal-request.cjs" /tmp >/dev/null && echo "portal request sent"
