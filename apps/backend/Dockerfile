FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json ./
COPY apps/backend/package.json apps/backend/package.json
RUN npm install --workspace @nplus/backend --include-workspace-root

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY apps/backend ./apps/backend
WORKDIR /app/apps/backend
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/backend ./apps/backend
WORKDIR /app/apps/backend
EXPOSE 4000
CMD ["sh", "-c", "npx prisma db push && npm run db:seed && npm run start"]
