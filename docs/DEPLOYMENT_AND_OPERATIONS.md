# Operações, Variáveis de Ambiente e Deploy — EuroLedger (`europe-west1`)

> **Atenção:** Este documento regista os passos operacionais e o comando explícito de deploy. **Nenhum deploy, provisionamento ou atribuição de privilégio em produção deve ser executado automaticamente a partir de ambientes de revisão.**

---

## 1. Regiões Reais Configuradas
- **Firebase Cloud Functions v2:** `europe-west1` (Bélgica, UE) definido em `functions/index.ts` e reescrita Hosting `/api/**` em `firebase.json`.
- **Cloud Firestore:** Base de dados nomeada `ai-studio-6a8331b5-d0fa-456e-b2c8-99326ace1e48` (provisionada no projeto `gen-lang-client-0835804841`, região UE).
- **Firebase Storage:** Bucket configurado em `firebase-applet-config.json` com regras de isolamento por UID em `storage.rules` (requer inicialização manual do bucket na região `europe-west1` no console Firebase, se ainda não ativo).

---

## 2. Variáveis de Ambiente por Modo (Sem Segredos Versionados)

### Ambiente `demo` (Desenvolvimento / Testes Controlados)
```env
APP_MODE="demo"
APP_URL="http://localhost:3000"
ADMIN_EMAIL="admin@euroledger.example"
GEMINI_API_KEY="<definido-nas-secrets>"
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
VITE_MICROSOFT_CLIENT_ID="<opcional-azure-app-client-id>"
```

### Ambiente `production` (Operação Real UE)
```env
APP_MODE="production"
APP_URL="https://seu-dominio-eu.web.app"
ADMIN_EMAIL="<email-verificado-do-administrador>"
GEMINI_API_KEY="<definido-no-secret-manager>"
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_PRICE_PRO="price_..."
STRIPE_PRICE_BUSINESS="price_..."
STRIPE_PRICE_GOLD="price_..."
STRIPE_PRICE_GOLD_METERED="price_..."
VITE_MICROSOFT_CLIENT_ID="<azure-app-client-id>"
```

**Regra de validação:** `validateModeConfiguration()` recusa `sk_live_` quando `APP_MODE=demo` e recusa `sk_test_` ou ausência de `STRIPE_WEBHOOK_SECRET` quando `APP_MODE=production`. A chave BYOK do plano Gratuito (`X-User-Gemini-Key`) trafega apenas por pedido e nunca é gravada nem registada em logs no servidor.

---

## 3. Verificação Pré-Deploy e Emuladores Locais

### Scripts Disponíveis (`package.json`)
- `npm run lint` — verificação TypeScript (`tsc --noEmit`).
- `npm run lint:rules` — validação sintática/segurança via `@firebase/eslint-plugin-security-rules`.
- `npm run test:rules` — validação estrutural de `firestore.rules`, `storage.rules` e `firebase-blueprint.json`.
- `npm test` — suíte automatizada (`finance`, `adminAuth`, `grant-admin-claim`, `apiApp` billing/concorrência/admin/upload/exclusão).
- `npm run verify:predeploy` — executa toda a cadeia acima + `npm run build` + verificação bundle Cloud Functions v2.
- `npm run emulators` — inicia emuladores locais Auth, Firestore, Functions, Storage e Hosting (requer **Java JDK 17+** e dependências em `functions/`).

---

## 4. Configuração Inicial e Comando Explícito de Deploy (NÃO EXECUTAR AUTOMATICAMENTE)

1. Instalar dependências da Cloud Function:
   ```bash
   npm --prefix functions ci
   ```
2. Autenticar no Firebase CLI e selecionar projeto:
   ```bash
   firebase login
   firebase use gen-lang-client-0835804841
   ```
3. Registar segredos no Firebase Secrets (`functions:secrets:set`):
   - `GEMINI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ADMIN_EMAIL`
4. Configurar OAuth:
   - Google Workspace (`https://www.googleapis.com/auth/gmail.readonly`) já configurado no projeto GCP com origens autorizadas do domínio de produção.
   - Outlook (`Mail.Read`): registar aplicação SPA no Microsoft Entra ID com redirect URI exata de produção e preencher `VITE_MICROSOFT_CLIENT_ID`.
5. Configurar Stripe Webhook apontando para `https://<dominio>/api/billing/webhook` escutando:
   - `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`, `invoice.paid`.
6. **Comando explícito de deploy (executar apenas após aprovação e verificação em staging):**
   ```bash
   firebase deploy --only hosting,functions,firestore,storage --project gen-lang-client-0835804841
   ```
7. Atribuir claim `admin: true` seguindo `docs/ADMIN_CLAIMS.md`.

---

## 5. Separação Técnica vs. Conformidade Legal/Fiscal
- Os validadores automáticos de Stripe (assinatura + idempotência + estados) e de **FEC Francês** (`validateFecTechnicalFormat`: 18 colunas, formato de data `YYYYMMDD` e equilíbrio Débito/Crédito por lançamento) validam a **integridade técnica**.
- A conformidade fiscal oficial (TVA/IVA intracomunitário, retenções locais, certificação legal de arquivo FEC e parametrização da conta Stripe Tax) requer revisão de um **contabilista certificado** antes de operação comercial.
