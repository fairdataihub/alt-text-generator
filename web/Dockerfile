# Build stage
FROM node:26-alpine AS builder

# Use alpine-based image and install only necessary dependencies
RUN apk add --no-cache openssl

WORKDIR /app

# Copy only necessary files for dependency installation
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN npm install -g pnpm@12.6.0 \
  && pnpm install --frozen-lockfile

# Copy source files and build
COPY . .
RUN pnpm build

# Production stage
FROM node:26-alpine

LABEL maintainer="FAIR Data Innovations Hub <contact@fairdataihub.org>" \
  description="Alt text generation service frontend."

# Install openssl for Node.js runtime
RUN apk add --no-cache openssl

WORKDIR /app

# Copy only the necessary files from builder stage
COPY --from=builder /app/.output ./

# Copy our startup script and make it executable
COPY scripts/start.sh /app/scripts/start.sh
RUN chmod +x /app/scripts/start.sh

EXPOSE 3000

# Run startup script
CMD ["/app/scripts/start.sh"]