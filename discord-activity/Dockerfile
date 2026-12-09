FROM node:22-alpine
WORKDIR /app

COPY client/package*.json ./client/
RUN npm ci --prefix client
COPY client ./client
RUN npm run build --prefix client

COPY server/package*.json ./server/
RUN npm ci --prefix server
COPY server ./server

ENV NODE_ENV=production
ENV PORT=3001
EXPOSE 3001
CMD ["node", "server/server.js"]
