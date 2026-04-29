# Stage 1: Build the C++ DPI Engine
FROM node:20-bookworm AS cpp-builder
WORKDIR /app

# Install C++ dependencies
RUN apt-get update && apt-get install -y build-essential libpcap-dev

# Copy C++ source files
COPY include/ ./include/
COPY src/ ./src/

# Compile the working DPI Engine directly
RUN g++ -std=c++17 -O3 -I include \
    -o /app/dpi_engine \
    src/main_working.cpp \
    src/pcap_reader.cpp \
    src/packet_parser.cpp \
    src/sni_extractor.cpp \
    src/types.cpp

# Stage 2: Build Next.js Frontend
FROM node:20-bookworm AS next-builder
WORKDIR /app/frontend

# Copy package files and install dependencies
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install

# Copy frontend source and build
COPY frontend/ ./
RUN npm run build

# Stage 3: Production Runtime
FROM node:20-bookworm-slim AS runner
WORKDIR /app

# Install runtime dependencies for the C++ binary
# We use bookworm-slim to keep the final image size small
RUN apt-get update && apt-get install -y libpcap0.8 && rm -rf /var/lib/apt/lists/*

# Copy the compiled C++ engine from Stage 1
COPY --from=cpp-builder /app/dpi_engine /app/dpi_engine

# Copy the default test PCAP for the demo feature
COPY test_dpi.pcap /app/test_dpi.pcap
COPY test_dpi.pcap /app/frontend/test_dpi.pcap

# Setup the frontend directory
WORKDIR /app/frontend

# Copy the Next.js build artifacts from Stage 2
COPY --from=next-builder /app/frontend/package.json ./
COPY --from=next-builder /app/frontend/node_modules ./node_modules
COPY --from=next-builder /app/frontend/.next ./.next
COPY --from=next-builder /app/frontend/public ./public

# Ensure a writable tmp directory exists for PCAP processing
RUN mkdir -p /app/frontend/tmp && chmod 777 /app/frontend/tmp

# Expose port 3000
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Start the application
CMD ["npm", "start"]
