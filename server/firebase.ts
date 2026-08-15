import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore, doc, getDoc, setDoc } from 'firebase/firestore';
import fs from 'fs';
import path from 'path';

let clientDb: Firestore | null = null;
let adminDb: FirebaseFirestore.Firestore | null = null;
let adminInitAttempted = false;

type AdminFirestore = {
  collection: (name: string) => {
    doc: (id: string) => {
      get: () => Promise<{ exists: boolean; data: () => any }>;
      set: (data: any) => Promise<void>;
    };
  };
};

function loadWebConfig(): any | null {
  try {
    const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    }
    if (process.env.FIREBASE_CONFIG) return JSON.parse(process.env.FIREBASE_CONFIG);
    if (process.env.VITE_FIREBASE_CONFIG) return JSON.parse(process.env.VITE_FIREBASE_CONFIG);
  } catch (err) {
    console.warn('[Firebase] Failed to parse web config:', err);
  }
  return null;
}

/** Prefer Admin SDK (bypasses security rules). Falls back to client SDK. */
export function getFirestoreDB(): Firestore | null {
  // Prefer admin for server-side when credentials exist
  void getAdminFirestore();
  if (clientDb) return clientDb;

  try {
    const config = loadWebConfig();
    if (!config || !config.projectId) {
      console.warn('Firebase config not found or incomplete.');
      return null;
    }

    const app: FirebaseApp = getApps().length === 0 ? initializeApp(config) : getApp();

    if (config.firestoreDatabaseId && config.firestoreDatabaseId !== '(default)') {
      clientDb = getFirestore(app, config.firestoreDatabaseId);
    } else {
      clientDb = getFirestore(app);
    }

    console.log(`[Firebase] Client Firestore connected to project: ${config.projectId}`);
    return clientDb;
  } catch (err) {
    console.error('[Firebase] Failed to initialize client Firestore:', err);
    return null;
  }
}

/**
 * Initialize Firebase Admin from:
 * - FIREBASE_SERVICE_ACCOUNT_JSON (full JSON string)
 * - GOOGLE_APPLICATION_CREDENTIALS (file path)
 * Admin SDK ignores client security rules — required once firestore.rules deny public access.
 */
export function getAdminFirestore(): any | null {
  if (adminDb) return adminDb;
  if (adminInitAttempted) return null;
  adminInitAttempted = true;

  try {
    // Dynamic import-style require via createRequire would be ideal; use eval-free approach
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const admin = require('firebase-admin');
    if (admin.apps.length) {
      adminDb = admin.firestore();
      return adminDb;
    }

    let credential: any = null;
    const jsonEnv = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (jsonEnv) {
      const sa = JSON.parse(jsonEnv);
      credential = admin.credential.cert(sa);
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      credential = admin.credential.applicationDefault();
    } else {
      console.warn(
        '[Firebase] Admin SDK not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON for production with locked rules.'
      );
      return null;
    }

    const config = loadWebConfig();
    admin.initializeApp({
      credential,
      projectId: config?.projectId,
    });
    adminDb = admin.firestore();
    console.log('[Firebase] Admin SDK initialized — server can write with locked security rules.');
    return adminDb;
  } catch (err) {
    console.warn('[Firebase] Admin SDK unavailable:', err);
    return null;
  }
}

const STATE_COLLECTION = 'system_data';
const STATE_DOC = 'main_state';

/** Load main library state document (Admin first, then client SDK). */
export async function loadMainStateDoc(): Promise<any | null> {
  const admin = getAdminFirestore();
  if (admin) {
    try {
      const snap = await admin.collection(STATE_COLLECTION).doc(STATE_DOC).get();
      if (snap.exists) return snap.data();
      return null;
    } catch (err) {
      console.warn('[Firebase] Admin get failed:', err);
    }
  }

  const db = getFirestoreDB();
  if (!db) return null;
  try {
    const ref = doc(db, STATE_COLLECTION, STATE_DOC);
    const snap = await getDoc(ref);
    if (snap.exists()) return snap.data();
  } catch (err) {
    console.warn('[Firebase] Client getDoc failed (rules may be locked without Admin):', err);
  }
  return null;
}

/** Save main library state document (Admin first, then client SDK). */
export async function saveMainStateDoc(data: Record<string, any>): Promise<boolean> {
  const admin = getAdminFirestore();
  if (admin) {
    try {
      await admin.collection(STATE_COLLECTION).doc(STATE_DOC).set(data);
      return true;
    } catch (err) {
      console.warn('[Firebase] Admin set failed:', err);
    }
  }

  const db = getFirestoreDB();
  if (!db) return false;
  try {
    const ref = doc(db, STATE_COLLECTION, STATE_DOC);
    await setDoc(ref, data);
    return true;
  } catch (err) {
    console.warn('[Firebase] Client setDoc failed (deploy Admin credentials or temporarily open rules):', err);
    return false;
  }
}
