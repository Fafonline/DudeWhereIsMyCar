# ---- Build stage ----
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files for layer caching
COPY package.json ./

# Install dependencies
RUN npm install

# Copy source
COPY . .

# Build the production bundle
ARG VITE_API_BASE_URL=""
ARG VITE_MAP_TILE_URL="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_MAP_TILE_URL=$VITE_MAP_TILE_URL

RUN npm run build

# ---- Serve stage ----
FROM nginx:alpine

# Remove default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Add custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
