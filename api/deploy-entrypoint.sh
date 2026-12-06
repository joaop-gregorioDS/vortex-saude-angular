#!/bin/sh
# Cria/atualiza o esquema do banco e, na primeira subida, carrega os dados fictícios de demonstração.
set -e
npx prisma db push --accept-data-loss --skip-generate
if [ ! -f /data/.seeded ] && [ "${SEED_ON_START:-true}" = "true" ]; then
  echo "Carregando dados de demonstração..."
  npx tsx src/seed.ts
  touch /data/.seeded
fi
exec npx tsx src/server.ts
