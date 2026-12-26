FROM node:26-alpine as base
WORKDIR /api

FROM base as deps
COPY package.json package-lock.json* ./
RUN npm ci

FROM base AS build
COPY --from=deps /api/node_modules ./node_modules
COPY . .
RUN npm run build
RUN npm prune --omit=dev

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=4000

RUN mkdir -p /api/logs && chown node:node /api/logs
USER node

COPY --from=build --chown=node:node /api/package.json ./package.json
COPY --from=build --chown=node:node /api/node_modules ./node_modules
COPY --from=build --chown=node:node /api/dist ./dist

EXPOSE 4000
CMD ["node", "dist/index.js"]