# MCP Code Execution Environment
# A Docker container for running agent-generated TypeScript code with MCP server access

FROM node:20-alpine

# Install essential tools
RUN apk add --no-cache \
    git \
    curl \
    bash \
    tini

# Create app directory
WORKDIR /app

# Copy package files first for better caching
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Create workspace directory for state persistence
RUN mkdir -p /app/workspace && chmod 755 /app/workspace

# Create non-root user for security
RUN addgroup -g 1001 -S agent && \
    adduser -S agent -u 1001 -G agent && \
    chown -R agent:agent /app

USER agent

# Use tini as init system for proper signal handling
ENTRYPOINT ["/sbin/tini", "--"]

# Default command - can be overridden
CMD ["npm", "run", "start"]

