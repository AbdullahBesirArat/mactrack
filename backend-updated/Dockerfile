FROM node:20-alpine

# pg_isready ve/veya nc için gerekli paketler
RUN apk add --no-cache postgresql-client

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --production || npm install --production --no-audit
COPY src ./src
EXPOSE 3000
CMD ["node", "src/index.js"]
