import test from 'node:test';
import assert from 'node:assert/strict';
import { executeAdminClaimOperation, type AdminAuthClient, type AdminAuthUserRecord } from './grant-admin-claim.ts';

function createMockAdminAuth(users: Record<string, AdminAuthUserRecord>) {
  const revokedUids: string[] = [];
  const client: AdminAuthClient = {
    async getUser(uid) {
      const u = users[uid];
      if (!u) throw new Error(`User ${uid} not found`);
      return u;
    },
    async setCustomUserClaims(uid, claims) {
      users[uid] = { ...users[uid], customClaims: claims || undefined };
    },
    async revokeRefreshTokens(uid) {
      revokedUids.push(uid);
    },
  };
  return { client, users, revokedUids };
}

test('executeAdminClaimOperation grants admin:true only when emailVerified matches ADMIN_EMAIL and preserves existing claims', async () => {
  const { client, users, revokedUids } = createMockAdminAuth({
    'uid-valid-admin': {
      uid: 'uid-valid-admin',
      email: 'admin@euroledger.example',
      emailVerified: true,
      customClaims: { partnerOrg: 'paris-audit' },
    },
    'uid-unverified': {
      uid: 'uid-unverified',
      email: 'admin@euroledger.example',
      emailVerified: false,
      customClaims: {},
    },
    'uid-other-email': {
      uid: 'uid-other-email',
      email: 'user@euroledger.example',
      emailVerified: true,
      customClaims: {},
    },
  });

  await assert.rejects(
    executeAdminClaimOperation(client, {
      uid: 'uid-unverified',
      adminEmail: 'admin@euroledger.example',
      action: 'grant',
    }),
    /não possui e-mail verificado/,
  );

  await assert.rejects(
    executeAdminClaimOperation(client, {
      uid: 'uid-other-email',
      adminEmail: 'admin@euroledger.example',
      action: 'grant',
    }),
    /não corresponde ao ADMIN_EMAIL/,
  );

  const dryRes = await executeAdminClaimOperation(client, {
    uid: 'uid-valid-admin',
    adminEmail: 'admin@euroledger.example',
    action: 'grant',
    dryRun: true,
  });
  assert.equal(dryRes.applied, false);
  assert.equal(users['uid-valid-admin'].customClaims?.admin, undefined);

  const grantRes = await executeAdminClaimOperation(client, {
    uid: 'uid-valid-admin',
    adminEmail: 'admin@euroledger.example',
    action: 'grant',
  });
  assert.equal(grantRes.applied, true);
  assert.deepEqual(users['uid-valid-admin'].customClaims, {
    partnerOrg: 'paris-audit',
    admin: true,
  });

  const revokeRes = await executeAdminClaimOperation(client, {
    uid: 'uid-valid-admin',
    adminEmail: 'admin@euroledger.example',
    action: 'revoke',
  });
  assert.equal(revokeRes.applied, true);
  assert.deepEqual(users['uid-valid-admin'].customClaims, { partnerOrg: 'paris-audit' });
  assert.deepEqual(revokedUids, ['uid-valid-admin']);
});
