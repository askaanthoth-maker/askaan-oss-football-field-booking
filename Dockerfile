# ==========================================
# STAGE 1: Build Frontend React (Vite)
# ==========================================
FROM node:20-alpine AS frontend-builder

WORKDIR /frontend

COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ ./
RUN npm run build

# ==========================================
# STAGE 2: Production Backend + Static Web
# ==========================================
FROM node:20-alpine AS production

WORKDIR /app

ENV NODE_ENV=production
ENV TZ=Asia/Ho_Chi_Minh

RUN apk add --no-cache tzdata

COPY backend/package*.json ./
RUN npm ci --omit=dev

COPY backend/ ./
COPY --from=frontend-builder /frontend/dist ./public

# Đảm bảo thư mục uploads tồn tại
RUN mkdir -p /app/uploads/pitches /app/uploads/events

EXPOSE 5000

CMD ["node", "server.js"]
