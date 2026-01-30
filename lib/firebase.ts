// lib/firebase.ts

import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";

/**
 * Firebase configuration and initialization
 * 
 * Environment variables needed:
 * - NEXT_PUBLIC_FIREBASE_API_KEY
 * - NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
 * - NEXT_PUBLIC_FIREBASE_PROJECT_ID
 * - NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
 * - NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
 * - NEXT_PUBLIC_FIREBASE_APP_ID
 */

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase (singleton pattern)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };

// ============================================================================
// Firestore Collection References
// ============================================================================

/**
 * Collection paths for Firestore
 */
export const COLLECTIONS = {
  USERS: "users",
  FINANCIAL_STATES: "financial_states",
  DOCUMENTS: "documents",
  PLANS: "plans",
  SIMULATIONS: "simulations",
} as const;

/**
 * Helper to get user-specific document path
 */
export function getUserDocPath(userId: string, collection: string, docId: string): string {
  return `${COLLECTIONS.USERS}/${userId}/${collection}/${docId}`;
}

// ============================================================================
// Storage Paths
// ============================================================================

/**
 * Storage paths for uploaded documents
 */
export function getDocumentStoragePath(userId: string, fileName: string): string {
    const timestamp = Date.now();
    const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
    return `users/${userId}/documents/${timestamp}_${sanitizedFileName}`;
  }
  
  /**
   * Storage path for parsed document results
   */
  export function getParsedDocumentPath(userId: string, documentId: string): string {
    return `users/${userId}/parsed/${documentId}.json`;
  }