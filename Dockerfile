# Multi-stage build for NorthWest Wa Dual-Rail MCP Actor (Node 22)
FROM apify/actor-node:22 AS builder

COPY --chown=myuser:myuser package*.json tsconfig.json ./
RUN npm ci --include=dev --audit=false

COPY --chown=myuser:myuser src ./src
RUN npm run build && cp -r dist /tmp/dist

FROM apify/actor-node:22

COPY --chown=myuser:myuser package*.json ./
RUN npm --quiet set progress=false \
    && npm ci --omit=dev --omit=optional --audit=false \
    && rm -rf ~/.npm

COPY --from=builder --chown=myuser:myuser /tmp/dist ./dist
COPY --chown=myuser:myuser .actor ./.actor
COPY --chown=myuser:myuser README.md ./README.md

CMD ["node", "dist/main.js"]













