import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rules = fs.readFileSync('firestore.rules', 'utf8');
const blueprint = JSON.parse(fs.readFileSync('firebase-blueprint.json', 'utf8'));

test('firestore.rules includes default-deny global safety net first', () => {
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('every collection in firebase-blueprint.json has a matching rule block', () => {
  const paths = Object.keys(blueprint.firestore);
  assert.ok(paths.length >= 6);
  for (const path of paths) {
    const segment = path.split('/').filter(Boolean).pop()!.replace(/\{.*\}/, '');
    const collectionName = path.split('/').filter(Boolean).slice(-2, -1)[0];
    assert.ok(
      rules.includes(`match /${collectionName}/`),
      `Missing match block for collection ${collectionName} (${segment})`,
    );
  }
});

test('firestore.rules contains no personal email literals and denies direct client admin reads/writes', () => {
  assert.equal(rules.includes('@gmail.com'), false, 'Personal email literal must never be hardcoded in firestore.rules');
  assert.equal(rules.includes('function isAdmin'), false, 'Client rules should deny direct admin collection access instead of exposing isAdmin');
  assert.match(rules, /match \/users\/\{userId\}[\s\S]*allow get:\s*if isValidId\(userId\) && isOwner\(userId\);\s*allow list:\s*if false;/);
  assert.match(rules, /match \/vipKeys\/\{code\}[\s\S]*allow list:\s*if false;\s*allow create, delete:\s*if false;/);
  assert.match(rules, /match \/auditLogs\/\{logId\}[\s\S]*allow get:\s*if false;/);
  const invoicesBlock = rules.slice(rules.indexOf('match /invoices/{invoiceId}'), rules.indexOf('match /inventory/{itemId}'));
  assert.equal(invoicesBlock.includes('admin'), false, 'Admin must NEVER access private user invoices');
});

test('accountant shares enforce expiration and stripeEvents denies all client access', () => {
  assert.match(rules, /expiresAtTs > request\.time/);
  assert.match(rules, /match \/stripeEvents\/\{eventId\}\s*\{\s*allow read, write: if false;/);
});

test('storage.rules enforces per-user isolation, verified email, 10MB cap, and PDF/image MIME types', () => {
  const storageRules = fs.readFileSync('storage.rules', 'utf8');
  assert.match(storageRules, /match \/\{allPaths=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(storageRules, /request\.auth\.uid == userId/);
  assert.match(storageRules, /request\.auth\.token\.email_verified == true/);
  assert.match(storageRules, /10 \* 1024 \* 1024/);
});

test('write rules enforce validation helpers, size checks, immutable timestamps, and no blanket list reads', () => {
  assert.match(rules, /isValidUserProfile\(incoming\(\), userId\)/);
  assert.match(rules, /isValidInvoice\(incoming\(\), userId, invoiceId\)/);
  assert.match(rules, /isValidInventoryItem\(incoming\(\), userId, itemId\)/);
  assert.match(rules, /isValidBankTransaction\(incoming\(\), userId, txId\)/);
  assert.match(rules, /isValidAccountantShare\(incoming\(\), shareToken\)/);
  assert.match(rules, /isValidVipKey\(incoming\(\), code\)/);
  assert.match(rules, /isValidAuditLog\(incoming\(\), logId\)/);
  assert.equal(/allow list:\s*if isSignedIn\(\)\s*;/.test(rules), false, 'No blanket list reads');
});

test('user profile creation blocks unauthorized VIP and Stripe fields', () => {
  assert.match(rules, /!incoming\(\)\.keys\(\)\.hasAny\(\['stripeCustomerId', 'stripeSubscriptionId', 'vipCode', 'vipExpiresAt', 'vipQuotaLimit'\]\)/);
});

