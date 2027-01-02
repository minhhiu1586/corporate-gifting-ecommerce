set -euo pipefail
cd "$(dirname "$0")"
umask 077
base=$(dirname "$(realpath .env)")
dir="$base/backups"
mkdir -p "$dir"
chmod 700 "$dir"
part=$(mktemp "$dir/qtv-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXXXX")
trap 'rm -f -- "$part"' EXIT
bash compose.sh exec -T db sh -ec '
  export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
  exec mysqldump -uroot --single-transaction --quick --no-tablespaces --set-gtid-purged=OFF --routines --events --triggers --hex-blob --default-character-set=utf8mb4 qtv
' | gzip > "$part"
gzip -t "$part"
gzip -dc "$part" | awk '/^CREATE TABLE / {tables++} /^-- Dump completed/ {done=1} END {exit !(tables && done)}'
mv "$part" "$part.sql.gz"
printf '%s\n' "$part.sql.gz"
