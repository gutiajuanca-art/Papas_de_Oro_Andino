# ── Stage 1: Builder ──────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

ARG VITE_API_URL
ARG VITE_BASE_URL

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_BASE_URL=$VITE_BASE_URL

COPY package*.json ./
RUN npm ci

COPY . .
RUN rm -rf dist && npm run build

# ── Stage 2: Nginx static ─────────────────────────────────────
FROM nginx:alpine AS runner

COPY --from=builder /app/dist /usr/share/nginx/html

# Config para SPA (React Router)
COPY nginx-spa.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
