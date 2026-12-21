FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs \
  && mkdir /data \
  && chown nextjs:nodejs /data

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
ENV UNO_ROOMS_FILE=/data/uno-rooms.json
ENV BATTLESHIPS_ROOMS_FILE=/data/battleships-rooms.json
ENV POKER_ROOMS_FILE=/data/poker-rooms.json
ENV BLACKJACK_ROOMS_FILE=/data/blackjack-rooms.json
ENV COSMETICS_FILE=/data/cosmetics.json
ENV BATTLEPASS_FILE=/data/battlepass.json
ENV CONNECT4_ROOMS_FILE=/data/connect4-rooms.json
ENV POOL8_ROOMS_FILE=/data/pool8-rooms.json
ENV DAILY_FILE=/data/daily.json
ENV ESTATES_FILE=/data/estates.json
EXPOSE 3000
CMD ["node", "server.js"]
