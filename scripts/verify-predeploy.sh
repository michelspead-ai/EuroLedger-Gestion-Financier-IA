#!/usr/bin/env bash
set -euo pipefail

echo "==> [1/6] Checking TypeScript (tsc --noEmit)..."
npm run lint

echo "==> [2/6] Checking ESLint Firebase Security Rules (eslint firestore.rules)..."
npm run lint:rules

echo "==> [3/6] Running Firestore & Storage rules structural tests..."
npm run test:rules

echo "==> [4/6] Running unit & server integration tests (finance, adminAuth, billing, deletion)..."
npm test

echo "==> [5/6] Building Vite production bundle..."
npm run build

echo "==> [6/6] Verifying Cloud Functions v2 bundle (esbuild check)..."
npx esbuild functions/index.ts --bundle --platform=node --target=node22 --format=esm --packages=external --outfile=/tmp/euroledger-functions-check.mjs
rm -f /tmp/euroledger-functions-check.mjs

echo "ALL PRE-DEPLOY CHECKS PASSED."
