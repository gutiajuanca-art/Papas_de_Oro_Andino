#!/bin/bash
# =============================================
# deploy.sh — Deploy a Raspberry Pi o VPS
# Uso: ./scripts/deploy.sh [IP_DEL_SERVIDOR]
# =============================================
set -e

SERVER=${1:-"192.168.1.100"}
USER=${2:-"pi"}
REMOTE_DIR="/home/$USER/papas-oro"

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${CYAN}🚀 Desplegando a $USER@$SERVER...${NC}"

# ── Sincronizar archivos (excluir node_modules y .git) ────────
echo -e "${YELLOW}📤 Copiando archivos...${NC}"
rsync -avz --progress \
  --exclude='node_modules' \
  --exclude='.git' \
  --exclude='dist' \
  --exclude='*.log' \
  ./ "$USER@$SERVER:$REMOTE_DIR/"

# ── Ejecutar en el servidor ────────────────────────────────────
echo -e "${YELLOW}⚙️  Ejecutando en servidor...${NC}"
ssh "$USER@$SERVER" "
  cd $REMOTE_DIR
  
  # Crear .env si no existe
  if [ ! -f .env ]; then
    cp .env.example .env
    echo '⚠️  IMPORTANTE: Edita el .env en el servidor con tus datos reales'
  fi

  # Build y restart
  docker compose build
  docker compose down
  docker compose up -d

  echo '✅ Deploy completado'
  docker compose ps
"

echo -e "\n${GREEN}✅ Deploy finalizado${NC}"
echo -e "  🌐 App en: ${CYAN}https://papasdeoroandino.rodosys.com${NC}"
