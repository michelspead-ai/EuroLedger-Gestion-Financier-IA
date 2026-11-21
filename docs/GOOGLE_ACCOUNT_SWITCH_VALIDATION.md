# Validação Manual — Seletor de Conta Google & Logout Limpo (EuroLedger)

## Objetivo
Garantir que, após terminar sessão no EuroLedger com uma Conta Google A, um novo clique em **Continuar com Google** abra sempre o seletor oficial de contas (`prompt: 'select_account'`), permitindo escolher a Conta Google B, cancelar e voltar a tentar, **sem** encerrar a sessão global do navegador no Google e **sem** autenticar silenciosamente após o logout.

## Configuração Implementada no Código
- `src/lib/googleAuth.ts` (`createConfiguredGoogleProvider`, `executeGoogleSignInWithFallback`, `processPendingGoogleRedirectResult`, `executeAppLogout`)
- `src/lib/firebase.ts`:
  - `signInWithGoogleAccount()`: instancia `new GoogleAuthProvider()` por pedido com `setCustomParameters({ prompt: 'select_account' })` e zero escopos Workspace (`scopes: []`).
  - `signInWithGoogleWorkspace()`: mantém escopo `https://www.googleapis.com/auth/gmail.readonly` apenas sob demanda no módulo de e-mails, também com `prompt: 'select_account'`.
  - Fallback para `signInWithRedirect(auth, provider)` acionado exclusivamente em bloqueio/incompatibilidade de popup (`auth/popup-blocked`, `auth/popup-blocked-by-browser`, `auth/operation-not-supported-in-this-browser`), preservando o mesmo provider com `prompt: 'select_account'`.
  - `consumeGoogleRedirectResult()` executado uma vez na montagem de `AppShell` (`src/App.tsx`).
  - `logoutAccount()`: limpa `cachedGmailAccessToken`, `cachedOutlookAccessToken`, chave BYOK local (`clearEncryptedByokKey`), chaves `euroledger*` no `sessionStorage` e invoca `signOut(auth)` apenas na sessão Firebase da aplicação. Não chama URL de logout global do Google (`accounts.google.com/Logout`) nem revoga o navegador inteiro.

## Roteiro de Validação Manual (Duas Contas Google)
1. **Pré-requisito**: No navegador de teste, manter duas contas Google ativas na sessão global (Conta A e Conta B). Abrir a tela inicial autenticável do EuroLedger (`/?` sem `?autostart=1`), aceitar o checkbox RGPD.
2. **Login com Conta A**:
   - Clicar em **Continuar com Google**.
   - Confirmar que o popup/redirect apresenta o ecrã *Escolha uma conta* do Google.
   - Selecionar **Conta A** e confirmar entrada na aplicação com UID/e-mail da Conta A.
   - (Opcional) No separador **E-mails Gmail & Outlook**, conectar Gmail e verificar token ativo para a Conta A.
3. **Logout da Aplicação**:
   - Clicar em **Terminar Sessão**.
   - **Resultado esperado**: A aplicação regressa à tela de autenticação imediatamente, sem disparo automático de login silencioso e sem redirecionamento para `accounts.google.com/Logout`. Abrir outro separador Google (ex.: `myaccount.google.com`) e confirmar que a sessão global Google continua intacta.
   - Confirmar que estados anteriores (faturas, tokens Gmail/Outlook em memória, estado admin) foram limpos.
4. **Cancelamento no Seletor**:
   - Clicar novamente em **Continuar com Google**.
   - Confirmar que o seletor de conta abre novamente com **Conta A** e **Conta B** listadas.
   - Fechar o popup (`X`) sem escolher conta (`auth/popup-closed-by-user`).
   - **Resultado esperado**: Mensagem localizada exibida na tela de login (`A janela de início de sessão Google foi fechada antes de concluir.`), sem fallback indesejado em loop nem sessão autenticada.
5. **Nova Tentativa & Troca para Conta B**:
   - Clicar em **Continuar com Google** imediatamente após o cancelamento.
   - Selecionar **Conta B**.
   - **Resultado esperado**: Autenticação concluída com a **Conta B** isolada; ao abrir **E-mails Gmail & Outlook**, não existem tokens nem mensagens da Conta A; ao aceder `/admin` (se Conta B não for `ADMIN_EMAIL` + claim `admin: true`), o acesso permanece `403`.
6. **Fallback por Redirect (opcional com popups bloqueados)**:
   - Bloquear popups nas definições do navegador para a origem do preview.
   - Clicar em **Continuar com Google**.
   - **Resultado esperado**: Redirecionamento ao seletor oficial do Google com parâmetro `prompt=select_account` preservado na URL OAuth e conclusão da sessão ao regressar via `consumeGoogleRedirectResult()`.
