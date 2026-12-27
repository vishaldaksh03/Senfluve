# Senfluve — production image (storefront + admin panel)
# Zero runtime dependencies: nothing is installed at build time, only the app files are copied.
FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    SENFLUVE_DB=/data/senfluve.db

WORKDIR /app

COPY package.json server.js ./
COPY src ./src
COPY public ./public

# SQLite lives on a volume so orders, products, reviews and settings survive restarts.
# On first boot with an empty volume the app creates the schema and seeds the demo catalogue.
RUN mkdir -p /data && chown -R node:node /data /app
USER node
VOLUME ["/data"]

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/robots.txt').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "--disable-warning=ExperimentalWarning", "server.js"]
