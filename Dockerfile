# Multi-stage Dockerfile for FertilityFlow MVP
# Stage 1: Build the application
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build the application
RUN pnpm run build

# Stage 2: Production runtime
FROM node:18-alpine AS production

# Install pnpm for production
RUN npm install -g pnpm

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create app user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S fertilityflow -u 1001

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install production dependencies only
RUN pnpm install --prod --frozen-lockfile

# Copy built application from builder stage
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/shared ./shared

# SSL Setup
RUN mkdir -p /ssl/certs /ssl/private

# Create log directory
RUN mkdir -p /app/logs && chown -R fertilityflow:nodejs /app/logs

# Copy SSL certificates (if they exist)
COPY ssl/certs/fertilityflow.crt /ssl/certs/ 2>/dev/null || true
COPY ssl/private/fertilityflow.key /ssl/private/ 2>/dev/null || true

# Set proper permissions
RUN chown -R fertilityflow:nodejs /app && \
    chmod 600 /ssl/private/fertilityflow.key 2>/dev/null || true

# Switch to non-root user
USER fertilityflow

# Expose ports
EXPOSE 3000 3443

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Start the application with dumb-init
ENTRYPOINT ["dumb-init", "--"]
CMD ["pnpm", "run", "start:prod"]
