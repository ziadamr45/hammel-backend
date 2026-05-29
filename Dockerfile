# Hammel w Engez - Backend API Server
# Multi-stage build for Railway/Render deployment

# ===== Stage 1: Install yt-dlp =====
FROM python:3.12-slim AS yt-dlp-stage

RUN pip install --no-cache-dir yt-dlp

# ===== Stage 2: Build the app =====
FROM node:20-slim

# Install yt-dlp from previous stage
COPY --from=yt-dlp-stage /usr/local/bin/yt-dlp /usr/local/bin/yt-dlp
COPY --from=yt-dlp-stage /usr/local/lib/python3.12/site-packages /usr/local/lib/python3.12/site-packages

# Install Python runtime (needed for yt-dlp)
RUN apt-get update && \
    apt-get install -y --no-install-recommends python3 && \
    ln -sf /usr/local/bin/yt-dlp /usr/bin/yt-dlp && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

# Verify yt-dlp works
RUN yt-dlp --version

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm install --production=false

# Copy source code
COPY tsconfig.json ./
COPY src/ ./src/

# Build TypeScript
RUN npm run build

# Remove dev dependencies
RUN npm prune --production

# Expose port
EXPOSE 3031

# Health check
HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -f http://localhost:3031/api/health || exit 1

# Start the server
CMD ["npm", "start"]
