#!/bin/sh
set -e

echo "🚀 Iniciando Papas de Oro Backend..."

echo "⏳ Corriendo migraciones Prisma..."
npx prisma migrate deploy

echo "🌱 Corriendo seeds si es necesario..."
node dist/seed.js || echo "Seed ya ejecutado o no encontrado"

echo "✅ Arrancando servidor NestJS..."
exec node dist/main.js
