import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAdminCustomClaims,
  canDisplayAdminUi,
  projectAdminUserMetadata,
  validateAdminIdentity,
} from './adminAuth.ts';

const ADMIN_EMAIL = 'admin@euroledger.example';

test('validateAdminIdentity allows only verified email + admin:true claim + ADMIN_EMAIL match', () => {
  const valid = validateAdminIdentity(
    {
      uid: 'uid-admin-1',
      email: 'Admin@EuroLedger.example',
      emailVerified: true,
      claims: { admin: true, org: 'eu' },
    },
    ADMIN_EMAIL,
  );
  assert.deepEqual(valid, { ok: true, uid: 'uid-admin-1', email: ADMIN_EMAIL });

  // Regular user without admin claim
  const commonUser = validateAdminIdentity(
    {
      uid: 'uid-user-1',
      email: 'user@company.eu',
      emailVerified: true,
      claims: {},
    },
    ADMIN_EMAIL,
  );
  assert.equal(commonUser.ok, false);
  assert.equal(commonUser.status, 403);

  // Mismatched email even with admin:true claim
  const wrongEmail = validateAdminIdentity(
    {
      uid: 'uid-other-admin',
      email: 'other@euroledger.example',
      emailVerified: true,
      claims: { admin: true },
    },
    ADMIN_EMAIL,
  );
  assert.equal(wrongEmail.ok, false);
  assert.equal(wrongEmail.status, 403);

  // Unverified email even matching ADMIN_EMAIL with admin:true
  const unverified = validateAdminIdentity(
    {
      uid: 'uid-admin-1',
      email: ADMIN_EMAIL,
      emailVerified: false,
      claims: { admin: true },
    },
    ADMIN_EMAIL,
  );
  assert.equal(unverified.ok, false);
  assert.equal(unverified.status, 403);

  // Fail closed when ADMIN_EMAIL is not configured
  const missingCfg = validateAdminIdentity(
    {
      uid: 'uid-admin-1',
      email: ADMIN_EMAIL,
      emailVerified: true,
      claims: { admin: true },
    },
    '',
  );
  assert.equal(missingCfg.ok, false);
  assert.equal(missingCfg.status, 403);
});

test('buildAdminCustomClaims preserves unrelated custom claims on grant and revoke', () => {
  const granted = buildAdminCustomClaims({ tier: 'eu-founder', locale: 'fr' }, true);
  assert.deepEqual(granted, { tier: 'eu-founder', locale: 'fr', admin: true });

  const revoked = buildAdminCustomClaims(granted, false);
  assert.deepEqual(revoked, { tier: 'eu-founder', locale: 'fr' });
  assert.equal('admin' in revoked, false);
});

test('projectAdminUserMetadata strips non-metadata private fields', () => {
  const projected = projectAdminUserMetadata({
    uid: 'u-1',
    email: 'client@eu.example',
    displayName: 'Client EU',
    plan: 'pro',
    stripeStatus: 'active',
    monthlyInvoicesUsed: 12,
    usageMonth: '2026-11',
    gdprConsent: true,
    gdprConsentAt: '2026-11-01T00:00:00Z',
    preferredCurrency: 'EUR',
    preferredLanguage: 'fr',
    privateInvoicesDump: [{ vendor: 'Secret' }],
    stripeCustomerId: 'cus_secret',
  });
  assert.equal('privateInvoicesDump' in projected, false);
  assert.equal('stripeCustomerId' in projected, false);
  assert.equal(projected.plan, 'pro');
});

test('canDisplayAdminUi never grants entry to demo sessions or unverified users', () => {
  assert.equal(
    canDisplayAdminUi({
      isDemoSession: true,
      emailVerified: true,
      email: ADMIN_EMAIL,
      claims: { admin: true },
      serverAuthorized: true,
      configuredAdminEmail: ADMIN_EMAIL,
    }),
    false,
  );
  assert.equal(
    canDisplayAdminUi({
      isDemoSession: false,
      emailVerified: true,
      email: ADMIN_EMAIL,
      claims: { admin: true },
      serverAuthorized: false,
      configuredAdminEmail: ADMIN_EMAIL,
    }),
    false,
  );
  assert.equal(
    canDisplayAdminUi({
      isDemoSession: false,
      emailVerified: true,
      email: ADMIN_EMAIL,
      claims: { admin: true },
      serverAuthorized: true,
      configuredAdminEmail: ADMIN_EMAIL,
    }),
    true,
  );
});
