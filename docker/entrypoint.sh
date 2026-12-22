#!/bin/sh
set -e

mkdir -p /app/data/uploads

node /app/docker/wait-for-db.mjs

echo "[DenDenShop] Menyiapkan skema database MySQL..."
node /app/cli/node_modules/prisma/build/index.js db push --skip-generate --schema=/app/prisma/schema.prisma

echo "[DenDenShop] Memeriksa data awal database (seeder dilewati otomatis jika data sudah ada)..."
node /app/prisma/seed.mjs

echo "[DenDenShop] Menjalankan server di port ${PORT:-3000}..."
exec node server.js
