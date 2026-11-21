# EuroLedger Security Specification & Payload-First TDD

## 1. Data Invariants (RGPD / europe-west1)
1. **Strict Tenant Isolation**: Every invoice (`/users/{userId}/invoices/{invoiceId}`), inventory SKU (`/users/{userId}/inventory/{itemId}`), and bank transaction (`/users/{userId}/bankTransactions/{txId}`) belongs exclusively to `userId`. Neither other users nor the primary Administrator (`micheldasilvaapp@gmail.com`) may read or write private tenant invoice/inventory/bank documents.
2. **Admin Metadata-Only Access**: Only the verified primary administrator (`request.auth.token.email == 'micheldasilvaapp@gmail.com' && request.auth.token.email_verified == true`) may list `/users` metadata, list/manage `/vipKeys`, and list `/auditLogs`.
3. **Immutable Ownership & Temporal Integrity**: `uid`, `userId`, `ownerId`, and `createdAt` (`request.time`) are immutable after creation; `updatedAt` must equal `request.time`.
4. **No Self-Escalation**: Users cannot inject `role`, `isAdmin`, or arbitrary extra shadow fields (`keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`).
5. **VIP Key Integrity**: Redeeming a VIP key requires `exists(/databases/$(database)/documents/vipKeys/$(code))` and `active == true`.
6. **Accountant Read-Only Isolation**: `/accountantShares/{shareToken}` uses an unguessable 16+ char ID, forbids `allow list` to non-owners, allows `get` only when `active == true` (or owner), and forbids any write by non-owners.
7. **Verified Identity**: All Firestore writes and admin operations require `request.auth != null && request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on User Create**: `{ uid, email, ..., isAdmin: true }` -> `PERMISSION_DENIED` (`keys().hasOnly(...)` rejects `isAdmin`).
2. **Self-Assigned Pro Plan on Signup**: `{ uid, email, ..., plan: "gold", stripeStatus: "active" }` -> `PERMISSION_DENIED` (`create` requires `plan == 'free' && stripeStatus == 'none'`).
3. **Unverified Admin Email Spoof**: Auth token `{ email: "micheldasilvaapp@gmail.com", email_verified: false }` listing `/users` or `/auditLogs` -> `PERMISSION_DENIED` (`email_verified == true` check).
4. **Admin Reading Private Customer Invoice**: Admin reads `/users/victimUid/invoices/inv1` -> `PERMISSION_DENIED` (only `isOwner(userId)` can read invoices).
5. **Cross-Tenant Invoice Write**: User A writes `/users/userB/invoices/inv1` with `userId: "userA"` -> `PERMISSION_DENIED` (`userId == userB && request.auth.uid == userB`).
6. **Path ID Poisoning (1.5KB ID)**: Create `/users/userA/invoices/${'a'.repeat(1500)}` -> `PERMISSION_DENIED` (`isValidId` max length 128).
7. **Client Timestamp Forgery**: Create invoice with `createdAt: new Date('2020-01-01')` -> `PERMISSION_DENIED` (`incoming().createdAt == request.time`).
8. **Immutability Violation on Update**: Update invoice changing `userId` or `createdAt` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(...)` & equality check).
9. **Quota Tampering (Jump 0 -> 9999)**: Update `/users/userA` setting `monthlyInvoicesUsed: 0` from `50` in same month -> `PERMISSION_DENIED`.
10. **Fake VIP Key Redemption**: Update `/users/userA` with `vipCode: "FAKE-FREE-GOLD"` not in `/vipKeys` -> `PERMISSION_DENIED` (`exists()` check fails).
11. **Accountant Share Enumeration**: Unauthenticated or third-party `list` query on `/accountantShares` -> `PERMISSION_DENIED` (`allow list: if isVerifiedUser() && resource.data.ownerId == request.auth.uid`).
12. **Blanket User List Scraping**: Standard non-admin user runs `list` on `/users` -> `PERMISSION_DENIED` (only `isAdmin()` can list `/users`).
