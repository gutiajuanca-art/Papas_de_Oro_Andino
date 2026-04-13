#!/bin/bash
# =============================================
# check.sh — Verificar que todo está corriendo
# =============================================

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

BASE="http://localhost"

ok()   { echo -e "  ${GREEN}✅ $1${NC}"; }
fail() { echo -e "  ${RED}❌ $1${NC}"; }
warn() { echo -e "  ${YELLOW}⚠️  $1${NC}"; }

echo -e "${CYAN}"
echo "  🔍 Verificando sistema Papas de Oro..."
echo -e "${NC}"

# ── Contenedores Docker ───────────────────────────────────────
echo -e "${CYAN}Servicios Docker:${NC}"
for svc in papas_postgres papas_redis papas_backend papas_frontend papas_nginx; do
  if docker ps --format '{{.Names}}' 2>/dev/null | grep -q "^${svc}$"; then
    ok "$svc corriendo"
  else
    fail "$svc no encontrado"
  fi
done

# ── Endpoints HTTP ────────────────────────────────────────────
echo -e "\n${CYAN}Endpoints HTTP:${NC}"

check_url() {
  local url="$1"
  local label="$2"
  local code
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$url" 2>/dev/null)
  if [[ "$code" == "200" || "$code" == "201" ]]; then
    ok "$label ($code)"
  else
    fail "$label → HTTP $code (esperado 200)"
  fi
}

check_url "$BASE"              "Frontend (React)"
check_url "$BASE/api/health"   "Backend Health"
check_url "$BASE/api/productos/catalogo" "API Catálogo"

# ── Test login admin ──────────────────────────────────────────
echo -e "\n${CYAN}Autenticación admin:${NC}"
ADMIN_PASS=$(grep ADMIN_PASSWORD .env 2>/dev/null | cut -d= -f2 || echo "admin123")
RESP=$(curl -s -X POST "$BASE/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"password\":\"$ADMIN_PASS\"}" 2>/dev/null)

if echo "$RESP" | grep -q "access_token"; then
  ok "Login admin OK"
  TOKEN=$(echo "$RESP" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

  # Test endpoint protegido
  CLIENTES=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer $TOKEN" \
    "$BASE/api/clientes" 2>/dev/null)
  if [[ "$CLIENTES" == "200" ]]; then
    ok "Endpoint protegido /api/clientes OK"
  else
    fail "Endpoint protegido falló ($CLIENTES)"
  fi
else
  fail "Login admin falló — verifica ADMIN_PASSWORD en .env"
fi

# ── Base de datos ─────────────────────────────────────────────
echo -e "\n${CYAN}Base de datos:${NC}"
if docker compose exec -T postgres \
   psql -U papas_user -d papas_db -c "SELECT COUNT(*) FROM productos;" >/dev/null 2>&1; then
  COUNT=$(docker compose exec -T postgres \
    psql -U papas_user -d papas_db -t -c "SELECT COUNT(*) FROM productos;" 2>/dev/null | tr -d ' ')
  ok "PostgreSQL accesible ($COUNT productos en DB)"
else
  fail "No se pudo conectar a PostgreSQL"
fi

if docker compose exec -T redis redis-cli ping 2>/dev/null | grep -q "PONG"; then
  ok "Redis respondiendo"
else
  warn "Redis no responde (no crítico si no se usa)"
fi

# ── URLs del sistema ──────────────────────────────────────────
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  URLs del sistema${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  🌐 App:       ${CYAN}$BASE${NC}"
echo -e "  🛡  Admin:     ${CYAN}$BASE/admin${NC}"
echo -e "  📚 Swagger:   ${CYAN}$BASE/api/docs${NC}"

# Cliente de prueba
CLIENT_ID=$(docker compose exec -T postgres \
  psql -U papas_user -d papas_db -t \
  -c "SELECT id FROM clientes LIMIT 1;" 2>/dev/null | tr -d ' \n')
if [ -n "$CLIENT_ID" ]; then
  echo -e "  🛒 Cliente:   ${CYAN}$BASE/order?client_id=$CLIENT_ID${NC}"
fi

echo ""
