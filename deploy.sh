#!/bin/bash
set -e

echo "=== Deploy Papas de Oro ==="

echo "→ Parando frontend y nginx (sin borrar datos)"
docker-compose stop frontend nginx
docker-compose rm -f frontend nginx

echo "→ Rebuild frontend"
docker-compose build --no-cache frontend

echo "→ Rebuild backend (solo si hubo cambios)"
docker-compose build backend

echo "→ Levantando todos los servicios"
docker-compose up -d

echo "→ Estado de contenedores:"
docker-compose ps

echo "→ Logs en vivo (Ctrl+C para salir)"
docker-compose logs -f --tail=30 backend frontend nginx
