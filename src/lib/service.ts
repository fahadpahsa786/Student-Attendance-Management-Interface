import type { DataService } from './types';
import { localService } from './localService';

export const firebaseConfigured = Boolean(
  import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID,
);

let servicePromise: Promise<DataService> | null = null;

export function getService(): Promise<DataService> {
  if (!servicePromise) {
    servicePromise = (async (): Promise<DataService> => {
      if (!firebaseConfigured) return localService;
      try {
        const mod = await import('./firebaseService');
        return mod.createFirebaseService();
      } catch {
        return localService;
      }
    })();
  }
  return servicePromise;
}
