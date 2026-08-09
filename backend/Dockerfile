# Backend Dockerfile for EvidenceChain (Node.js 22 Slim)
FROM node:22-slim AS builder

WORKDIR /app

# Install OpenSSL and build tools
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates python3 make g++ && rm -rf /var/lib/apt/lists/*

# Copy dependency manifests
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci

# Copy application source code & smart contract artifacts
COPY backend ./backend/
COPY smart_contracts ./smart_contracts/
COPY tsconfig.json ./

# Generate Prisma Client
RUN npx prisma generate

# Final runtime stage
FROM node:22-slim AS runner

WORKDIR /app

# Install runtime OpenSSL and wget for health check
RUN apt-get update && apt-get install -y --no-install-recommends openssl wget ca-certificates && rm -rf /var/lib/apt/lists/*

# Copy built node_modules, code, and config from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/backend ./backend
COPY --from=builder /app/smart_contracts ./smart_contracts
COPY --from=builder /app/tsconfig.json ./

EXPOSE 3000

HEALTHCHECK --interval=5s --timeout=5s --start-period=10s --retries=5 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Non-destructive startup: deploy Prisma migrations/push and start backend server
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db push --skip-generate && npx ts-node -r dotenv/config backend/src/server.ts"]
