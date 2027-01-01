set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
stage=$(mktemp -d)
git archive HEAD src/frontend | tar -x -C "$stage"
test -z "$(find "$stage" -type f \( -name '.env*' ! -name '.env.example' -o -name '*.pem' \) -print -quit)"
cp deploy/{compose.yaml,Caddyfile,release.sh,compose.sh,backup.sh,check-restore.sh} "$stage/"
mkdir "$stage/services"
cp deploy/services/*.{yaml,example,caddy} "$stage/services/"
cp deploy/{Dockerfile,.dockerignore} "$stage/src/frontend/"
cp src/backend/target/backend-0.1.0.jar "$stage/backend.jar"
tar -czf qtv-release.tar.gz -C "$stage" .
