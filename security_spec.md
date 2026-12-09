# Security Specification & Payload-First TDD

## 1. Data Invariants

1. **Atomic Username Ownership**: A `/usernames/{username}` reservation and its corresponding `/public_profiles/{username}` card MUST be created together in a single batch (`existsAfter` + `getAfter`), and `username` in both documents must match the document ID and pattern `^[a-z0-9][a-z0-9_-]{2,29}$`.
2. **Verified Write Identity**: Every `create`, `update`, and `delete` operation across all collections requires `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: `/users/{userId}` and `/users/{userId}/contacts/{contactId}` are strictly restricted to `request.auth.uid == userId`. No blanket `allow read` or `allow list` exists for user accounts or private contacts.
4. **Master Gate on Subcollections**: Every read/write on `/users/{userId}/contacts/{contactId}` verifies parent `/users/{userId}` exists and has `ownerId == request.auth.uid`.
5. **Opt-In Public Discovery**: `/public_profiles/{username}` allows `get` by valid username handle for permanent discovery, and `list` strictly requires `resource.data.isDiscoverable == true` so non-discoverable profiles cannot be scraped via collection queries.
6. **Immutability & Temporal Integrity**: `ownerId`, `username`, and `createdAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
7. **Strict Keys & Volumetric Bounds**: All writes validate exact key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly()` on update) and enforce `.size()` limits on every string field.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Target Path | Operation | Malicious Payload / Scenario | Expected Result |
|---|-------------|-----------|------------------------------|-----------------|
| 1 | `/usernames/alexdev` | `create` | Unverified email token (`email_verified: false`) | `PERMISSION_DENIED` |
| 2 | `/usernames/alexdev` | `create` | Orphan username claim without atomic `/public_profiles/alexdev` | `PERMISSION_DENIED` |
| 3 | `/usernames/alexdev` | `create` | Identity spoofing (`ownerId: "victim_uid"`) | `PERMISSION_DENIED` |
| 4 | `/public_profiles/alexdev` | `create` | Shadow field injection (`isVerified: true`) | `PERMISSION_DENIED` |
| 5 | `/public_profiles/alexdev` | `update` | Value poisoning (`displayName: "x".repeat(500)`) | `PERMISSION_DENIED` |
| 6 | `/public_profiles/alexdev` | `update` | Immutable field tampering (`ownerId` or `createdAt` changed) | `PERMISSION_DENIED` |
| 7 | `/public_profiles/A!bad` | `create` | Path variable poisoning (invalid characters / uppercase in ID) | `PERMISSION_DENIED` |
| 8 | `/public_profiles` | `list` | Scraping non-discoverable profiles (`where('isDiscoverable', '==', false)`) | `PERMISSION_DENIED` |
| 9 | `/users/victim_uid` | `get` | Cross-user PII read by authenticated non-owner | `PERMISSION_DENIED` |
| 10 | `/users/attacker_uid` | `create` | Privilege escalation / shadow role field (`role: "admin"`) | `PERMISSION_DENIED` |
| 11 | `/users/attacker_uid/contacts/c1` | `create` | Orphaned contact creation when parent `/users/attacker_uid` does not exist | `PERMISSION_DENIED` |
| 12 | `/users/attacker_uid/contacts/c1` | `create` | Forged client timestamp (`createdAt: Timestamp.fromMillis(0)`) | `PERMISSION_DENIED` |
