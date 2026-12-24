import { create } from 'zustand';
import { onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { get, ref, set } from 'firebase/database';
import { auth, googleProvider, rtdb } from './firebase';
import { mergeLibrarySnapshot } from './library';

export type AuthError = 'authFailed' | 'offline' | 'authUnavailable';
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'offline';
interface AuthState {
  user: User | null;
  status: 'loading' | 'ready' | 'unavailable';
  syncStatus: SyncStatus;
  error?: AuthError;
  busy: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

let syncingUid: string | undefined;

async function syncLibrary(uid: string) {
  if (syncingUid === uid) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    useAuth.setState({ syncStatus: 'offline' });
    return;
  }
  syncingUid = uid;
  useAuth.setState({ syncStatus: 'syncing' });
  try {
    const libraryRef = ref(rtdb, 'users/' + uid + '/library');
    const snapshot = await get(libraryRef);
    const merged = await mergeLibrarySnapshot(snapshot.exists() ? snapshot.val() : undefined);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('offline');
    await set(libraryRef, merged);
    if (useAuth.getState().user?.uid === uid) useAuth.setState({ syncStatus: 'synced' });
  } catch {
    if (useAuth.getState().user?.uid === uid) useAuth.setState({ syncStatus: typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error' });
  } finally {
    if (syncingUid === uid) syncingUid = undefined;
  }
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  status: 'loading',
  syncStatus: 'idle',
  busy: false,
  async signInWithGoogle() {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      set({ error: 'offline', busy: false });
      return;
    }
    set({ busy: true, error: undefined });
    try {
      await signInWithPopup(auth, googleProvider);
      set({ busy: false });
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          set({ busy: false });
        } catch (redirectError) {
          const redirectCode = (redirectError as { code?: string })?.code;
          set({ busy: false, error: typeof navigator !== 'undefined' && navigator.onLine === false || redirectCode === 'auth/network-request-failed' ? 'offline' : 'authFailed' });
        }
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        set({ busy: false });
      } else {
        set({ busy: false, error: typeof navigator !== 'undefined' && navigator.onLine === false || code === 'auth/network-request-failed' ? 'offline' : 'authFailed' });
      }
    }
  },
  async signOutUser() {
    set({ busy: true, error: undefined });
    try {
      await signOut(auth);
      set({ busy: false, syncStatus: 'idle' });
    } catch {
      set({ busy: false, error: 'authFailed' });
    }
  },
}));

// Firebase is optional for the core experience. Initialization or network failures degrade to
// a guest profile instead of surfacing an unhandled exception from the login screen.
try {
  onAuthStateChanged(auth, (user) => {
    useAuth.setState({ user, status: 'ready', error: undefined });
    if (user) void syncLibrary(user.uid);
    else {
      syncingUid = undefined;
      useAuth.setState({ syncStatus: 'idle' });
    }
  }, () => {
    useAuth.setState({ user: null, status: 'unavailable', syncStatus: 'idle', error: 'authUnavailable' });
  });
} catch {
  useAuth.setState({ user: null, status: 'unavailable', error: 'authUnavailable' });
}
