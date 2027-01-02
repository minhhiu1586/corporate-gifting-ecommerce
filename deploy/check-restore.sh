set -euo pipefail
test -s "$1"
gzip -t "$1"
testdb=$(sudo -n docker run -d --network none --memory 768m -e MYSQL_ROOT_PASSWORD=$(openssl rand -hex 24) -e MYSQL_DATABASE=qtv mysql:8.0 --event-scheduler=OFF)
trap 'sudo -n docker rm -fv "$testdb" >/dev/null' EXIT
query() {
  sudo -n docker exec -i "$testdb" sh -ec '
    export MYSQL_PWD="$MYSQL_ROOT_PASSWORD"
    exec mysql -uroot -N -B qtv
  '
}
for attempt in {1..60}; do
  if sudo -n docker exec "$testdb" mysqladmin ping -h127.0.0.1 --silent 2>/dev/null; then
    break
  fi
  sleep 2
done
gzip -dc "$1" | query
expected=$(gzip -dc "$1" | grep -c '^CREATE TABLE ')
actual=$(query <<< "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='qtv' AND table_type='BASE TABLE'")
[[ "$actual" == "$expected" && "$actual" -gt 0 ]]
echo "Restored tables: $actual"
