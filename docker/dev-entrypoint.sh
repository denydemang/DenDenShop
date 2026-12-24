#!/bin/sh
set -e

mkdir -p /app/data/uploads

node /app/docker/wait-for-db.mjs

echo "[DenDenShop Dev] Menyiapkan Prisma Client..."
npx prisma generate

echo "[DenDenShop Dev] Menyiapkan skema database MySQL..."
npx prisma db push --skip-generate --schema=/app/prisma/schema.prisma

echo "[DenDenShop Dev] Memeriksa data awal database (seeder dilewati otomatis jika data sudah ada)..."
node /app/prisma/seed.mjs

echo "[DenDenShop Dev] Menjalankan Next.js dev server (hot reload) di port ${PORT:-3000}..."
exec npx next dev --turbopack --hostname 0.0.0.0 --port "${PORT:-3000}"
