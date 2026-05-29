# Stage 1: Build TypeScript
FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
COPY docs ./docs

RUN npm run build

# Stage 2: Production image
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY data ./data
COPY docs ./docs

EXPOSE 3000

CMD ["node", "dist/index.js"]
