set -euo pipefail
cd "$(dirname "$0")"
base=$(dirname "$(realpath .env)")
args=(-p qtv-demo --env-file .env -f compose.yaml)
for service in cloudinary brevo payos deepseek; do
  file="$base/private/.env.$service.local"
  if [[ -f "$file" ]]; then
    [[ "$(stat -c %a "$file")" == 600 ]] || { echo "Hãy đặt quyền 600 cho $file" >&2; exit 1; }
    template="services/$service.example"
    if [[ "$service" == deepseek ]]; then
      for limit in AI_DAILY_LIMIT AI_PROVIDER_DAILY_LIMIT; do
        grep -Eq "^$limit=[0-9]{1,6}$" "$file" || { echo "Kiểm tra $limit" >&2; exit 1; }
      done
    fi
    while IFS= read -r line || [[ -n "$line" ]]; do
      key=${line%%=*}
      [[ "$key" =~ ^[A-Z_]+$ ]] && grep -q "^$key=" "$template" || { echo "Biến không hợp lệ trong $service" >&2; exit 1; }
    done < "$file"
    while IFS='=' read -r key value || [[ -n "$key" ]]; do
      grep -Eq "^$key=.+$" "$file" || { echo "Thiếu $key" >&2; exit 1; }
    done < "$template"
    args+=(--env-file "$file" -f "services/$service.yaml")
  fi
done
if [[ -s "$base/private/swagger.users" ]]; then
  test "$(stat -c %a "$base/private/swagger.users")" == 600
  QTV_SWAGGER_USERS="$base/private/swagger.users"
  args+=(-f services/swagger.yaml)
fi
sudo -n env QTV_SWAGGER_USERS="${QTV_SWAGGER_USERS:-}" docker compose "${args[@]}" "$@"
