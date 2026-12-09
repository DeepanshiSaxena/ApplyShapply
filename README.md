# ApplyShapply — Student Internship Discovery & Application Tracker

**Dhundho. Apply karo. Aage badho.**

ApplyShapply is a full-stack student internship discovery, shortlisting, application tracking, and AI preparation platform built with React, Vite, Tailwind CSS, Firebase Authentication, Cloud Firestore, Express / Firebase Cloud Functions v2, and the Google Gemini API.

---

## Architecture Overview

- **Frontend (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 SPA preserving the approved ApplyShapply editorial identity (`Find Internships`, `Internship Details`, `Saved Roles`, `Application Tracker`, `Student Profile`, `Profile Onboarding`, `Google Sign-In`, `ApplyBuddy AI`, and `Admin Portal`).
- **Authentication**: Firebase Authentication with **Google Sign-In only** (`signInWithPopup`). New users are redirected to `/profile/setup`; returning users go directly to `/` (or their intended protected route).
- **Database**: Cloud Firestore (`firebase-applet-config.json`) with collections:
  - `users/{uid}` — Private student profile (owner-only read/write, immutable UID & role-escalation prevention).
  - `users/{uid}/savedRoles/{internshipId}` — Private saved internship shortlist.
  - `users/{uid}/applications/{applicationId}` — Private personal application tracker records.
  - `internships/{internshipId}` — Publicly readable when `isPublished == true`; admin-only create/update/delete.
  - `admins/{uid}` — Server-managed admin allowlist (`allow write: if false`).
- **ApplyBuddy AI (Google Gemini API)**:
  - Runs securely server-side via `/api/apply-buddy/*` in `server.ts` (for local/AI Studio/Cloud Run hosting) and is mirrored as a ready-to-deploy Firebase Cloud Function v2 in `functions/src/index.ts`.
  - Supports 4 real Gemini modes: **Explain Internship**, **Skill Comparison**, **Interview Prep**, and **Interactive AI Chat**.
  - Never exposes `GEMINI_API_KEY` to browser code.

---

## Step-by-Step Firebase & Gemini Setup Guide

### 1. Create or Connect a Firebase Project
In Google AI Studio, Firebase has already been provisioned and configured in `firebase-applet-config.json`. If deploying to your own external Firebase project:
1. Open the [Firebase Console](https://console.firebase.google.com/) and create a project.
2. Register a Web App and copy its config into `firebase-applet-config.json`.

### 2. Enable Google Sign-In in Firebase Authentication
1. Go to **Authentication → Sign-in method**.
2. Enable **Google** and choose a project support email.
3. Under **Authentication → Settings → Authorized domains**, ensure `localhost` and your production domain are listed.

### 3. Enable Cloud Firestore
1. Go to **Firestore Database → Create database** in Production mode.
2. If using a named database (as provisioned here), ensure `firestoreDatabaseId` in `firebase-applet-config.json` matches your database ID.

### 4. Deploy Firestore Security Rules & Composite Indexes
The rules (`firestore.rules`) are already validated with `@firebase/eslint-plugin-security-rules` and deployed to the provisioned AI Studio Firebase database. To deploy to another project via Firebase CLI:
```bash
firebase login
firebase use <YOUR_PROJECT_ID>
firebase deploy --only firestore:rules,firestore:indexes
```

### 5. Configure Admin Access
- By default, `firestore.rules` recognizes verified admin accounts via `/admins/{uid}` documents (plus the project owner bootstrap email).
- To grant admin access to an additional user, add a document `admins/<USER_UID>` in the Firebase Console Firestore UI (clients cannot write to `/admins`).
- Verified admins automatically see the **Admin** link in the navbar (`/admin`) to create, edit, publish/unpublish, delete, or seed internships.

### 6. Seed the 12 Sample Internships (Idempotent)
You have two duplicate-proof options:
- **In-App (Recommended)**: Sign in as a verified admin, open `/admin`, and click **Seed 12 Sample Internships**.
- **CLI Script**: Set `GOOGLE_APPLICATION_CREDENTIALS` (or run `gcloud auth application-default login`) and execute:
  ```bash
  npx tsx scripts/seedInternships.ts
  ```
All 12 seeded records use deterministic IDs (`sample-int-001` through `sample-int-012`) and are clearly flagged with `isSample: true`.

### 7. Obtain & Configure Your Gemini API Key
1. Generate a key in [Google AI Studio](https://aistudio.google.com/apikey).
2. For local development, copy `.env.example` to `.env` and set `GEMINI_API_KEY`.
3. Never place `GEMINI_API_KEY` in any `VITE_*` variable.

### 8. Run Locally
```bash
npm install
npm run dev
```
The Express + Vite full-stack server runs on `http://localhost:3000` (serving both the React frontend and `/api/apply-buddy/*`).

### 9. Build & Verify
```bash
npm run build
npm run lint
npm run lint:rules
```

### 10. Deploy Firebase Cloud Functions v2 & Hosting (Optional External Hosting)
If hosting statically on Firebase Hosting + Cloud Functions v2:
```bash
cd functions && npm install && npm run build && cd ..
firebase functions:secrets:set GEMINI_API_KEY
firebase deploy --only functions,firestore:rules,firestore:indexes
```
Then set `VITE_FUNCTIONS_BASE_URL` to your deployed `applyBuddy` Cloud Function URL, rebuild with `npm run build`, and run:
```bash
firebase deploy --only hosting
```

---

## Security & Privacy Highlights

- **Zero-Trust Firestore Rules**: Every user document, saved role, and application tracker entry is strictly scoped to `request.auth.uid == userId` with field allowlists, data type checks, string length bounds, and immutable ownership fields.
- **No Privilege Escalation**: The `/admins/{uid}` collection blocks all client writes (`allow write: if false`), and `/users/{uid}` rejects unknown fields so students cannot self-assign admin privileges.
- **Server-Side AI Secrets**: `GEMINI_API_KEY` is read exclusively in server-side Express routes (`server.ts`) or Firebase Secret Manager (`functions/src/index.ts`), never shipped in client bundles.
