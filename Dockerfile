# Senfluve — production image (storefront + admin panel)
# Zero runtime dependencies: nothing is installed at build time, only the app files are copied.
FROM node:22-bookworm-slim

# Render's default port is 10000; override PORT to run locally on another port.
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=10000 \
    SENFLUVE_DB=/data/senfluve.db

WORKDIR /app

COPY package.json server.js ./
COPY src ./src
COPY public ./public

# SQLite lives on a volume so orders, products, reviews and settings survive restarts.
# On an empty volume (or Render's free tier) the app creates the schema and seeds the
# demo catalogue automatically on first boot.
RUN mkdir -p /data && chown -R node:node /data /app
USER node
VOLUME ["/data"]

EXPOSE 10000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/healthz').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "--disable-warning=ExperimentalWarning", "server.js"]
