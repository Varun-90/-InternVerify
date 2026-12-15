# InternVerify — Where Data Meets Intelligence

> **DEMO — NOT AN OFFICIAL VERIFICATION SERVICE**  
> An educational demonstration of QR-based internship certificate verification, real-time database validation, and authenticated administrator management.

## Features

- **Public Verification Portal (`/`)**: Manual reference number search querying the live database directly (`DEMO-2026-001`), returning Record Not Found for invalid or deleted references.
- **Dedicated Verification Pages (`/verify/:referenceNumber`)**: Unique read-only credential dossier for every candidate showing full name, email, position, reference number, start/completion dates, creation date, expiry date (default `31 December 2032`), computed status (automatic `Expired` enforcement), unique QR verification identity, and high-resolution print layout.
- **Authenticated Admin Dashboard (`/admin`)**: Protected by verified Google sign-in via Firebase Auth with full candidate CRUD, search & status filtering, one-click sample demo seeding, unique QR generation per candidate, high-resolution PNG card export, print-ready A4 PDF export, and immutable verification activity logs.
- **Technical Documentation (`/docs`)**: In-app reference covering the Firestore schema, reference PostgreSQL SQL schema, security boundaries, and deployment steps.

## Database & Security Architecture

- **Data Blueprint**: `firebase-blueprint.json`
- **Hardened Security Rules**: `firestore.rules` (enforces exact-match public `get` on `/certificates/{referenceNumber}`, admin-only `list` and writes, immutable verification logs validated with `exists()`, and verified email admin authentication).
- **Relational SQL Reference**: `docs/database-schema.sql` (PostgreSQL / Supabase equivalent schema with Row Level Security).

## Local Development

```bash
npm install
npm run dev
```

The application serves on `http://localhost:3000`.

## Production Build & Deployment

```bash
npm run build
```

Deploy the `dist/` output to **Vercel** (SPA fallback configured in `vercel.json`), **Firebase Hosting**, or **Cloud Run** so deep links such as `/verify/DEMO-2026-001` resolve directly to the SPA router.

> **Security Reminder**: Before sharing broadly, review and harden `firestore.rules` and configure your authorized administrator accounts in Firebase.
