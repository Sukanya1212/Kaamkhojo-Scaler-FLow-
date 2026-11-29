# Frontend Dockerfile for KaamKhojo
FROM node:20-alpine

WORKDIR /app

# Install dependencies first for efficient layer caching
COPY package*.json ./
RUN npm install

# Copy application source code
COPY . .

# Expose Vite development / preview server port
EXPOSE 3000

# Start Vite server bound to 0.0.0.0:3000
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "3000"]
