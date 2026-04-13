#!/bin/bash
# =============================================
# start-local.sh — Arranque local en WSL
# No requiere dominio, sin Cloudflare
# =============================================
set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${CYAN}"
echo "  🥔 Papas de Oro Andino — Arranque Local WSL"
echo -e "${NC}"

# ── Verificar dependencias ────────────────────────────────────
command -v docker >/dev/null 2>&1 || { echo -e "${RED}❌ Docker no instalado${NC}"; exit 1; }
command -v docker-compose >/dev/null 2>&1 || \
  docker compose version >/dev/null 2>&1 || \
  { echo -e "${RED}❌ Docker Compose no encontrado${NC}"; exit 1; }

# ── Crear .env si no existe ───────────────────────────────────
if [ ! -f .env ]; then
  echo -e "${YELLOW}⚙️  Creando .env desde .env.example...${NC}"
  cp .env.example .env
  # Configurar para local
  sed -i 's|BASE_URL=.*|BASE_URL=http://localhost|' .env
  sed -i 's|VITE_API_URL=.*|VITE_API_URL=http://localhost/api|' .env
  sed -i 's|VITE_BASE_URL=.*|VITE_BASE_URL=http://localhost|' .env
  echo -e "${GREEN}✅ .env creado para localhost${NC}"
fi

# ── Build y arranque ──────────────────────────────────────────
echo -e "\n${CYAN}🐳 Construyendo imágenes Docker...${NC}"
docker compose build --no-cache

echo -e "\n${CYAN}🚀 Iniciando servicios...${NC}"
docker compose up -d

# ── Esperar a que postgres esté listo ─────────────────────────
echo -e "\n${YELLOW}⏳ Esperando PostgreSQL...${NC}"
sleep 5
for i in {1..20}; do
  if docker compose exec -T postgres pg_isready -U papas_user -d papas_db >/dev/null 2>&1; then
    echo -e "${GREEN}✅ PostgreSQL listo${NC}"
    break
  fi
  echo -n "."
  sleep 2
done

# ── Logs breves ───────────────────────────────────────────────
echo -e "\n${CYAN}📋 Estado de servicios:${NC}"
docker compose ps

echo -e "\n${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  ✅ Sistema iniciado correctamente${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  🌐 Frontend:      ${CYAN}http://localhost${NC}"
echo -e "  🔧 API:           ${CYAN}http://localhost/api${NC}"
echo -e "  📚 Swagger:       ${CYAN}http://localhost/api/docs${NC}"
echo -e "  🛡  Admin:         ${CYAN}http://localhost/admin${NC}"
echo -e "  🛒 Cliente QR:    ${CYAN}http://localhost/order?client_id=<UUID>${NC}"
echo ""
echo -e "  🗄  PostgreSQL:    ${CYAN}localhost:5432${NC}"
echo -e "  📦 Redis:         ${CYAN}localhost:6379${NC}"
echo ""
echo -e "  📝 Ver logs:      ${YELLOW}docker compose logs -f backend${NC}"
echo -e "  🛑 Detener:       ${YELLOW}docker compose down${NC}"
echo -e "  💣 Limpiar todo:  ${YELLOW}docker compose down -v${NC}"
echo ""
