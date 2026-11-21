# Configuração do Administrador Principal (`admin: true`) — EuroLedger

O acesso à consola administrativa (`/admin` e rotas `/api/admin/*`) **nunca** é concedido por cadastro público, sessão Demo, dados graváveis pelo cliente ou correspondência isolada de e-mail no frontend. Todas as operações exigem simultaneamente:

1. **Token Firebase válido** autenticado via Google ou E-mail/Senha.
2. **E-mail verificado** (`email_verified === true`).
3. **Custom Claim `admin: true`** emitida exclusivamente via Firebase Admin SDK.
4. **Correspondência estrita** com a variável de ambiente do servidor `ADMIN_EMAIL`.

Além disso, as regras `firestore.rules` bloqueiam leitura/listagem direta do cliente em coleções administrativas (`users` list, `vipKeys` list/create/delete, `auditLogs` get) e isolam subcoleções privadas (`/invoices`, `/inventory`, `/bankTransactions`) estritamente por `request.auth.uid == userId`. Toda a administração de metadados ocorre pelos endpoints `/api/admin/*` que verificam a claim e o `ADMIN_EMAIL` no servidor.

---

## 1. Pré-requisitos no Ambiente Privilegiado

Execute estes comandos **somente** na máquina operacional segura do proprietário ou pipeline privilegiado com credenciais de Service Account (nunca no browser e nunca versionar chaves JSON):

```bash
export GOOGLE_APPLICATION_CREDENTIALS="/caminho/seguro/service-account.json"
export ADMIN_EMAIL="admin@seu-dominio.eu"
```

---

## 2. Conceder a Claim (`admin: true`) a um UID Explícito

Simulação (`--dry-run`, não altera o Firebase Auth):
```bash
ADMIN_EMAIL="admin@seu-dominio.eu" npm run admin:claim -- --uid "<FIREBASE_UID>" --dry-run
```

Aplicação real (preserva quaisquer claims anteriores existentes no utilizador):
```bash
ADMIN_EMAIL="admin@seu-dominio.eu" npm run admin:claim -- --uid "<FIREBASE_UID>"
```

O script `scripts/grant-admin-claim.ts` recusa imediatamente a operação se:
- `--uid` estiver vazio;
- `ADMIN_EMAIL` não estiver definido no servidor;
- `emailVerified` for `false`;
- O e-mail da conta diferir de `ADMIN_EMAIL`.

---

## 3. Renovação do Token Após Conceder/Alterar Claims

Custom Claims ficam embutidas no JWT (ID token) emitido pelo Firebase Auth (válido até 1 hora):

- Na interface do EuroLedger, o utilizador pode clicar em **Revalidar Token** na tela `403` de `/admin` (que executa `firebaseUser.getIdTokenResult(true)`), **ou** terminar sessão e iniciar sessão novamente.

---

## 4. Revogação Imediata de Privilégios

Para remover a claim `admin` (preservando outras claims existentes) e **revogar os refresh tokens** da sessão:

```bash
ADMIN_EMAIL="admin@seu-dominio.eu" npm run admin:claim -- --uid "<FIREBASE_UID>" --revoke
```

Após `--revoke`, novas sessões deixam de receber `admin: true`, e é recomendado também atualizar/remover `ADMIN_EMAIL` caso o administrador principal mude.
