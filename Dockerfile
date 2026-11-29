# Awaaz – Voice-First AI Healthcare Assistant
# Production Full-Stack Dockerfile (React + Vite Frontend & Node/Express Backend)

FROM node:22-alpine

WORKDIR /app

# Copy package manifests first for layer caching
COPY package.json ./

# Install dependencies
RUN npm install

# Copy application source code
COPY . .

# Build the production React SPA bundle into /app/dist
RUN npm run build

# Ensure data directory exists for persistent storage fallback
RUN mkdir -p /app/server/data

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

# Start the full-stack Express + API + Static SPA server
CMD ["npm", "start"]
