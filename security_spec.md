# ApplyShapply — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Profile Isolation & Identity Integrity**: A document at `/users/{uid}` may only be read or written by the verified authenticated user whose `request.auth.uid == uid` (or an admin for read/support). Incoming `uid` must strictly equal `{uid}` and `request.auth.uid`. Users may never inject role or admin privilege fields.
2. **Saved Role Ownership & Referential Integrity**: A document at `/users/{uid}/savedRoles/{internshipId}` may only be accessed by `{uid}`, must have `internshipId == {internshipId}`, and on `create` the referenced `/internships/{internshipId}` document must exist and be published.
3. **Application Ownership & Schema Safety**: A document at `/users/{uid}/applications/{applicationId}` may only be accessed by `{uid}`, must have `applicationId == {applicationId}`, a valid status from the 8 controlled values, valid URL scheme if non-empty, immutable `createdAt`, and server-enforced `request.time` timestamps.
4. **Published Internship Public Read & Admin-Only Write**: Public/unauthenticated and standard student users may only read `/internships/{internshipId}` where `resource.data.isPublished == true`. Only verified admins may create, update, delete, or read unpublished internships.
5. **Admin Registry Immutability from Clients**: `/admins/{uid}` is never writable from client SDKs (`allow write: if false`). Admin verification requires either an existing `/admins/$(request.auth.uid)` record or the verified bootstrapped admin email (`email_verified == true`).

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Adversarial Payload / Context | Expected |
|---|---|---|---|---|
| 1 | **Cross-User PII Read** | `/users/victimUid` | Signed in as `attackerUid`, `get` victim profile | `PERMISSION_DENIED` |
| 2 | **Shadow Field Injection (Privilege Escalation)** | `/users/attackerUid` | Create/update profile adding `{ isAdmin: true, role: "admin" }` | `PERMISSION_DENIED` |
| 3 | **Email Spoofing (Unverified Admin Email)** | `/internships/fake-1` | Auth token has admin email but `email_verified: false` | `PERMISSION_DENIED` |
| 4 | **Student Mutating Official Internship** | `/internships/int-001` | Signed in as normal verified student, `update` stipend | `PERMISSION_DENIED` |
| 5 | **Reading Unpublished Draft Internship** | `/internships/draft-1` | Anonymous or normal student reads doc with `isPublished: false` | `PERMISSION_DENIED` |
| 6 | **Cross-User Saved Roles Theft** | `/users/victimUid/savedRoles/int-001` | Signed in as `attackerUid`, `list` or `get` | `PERMISSION_DENIED` |
| 7 | **Orphaned Saved Role Reference** | `/users/u1/savedRoles/nonexistent-999` | Create savedRole referencing non-existent internship | `PERMISSION_DENIED` |
| 8 | **Cross-User Application Tampering** | `/users/victimUid/applications/app-1` | Signed in as `attackerUid`, `update` or `delete` | `PERMISSION_DENIED` |
| 9 | **Invalid Application Status Injection** | `/users/u1/applications/app-1` | Update `status: "HackedStatus"` | `PERMISSION_DENIED` |
| 10 | **Immutable Timestamp Forgery** | `/users/u1/applications/app-1` | Update modifying `createdAt` or passing client timestamp != `request.time` | `PERMISSION_DENIED` |
| 11 | **Resource Poisoning / Oversized Array** | `/users/u1` | Update `skills` with 50 items or 5KB string in `course` | `PERMISSION_DENIED` |
| 12 | **Path ID Poisoning / Client Admin Self-Grant** | `/admins/attackerUid` or `/users/u1/applications/bad..id!` | Create admin doc from client or write invalid doc ID | `PERMISSION_DENIED` |
