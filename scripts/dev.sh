#!/bin/bash
# =============================================
# dev.sh — Modo desarrollo sin Docker
# Solo levanta postgres y redis en Docker,
# backend y frontend corren nativamente en WSL
# =============================================

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${CYAN}🔧 Modo desarrollo (hot-reload)${NC}"

# Solo infra en Docker
echo -e "${YELLOW}🐳 Levantando Postgres + Redis...${NC}"
docker compose up -d postgres redis

sleep 3
echo -e "${GREEN}✅ Infra lista${NC}"

# Backend NestJS con hot-reload
echo -e "${YELLOW}⚡ Iniciando backend (puerto 3000)...${NC}"
cd backend
export DATABASE_URL="postgresql://papas_user:cambia_esto_en_produccion@localhost:5432/papas_db"
export REDIS_URL="redis://localhost:6379"
export JWT_SECRET="dev_secret_local"
export ADMIN_PASSWORD="admin123"
export BASE_URL="http://localhost:5173"
export NODE_ENV="development"

# Instalar deps si hace falta
[ ! -d node_modules ] && npm install

# Migrate + seed en dev
npx prisma migrate dev --name init 2>/dev/null || true
npx prisma generate

# Iniciar en background
npm run start:dev &
BACKEND_PID=$!
cd ..

sleep 4

# Frontend Vite con hot-reload
echo -e "${YELLOW}⚡ Iniciando frontend (puerto 5173)...${NC}"
cd frontend
export VITE_API_URL="http://localhost:3000/api"
export VITE_BASE_URL="http://localhost:5173"

[ ! -d node_modules ] && npm install
npm run dev &
FRONTEND_PID=$!
cd ..

echo -e "\n${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  🔧 Modo desarrollo activo${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  🌐 Frontend:  ${CYAN}http://localhost:5173${NC}"
echo -e "  🔧 API:       ${CYAN}http://localhost:3000/api${NC}"
echo -e "  📚 Swagger:   ${CYAN}http://localhost:3000/api/docs${NC}"
echo ""
echo -e "  Ctrl+C para detener todo"
echo ""

# Capturar Ctrl+C y matar ambos procesos
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; docker compose stop postgres redis; echo 'Dev detenido.'" EXIT

wait
