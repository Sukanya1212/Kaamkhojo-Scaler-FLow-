# Backend Dockerfile for KaamKhojo Express API
FROM node:20-alpine

WORKDIR /app

# Install dependencies first for efficient layer caching
COPY package*.json ./
RUN npm install --production

# Copy backend source code
COPY . .

# Expose backend API port
EXPOSE 5000

# Start Express server with dual-mode fallback (works with or without MongoDB)
CMD ["node", "server.js"]
