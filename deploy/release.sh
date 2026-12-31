set -euo pipefail
cd "$(dirname "$0")"
test -s .env
compose=(sudo -n docker compose -p qtv-demo)
"${compose[@]}" config -q
sudo -n docker volume inspect qtv-demo_mysql >/dev/null
"${compose[@]}" build frontend
"${compose[@]}" up -d --force-recreate --no-deps backend frontend web
site=$(sed -n 's/^SITE=//p' .env)
for attempt in {1..30}; do
  if curl -fsS --max-time 5 "https://$site/api/v1/health" | grep -Eq '"success":[[:space:]]*true' && curl -fsS --max-time 5 "https://$site/" -o /dev/null; then
    exit 0
  fi
  sleep 4
done
exit 1
