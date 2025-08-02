# Dockerfile for Curia IRC Bouncer Sidecar API
FROM node:20-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json yarn.lock ./
COPY tsconfig.json ./

# Install dependencies
RUN yarn install --production=false

# Copy source code
COPY src/ ./src/

# Build TypeScript
RUN yarn build

# Production stage
FROM node:20-alpine AS production

# Install Docker CLI for docker exec commands
RUN apk add --no-cache curl docker-cli

WORKDIR /app

# Copy built application
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
COPY --from=builder /app/yarn.lock ./

# Run as root for Docker socket access (development only)
# In production, use proper user permissions or sidecar deployment pattern

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:${PORT:-3000}/health || exit 1

# Expose port
EXPOSE 3000

# Start the application
CMD ["yarn", "start"]