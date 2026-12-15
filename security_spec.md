# Security Specification — Internship Verification Demo

## 1. Data Invariants

1. **Exact-Match Public Verification Only**: Unauthenticated visitors may perform `get` on `/certificates/{referenceNumber}` only when `{referenceNumber}` matches `^[A-Z0-9][A-Z0-9_-]{2,47}$`. Collection `list` on `/certificates` is strictly restricted to verified administrators (`isAdmin()`), preventing bulk scraping or enumeration of candidate records and emails.
2. **Verified Admin Gate**: Every administrative write (`create`, `update`, `delete`) on `/certificates` and `/admins`, as well as all reads on `/verificationLogs` and `/admins`, requires `request.auth != null && request.auth.token.email_verified == true` and membership in either the bootstrapped admin email or `/admins/{uid}`.
3. **Immutable Identity & Temporal Integrity**: On `/certificates`, `recordId`, `referenceNumber`, `createdBy`, and `createdAt` are immutable after creation. `createdAt` and `updatedAt` must strictly equal `request.time`. On `/certificates` create, `incoming().referenceNumber == referenceNumber` and `incoming().createdBy == request.auth.uid`.
4. **Referential Integrity on Verification Activity**: A document in `/verificationLogs/{logId}` can only be created if its `referenceNumber` exists in `/certificates/{referenceNumber}`, its `verifiedAt` strictly equals `request.time`, and all fields match strict allowlists and size bounds. Updates to `/verificationLogs` are permanently forbidden (`allow update: if false`).
5. **No Self-Assigned Privileges**: Non-admin users cannot create, read, update, or delete any document in `/admins/{adminUid}`.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Collection | Malicious Payload / Operation | Expected Result |
|---|---|---|---|---|
| 1 | Unauthenticated Certificate Create | `/certificates/DEMO-2026-999` | Anonymous `create` with valid certificate fields | `PERMISSION_DENIED` |
| 2 | Unverified Admin Email Spoof | `/certificates/DEMO-2026-999` | Authenticated with admin email but `email_verified: false` | `PERMISSION_DENIED` |
| 3 | Public Collection Enumeration | `/certificates` | Unauthenticated `list` query to scrape all candidates | `PERMISSION_DENIED` |
| 4 | Shadow Field Injection (Create) | `/certificates/DEMO-2026-998` | Admin `create` including extra `"isOfficial": true` ghost key | `PERMISSION_DENIED` |
| 5 | Path/Body Reference Mismatch | `/certificates/DEMO-2026-997` | Admin `create` where `referenceNumber: "DEMO-2026-001"` != doc ID | `PERMISSION_DENIED` |
| 6 | Author UID Spoofing | `/certificates/DEMO-2026-996` | Admin `create` where `createdBy: "someone-else"` != `auth.uid` | `PERMISSION_DENIED` |
| 7 | Client-Forged Timestamp | `/certificates/DEMO-2026-995` | Admin `create` with backdated `createdAt` != `request.time` | `PERMISSION_DENIED` |
| 8 | Immortal Field Mutation | `/certificates/DEMO-2026-001` | Admin `update` attempting to alter `recordId` or `createdAt` | `PERMISSION_DENIED` |
| 9 | Value Poisoning (Oversized String) | `/certificates/DEMO-2026-001` | Admin `update` setting `fullName` to a 5,000-character string | `PERMISSION_DENIED` |
| 10 | Orphaned Verification Log | `/verificationLogs/log-orphan-1` | Public `create` referencing non-existent `DEMO-DOES-NOT-EXIST` | `PERMISSION_DENIED` |
| 11 | Audit Log Tampering | `/verificationLogs/log-1` | Any user (even admin) attempting `update` on existing log | `PERMISSION_DENIED` |
| 12 | Self-Privilege Escalation | `/admins/attacker-uid` | Non-admin user attempting `create` with `{ uid: "attacker-uid", role: "admin" }` | `PERMISSION_DENIED` |
