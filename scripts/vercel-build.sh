#!/usr/bin/env bash
# Vercel build: compile the API, then build the Angular shop.
# When a Postgres DATABASE_URL is connected (Neon via the Vercel
# integration), the schema is pushed and the catalogue seeded here,
# so connecting the database and redeploying is the only manual step.
set -euo pipefail

cd server
npm install --no-audit --no-fund

# Neon/Vercel integrations may name the URL differently.
DB_URL="${DATABASE_URL:-${POSTGRES_PRISMA_URL:-${POSTGRES_URL:-}}}"
if [ -n "$DB_URL" ]; then
  export DATABASE_URL="$DB_URL"
  npx prisma generate --schema prisma/schema.postgres.prisma
  npx prisma db push --schema prisma/schema.postgres.prisma --skip-generate
  npx tsx prisma/seed.ts
else
  echo "No DATABASE_URL yet - building API with the local schema; shop will use its catalogue fallback."
  npx prisma generate
fi

npx tsc
cd ..
npx ng build
