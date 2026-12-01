FROM node:22-alpine

# better-sqlite3 (BACKEND=local) needs build tools when no prebuilt binary matches
RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["npm", "start"]
