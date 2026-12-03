# Security Specification — Sistem Manajemen & Mutasi Siswa

## 1. Data Invariants
1. **Strict Owner Isolation (PII Protection)**: Every student record (`students`), incoming mutation (`mutasiMasuk`), outgoing mutation (`mutasiKeluar`), and workspace config (`meta/workspace`) resides under `/users/{userId}/...` and contains student PII (`nama`, `nisn`, `nik`, `alamat`, `tanggalLahir`). Only the authenticated, email-verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may read or write any document inside their path.
2. **Identity Integrity**: Every document MUST store `ownerId` matching `request.auth.uid` on creation, and `ownerId` is immutable on updates.
3. **Referential Consistency (No Orphaned Outgoing Mutations)**: A `mutasiKeluar` document CANNOT be created unless `studentId` exists in either `/users/{userId}/students/{studentId}` (when `sourceType == 'Dapodik'`) or `/users/{userId}/mutasiMasuk/{studentId}` (when `sourceType == 'Mutasi Masuk'`).
4. **Temporal Integrity & Immutability**: `createdAt` must equal `request.time` on creation and never change on update. `updatedAt` must equal `request.time` on both creation and update.
5. **Path & Size Hardening**: All document IDs must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` chars. Every string field enforces strict `.size()` bounds. No shadow/ghost keys are permitted (`keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update).

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Read**: `GET /users/uidA/students/PD-001` with `auth == null`.
2. **Cross-User PII Read**: `GET /users/uidA/students/PD-001` signed in as `uidB` (`email_verified: true`).
3. **Unverified Email Write**: `CREATE /users/uidA/students/PD-001` signed in as `uidA` with `email_verified: false`.
4. **Identity Spoofing on Create**: `CREATE /users/uidA/students/PD-001` signed in as `uidA` with `ownerId: "uidB"`.
5. **Shadow / Ghost Field Injection**: `CREATE /users/uidA/students/PD-001` with all valid fields plus `"isAdmin": true`.
6. **ID Poisoning**: `CREATE /users/uidA/students/../../other/doc` or 200-char ID.
7. **Value / Type Poisoning**: `CREATE /users/uidA/students/PD-001` with `"jk": "X"` (invalid enum) or `"nama": 12345`.
8. **Denial-of-Wallet Oversized String**: `CREATE /users/uidA/students/PD-001` with `"alamat"` length 5000 chars (`> 250`).
9. **Client-Forged Timestamp**: `CREATE /users/uidA/students/PD-001` with `createdAt: Timestamp(2020-01-01)`.
10. **Immutable Field Mutation**: `UPDATE /users/uidA/students/PD-001` changing `ownerId` or `createdAt`.
11. **Orphaned Outgoing Mutation**: `CREATE /users/uidA/mutasiKeluar/MK-1` with `studentId: "NON_EXISTENT"` (`exists()` fails).
12. **Blanket List Query Scraping**: `LIST /users/uidA/students` by `uidB` or without `ownerId == request.auth.uid`.
