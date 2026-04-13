#!/bin/bash
# =============================================
# setup-wsl.sh — Instalación completa desde cero
# Ejecutar UNA sola vez en WSL nuevo
# =============================================
set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${CYAN}"
cat << 'EOF'
  ╔═══════════════════════════════════════╗
  ║   🥔 Papas de Oro — Setup WSL        ║
  ║   Instalación inicial completa        ║
  ╚═══════════════════════════════════════╝
EOF
echo -e "${NC}"

# ── 1. Actualizar sistema ─────────────────────────────────────
echo -e "${YELLOW}[1/6] Actualizando sistema...${NC}"
sudo apt-get update -qq

# ── 2. Instalar Docker ────────────────────────────────────────
echo -e "${YELLOW}[2/6] Verificando Docker...${NC}"
if ! command -v docker &>/dev/null; then
  echo "Instalando Docker..."
  curl -fsSL https://get.docker.com | sh
  sudo usermod -aG docker $USER
  echo -e "${GREEN}✅ Docker instalado${NC}"
  echo -e "${YELLOW}⚠️  Reinicia WSL y vuelve a ejecutar: wsl --shutdown${NC}"
  exit 0
else
  echo -e "${GREEN}✅ Docker ya instalado: $(docker --version)${NC}"
fi

# Docker Compose plugin
if ! docker compose version &>/dev/null; then
  echo "Instalando Docker Compose plugin..."
  sudo apt-get install -y docker-compose-plugin
fi
echo -e "${GREEN}✅ Docker Compose: $(docker compose version --short)${NC}"

# ── 3. Instalar Node.js 20 ────────────────────────────────────
echo -e "\n${YELLOW}[3/6] Verificando Node.js...${NC}"
if ! command -v node &>/dev/null || [[ $(node -v | cut -d. -f1 | tr -d 'v') -lt 18 ]]; then
  echo "Instalando Node.js 20 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
fi
echo -e "${GREEN}✅ Node.js: $(node -v) | npm: $(npm -v)${NC}"

# ── 4. Instalar dependencias del proyecto ─────────────────────
echo -e "\n${YELLOW}[4/6] Instalando dependencias...${NC}"

echo "  → Backend..."
cd backend && npm install --silent && cd ..

echo "  → Frontend..."
cd frontend && npm install --silent && cd ..

echo -e "${GREEN}✅ Dependencias instaladas${NC}"

# ── 5. Configurar .env ────────────────────────────────────────
echo -e "\n${YELLOW}[5/6] Configurando variables de entorno...${NC}"
if [ ! -f .env ]; then
  cp .env.example .env
  # Configurar para localhost
  sed -i 's|BASE_URL=.*|BASE_URL=http://localhost|' .env
  sed -i 's|VITE_API_URL=.*|VITE_API_URL=http://localhost/api|' .env
  sed -i 's|VITE_BASE_URL=.*|VITE_BASE_URL=http://localhost|' .env
  echo -e "${GREEN}✅ .env creado para localhost${NC}"
else
  echo -e "${GREEN}✅ .env ya existe${NC}"
fi

# ── 6. Dar permisos a scripts ─────────────────────────────────
echo -e "\n${YELLOW}[6/6] Configurando scripts...${NC}"
chmod +x scripts/*.sh
echo -e "${GREEN}✅ Scripts listos${NC}"

# ── Resumen final ─────────────────────────────────────────────
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  ✅ Setup completado                          ${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  Próximos pasos:"
echo ""
echo -e "  ${CYAN}# Opción A: Docker completo (recomendado)${NC}"
echo -e "  ./scripts/start-local.sh"
echo ""
echo -e "  ${CYAN}# Opción B: Dev con hot-reload${NC}"
echo -e "  ./scripts/dev.sh"
echo ""
echo -e "  ${YELLOW}# Si agregaste tu usuario a docker y es la primera vez:${NC}"
echo -e "  ${YELLOW}# Cierra WSL y abre de nuevo antes de correr Docker${NC}"
echo ""
