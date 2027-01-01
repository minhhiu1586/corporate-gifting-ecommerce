FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund
COPY . .
ARG SITE
ENV NEXT_PUBLIC_SITE_URL=https://${SITE} NEXT_PUBLIC_API_URL=https://${SITE}/api/v1 NEXT_TELEMETRY_DISABLED=1
RUN sed -i '/const nextConfig: NextConfig = {/a\  output: "standalone", experimental: { cpus: 1 },' next.config.ts && npx next build --webpack
FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
ENV HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
RUN mkdir -p /app/.next/cache && chown node:node /app/.next/cache
ENV INTERNAL_API_URL=http://backend:8080/api/v1
USER node
CMD ["node","server.js"]
