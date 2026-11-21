import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createConfiguredGoogleProvider,
  executeAppLogout,
  executeGoogleSignInWithFallback,
  getFirebaseAuthErrorCode,
  GMAIL_READONLY_SCOPE,
  isPopupBlockedOrUnsupportedError,
  isUserCancelledAuthError,
  processPendingGoogleRedirectResult,
} from './googleAuth';
import { canDisplayAdminUi } from '../utils/adminAuth';

class MockGoogleProvider {
  readonly scopes: string[] = [];
  customParams: Record<string, string> = {};

  addScope(scope: string): this {
    this.scopes.push(scope);
    return this;
  }

  setCustomParameters(params: Record<string, string>): this {
    this.customParams = { ...this.customParams, ...params };
    return this;
  }
}

test('createConfiguredGoogleProvider enforces prompt: select_account and keeps login scopes separate from Gmail scope', () => {
  const loginProvider = createConfiguredGoogleProvider(MockGoogleProvider, {
    scopes: [],
    prompt: 'select_account',
  });
  assert.deepEqual(loginProvider.scopes, []);
  assert.deepEqual(loginProvider.customParams, { prompt: 'select_account' });

  const gmailProvider = createConfiguredGoogleProvider(MockGoogleProvider, {
    scopes: [GMAIL_READONLY_SCOPE],
    prompt: 'select_account',
  });
  assert.deepEqual(gmailProvider.scopes, [GMAIL_READONLY_SCOPE]);
  assert.deepEqual(gmailProvider.customParams, { prompt: 'select_account' });
});

test('executeGoogleSignInWithFallback preserves select_account across popup, redirect fallback, and cancellation', async () => {
  const fakeAuth = { name: 'mock-auth' };

  // 1. Popup succeeds directly
  const okOutcome = await executeGoogleSignInWithFallback({
    auth: fakeAuth,
    createProvider: () => createConfiguredGoogleProvider(MockGoogleProvider),
    signInWithPopup: async (_auth, provider) => {
      assert.equal(provider.customParams.prompt, 'select_account');
      return { uid: 'u-google-1', email: 'alice@example.eu', token: 'tok-1' };
    },
    signInWithRedirect: async () => {
      throw new Error('redirect should not be called on popup success');
    },
    extractUser: (res) => res,
    extractAccessToken: (res) => res.token,
  });
  assert.equal(okOutcome.status, 'authenticated');
  assert.equal(okOutcome.user?.uid, 'u-google-1');
  assert.equal(okOutcome.accessToken, 'tok-1');

  // 2. Popup blocked falls back to signInWithRedirect with SAME select_account provider
  let redirectedWithProvider: MockGoogleProvider | null = null;
  const blockedOutcome = await executeGoogleSignInWithFallback({
    auth: fakeAuth,
    createProvider: () => createConfiguredGoogleProvider(MockGoogleProvider),
    signInWithPopup: async () => {
      const err = new Error('Popup blocked') as Error & { code?: string };
      err.code = 'auth/popup-blocked';
      throw err;
    },
    signInWithRedirect: async (_auth, provider) => {
      redirectedWithProvider = provider;
    },
    extractUser: (res: { uid: string }) => res,
    extractAccessToken: () => null,
  });
  assert.equal(blockedOutcome.status, 'redirect_started');
  assert.ok(redirectedWithProvider);
  assert.equal(
    (redirectedWithProvider as MockGoogleProvider).customParams.prompt,
    'select_account',
  );

  // 3. User closed popup -> rethrown, NEVER triggers redirect or silent retry
  let redirectCalledOnCancel = false;
  await assert.rejects(
    executeGoogleSignInWithFallback({
      auth: fakeAuth,
      createProvider: () => createConfiguredGoogleProvider(MockGoogleProvider),
      signInWithPopup: async () => {
        const err = new Error('Closed by user') as Error & { code?: string };
        err.code = 'auth/popup-closed-by-user';
        throw err;
      },
      signInWithRedirect: async () => {
        redirectCalledOnCancel = true;
      },
      extractUser: (res: { uid: string }) => res,
      extractAccessToken: () => null,
    }),
    (err: unknown) => getFirebaseAuthErrorCode(err) === 'auth/popup-closed-by-user',
  );
  assert.equal(redirectCalledOnCancel, false);
  assert.equal(isUserCancelledAuthError({ code: 'auth/popup-closed-by-user' }), true);
  assert.equal(isPopupBlockedOrUnsupportedError({ code: 'auth/popup-blocked' }), true);
});

test('processPendingGoogleRedirectResult returns null when idle (zero silent login) and parses pending account switch result', async () => {
  const idle = await processPendingGoogleRedirectResult({
    auth: { name: 'mock-auth' },
    getRedirectResult: async () => null,
    extractUser: (r: { uid: string }) => r,
    extractAccessToken: () => null,
  });
  assert.equal(idle, null);

  const switched = await processPendingGoogleRedirectResult({
    auth: { name: 'mock-auth' },
    getRedirectResult: async () => ({ uid: 'u-google-2', token: 'tok-switched' }),
    extractUser: (r) => r,
    extractAccessToken: (r) => r.token,
  });
  assert.equal(switched?.user.uid, 'u-google-2');
  assert.equal(switched?.accessToken, 'tok-switched');
});

test('executeAppLogout clears Gmail/Outlook/BYOK/session tokens without revoking global Google session or re-authenticating', async () => {
  let gmailToken: string | null = 'gmail-user-a-token';
  let outlookToken: string | null = 'outlook-user-a-token';
  let byokKey: string | null = 'byok-user-a-secret';
  let sessionKeysCleared = false;
  let firebaseSignOutCalls = 0;

  const outcome = await executeAppLogout({
    clearGmailToken: () => {
      gmailToken = null;
    },
    clearOutlookToken: () => {
      outlookToken = null;
    },
    clearByokKey: () => {
      byokKey = null;
    },
    clearAppSessionStorage: () => {
      sessionKeysCleared = true;
    },
    signOutFirebase: async () => {
      firebaseSignOutCalls += 1;
    },
  });

  assert.equal(gmailToken, null);
  assert.equal(outlookToken, null);
  assert.equal(byokKey, null);
  assert.equal(sessionKeysCleared, true);
  assert.equal(firebaseSignOutCalls, 1);
  assert.deepEqual(outcome, {
    signedOut: true,
    gmailTokenCleared: true,
    outlookTokenCleared: true,
    byokCleared: true,
    globalGoogleSessionRevoked: false,
    silentLoginTriggered: false,
  });

  // Switching from admin Google account A to non-admin Google account B never retains admin access
  assert.equal(
    canDisplayAdminUi({
      isDemoSession: false,
      emailVerified: true,
      email: 'account-b@example.eu',
      claims: { admin: false },
      serverAuthorized: false,
      configuredAdminEmail: 'admin@example.eu',
    }),
    false,
  );
});

test('executeAppLogout remains robust even if optional session clearers throw or are missing', async () => {
  const outcome = await executeAppLogout({
    clearGmailToken: () => { throw new Error('storage error'); },
    clearOutlookToken: () => {},
    clearByokKey: () => {},
    signOutFirebase: async () => {},
  });
  assert.equal(outcome.signedOut, true);
  assert.equal(outcome.gmailTokenCleared, true);
});

test('support ticket isolation mock verifies bearer token scoping per user UID', async () => {
  const mockTicketsDb = new Map<string, Array<{ id: string; userId: string; title: string }>>([
    ['uid-user-1', [{ id: 'tk-1', userId: 'uid-user-1', title: 'Ticket 1' }]],
    ['uid-user-2', [{ id: 'tk-2', userId: 'uid-user-2', title: 'Ticket 2' }]],
  ]);

  const fetchUserTickets = (authHeader?: string) => {
    // Simulate token verification
    const token = authHeader?.replace('Bearer ', '');
    const uid = token === 'token-1' ? 'uid-user-1' : token === 'token-2' ? 'uid-user-2' : null;
    if (!uid) throw new Error('Unauthorized');
    return mockTicketsDb.get(uid) || [];
  };

  const user1Tickets = fetchUserTickets('Bearer token-1');
  assert.equal(user1Tickets.length, 1);
  assert.equal(user1Tickets[0].id, 'tk-1');
  assert.equal(user1Tickets[0].userId, 'uid-user-1');

  const user2Tickets = fetchUserTickets('Bearer token-2');
  assert.equal(user2Tickets.length, 1);
  assert.equal(user2Tickets[0].id, 'tk-2');

  assert.throws(() => fetchUserTickets('Bearer invalid-token'), /Unauthorized/);
});

