export const GMAIL_READONLY_SCOPE = 'https://www.googleapis.com/auth/gmail.readonly';

export interface GoogleProviderLike {
  addScope(scope: string): unknown;
  setCustomParameters(params: Record<string, string>): unknown;
}

export interface CreateGoogleProviderOptions {
  scopes?: readonly string[];
  prompt?: string;
  loginHint?: string;
}

export function createConfiguredGoogleProvider<T extends GoogleProviderLike>(
  ProviderCtor: new () => T,
  options: CreateGoogleProviderOptions = {},
): T {
  const provider = new ProviderCtor();
  for (const scope of options.scopes ?? []) {
    if (scope) {
      provider.addScope(scope);
    }
  }
  const params: Record<string, string> = {
    prompt: options.prompt ?? 'select_account',
  };
  if (options.loginHint && options.loginHint.trim()) {
    params.login_hint = options.loginHint.trim();
  }
  provider.setCustomParameters(params);
  return provider;
}

export function getFirebaseAuthErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const rawCode = (err as { code?: unknown }).code;
    if (typeof rawCode === 'string' && rawCode.trim()) {
      return rawCode.trim().toLowerCase();
    }
  }
  if (err instanceof Error) {
    const match = err.message.match(/auth\/[a-z0-9-]+/i);
    if (match) return match[0].toLowerCase();
  }
  return '';
}

export function isUserCancelledAuthError(err: unknown): boolean {
  const code = getFirebaseAuthErrorCode(err);
  return (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    code === 'auth/user-cancelled'
  );
}

export function isPopupBlockedOrUnsupportedError(err: unknown): boolean {
  const code = getFirebaseAuthErrorCode(err);
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/popup-blocked-by-browser' ||
    code === 'auth/operation-not-supported-in-this-browser'
  );
}

export interface GoogleSignInWithFallbackDeps<TAuth, TProvider extends GoogleProviderLike, TResult, TUser> {
  auth: TAuth;
  createProvider: () => TProvider;
  signInWithPopup: (auth: TAuth, provider: TProvider) => Promise<TResult>;
  signInWithRedirect: (auth: TAuth, provider: TProvider) => Promise<void>;
  extractUser: (result: TResult) => TUser;
  extractAccessToken: (result: TResult) => string | null;
}

export interface GoogleSignInWithFallbackOutcome<TProvider extends GoogleProviderLike, TUser> {
  status: 'authenticated' | 'redirect_started';
  user?: TUser;
  accessToken: string | null;
  provider: TProvider;
}

/**
 * Executes an explicit user-initiated Google sign-in via popup and preserves
 * the exact same `select_account` provider in the redirect fallback when
 * popups are blocked or unsupported. User cancellations are NEVER redirected.
 */
export async function executeGoogleSignInWithFallback<
  TAuth,
  TProvider extends GoogleProviderLike,
  TResult,
  TUser,
>(
  deps: GoogleSignInWithFallbackDeps<TAuth, TProvider, TResult, TUser>,
): Promise<GoogleSignInWithFallbackOutcome<TProvider, TUser>> {
  const provider = deps.createProvider();
  try {
    const result = await deps.signInWithPopup(deps.auth, provider);
    return {
      status: 'authenticated',
      user: deps.extractUser(result),
      accessToken: deps.extractAccessToken(result),
      provider,
    };
  } catch (err) {
    if (isUserCancelledAuthError(err)) {
      throw err;
    }
    if (isPopupBlockedOrUnsupportedError(err)) {
      await deps.signInWithRedirect(deps.auth, provider);
      return {
        status: 'redirect_started',
        accessToken: null,
        provider,
      };
    }
    throw err;
  }
}

export interface ProcessRedirectDeps<TAuth, TResult, TUser> {
  auth: TAuth;
  getRedirectResult: (auth: TAuth) => Promise<TResult | null>;
  extractUser: (result: TResult) => TUser;
  extractAccessToken: (result: TResult) => string | null;
}

export async function processPendingGoogleRedirectResult<TAuth, TResult, TUser>(
  deps: ProcessRedirectDeps<TAuth, TResult, TUser>,
): Promise<{ user: TUser; accessToken: string | null } | null> {
  const result = await deps.getRedirectResult(deps.auth);
  if (!result) return null;
  return {
    user: deps.extractUser(result),
    accessToken: deps.extractAccessToken(result),
  };
}

export interface AppLogoutDeps {
  clearGmailToken: () => void;
  clearOutlookToken: () => void;
  clearByokKey: () => void;
  clearAppSessionStorage?: () => void;
  signOutFirebase: () => Promise<void>;
}

export interface AppLogoutOutcome {
  signedOut: true;
  gmailTokenCleared: true;
  outlookTokenCleared: true;
  byokCleared: true;
  globalGoogleSessionRevoked: false;
  silentLoginTriggered: false;
}

/**
 * Signs out of the EuroLedger Firebase session and clears all user-bound
 * OAuth/session caches WITHOUT ending the global Google account session
 * and WITHOUT triggering any new OAuth authorization or silent sign-in.
 */
export async function executeAppLogout(deps: AppLogoutDeps): Promise<AppLogoutOutcome> {
  try {
    deps.clearGmailToken();
  } catch {
    // Ignore storage clear failures
  }
  try {
    deps.clearOutlookToken();
  } catch {
    // Ignore storage clear failures
  }
  try {
    deps.clearByokKey();
  } catch {
    // Ignore storage clear failures
  }
  try {
    deps.clearAppSessionStorage?.();
  } catch {
    // Ignore storage clear failures
  }
  await deps.signOutFirebase();
  return {
    signedOut: true,
    gmailTokenCleared: true,
    outlookTokenCleared: true,
    byokCleared: true,
    globalGoogleSessionRevoked: false,
    silentLoginTriggered: false,
  };
}
