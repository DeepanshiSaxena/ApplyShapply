/**
 * Idempotent Firestore Seed Script for ApplyShapply Sample Internships
 *
 * Uploads the 12 clearly labelled sample/demo internship records into the
 * Cloud Firestore `internships` collection with:
 *   - Deterministic IDs (`sample-int-001` .. `sample-int-012`) to prevent duplicates
 *   - `isSample: true` and `isPublished: true` so they render immediately while
 *     staying transparently marked as sample/demo data in both DB and UI
 *   - Explicit `firestoreDatabaseId` from `firebase-applet-config.json`
 *
 * Usage:
 *   npm run seed:internships
 *   (or: npx tsx scripts/seedInternships.ts)
 *
 * Idempotency:
 *   Queries existing published internship IDs in a single bounded read first
 *   and skips any ID that already exists. Running this script multiple times
 *   never creates duplicate documents.
 */

import fs from 'fs';
import path from 'path';
import { initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { SEED_SAMPLE_INTERNSHIPS } from '../src/data/seedInternshipsData';
import { Internship } from '../src/types/models';

interface AppletFirebaseConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

function loadFirebaseConfig(): AppletFirebaseConfig {
  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error('firebase-applet-config.json not found in project root.');
  }
  return JSON.parse(fs.readFileSync(configPath, 'utf-8')) as AppletFirebaseConfig;
}

function buildFirestoreDocument(item: Internship) {
  return {
    id: item.id,
    title: item.title,
    company: item.company,
    companyLogo: item.companyLogo || '',
    location: item.location,
    workMode: item.work_mode,
    remote: item.work_mode === 'Remote',
    eligibleYears: item.eligible_years,
    requiredSkills: item.required_skills,
    deadline: item.deadline,
    sourceUrl: item.source_url,
    category: item.category,
    stipend: item.stipend,
    stipendAmount: item.stipend_amount ?? null,
    paid: item.paid,
    beginnerFriendly: item.beginner_friendly,
    featured: Boolean(item.featured),
    description: item.description,
    responsibilities: item.responsibilities,
    eligibility: item.eligibility_notes,
    learningOutcomes: item.learning_outcomes,
    isPublished: true,
    isSample: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

async function seedInternships() {
  const config = loadFirebaseConfig();
  const app = initializeApp(config);
  const db = config.firestoreDatabaseId
    ? getFirestore(app, config.firestoreDatabaseId)
    : getFirestore(app);

  // Single bounded read to discover already-seeded published IDs (prevents duplicates)
  const existingSnap = await getDocs(
    query(
      collection(db, 'internships'),
      where('isPublished', '==', true),
      limit(100)
    )
  );
  const existingIds = new Set(existingSnap.docs.map((d) => d.id));

  let created = 0;
  let skipped = 0;

  for (const item of SEED_SAMPLE_INTERNSHIPS) {
    if (existingIds.has(item.id)) {
      skipped += 1;
      continue;
    }

    const ref = doc(db, 'internships', item.id);
    await setDoc(ref, buildFirestoreDocument(item));
    created += 1;
  }

  console.log(
    `[ApplyShapply Seeder] Project=${config.projectId} Database=${config.firestoreDatabaseId} — created: ${created}, skipped (already existed): ${skipped}, total dataset: ${SEED_SAMPLE_INTERNSHIPS.length}`
  );
  process.exit(0);
}

seedInternships().catch((err) => {
  console.error('[ApplyShapply Seeder] Failed:', err instanceof Error ? err.message : err);
  console.error(
    'Note: Production firestore.rules restrict writes on /internships to verified admins. ' +
      'Sign in as an admin at /admin to trigger the identical in-app seeder.'
  );
  process.exit(1);
});
