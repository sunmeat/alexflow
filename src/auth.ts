import { create } from 'zustand';
import { getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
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
  errorCode?: string;
  busy: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

let syncingUid: string | undefined;

function errorCodeOf(error: unknown) {
  const code = (error as { code?: unknown })?.code;
  return typeof code === 'string' ? code : undefined;
}

function authErrorFor(code?: string): AuthError {
  return typeof navigator !== 'undefined' && navigator.onLine === false || code === 'auth/network-request-failed' ? 'offline' : 'authFailed';
}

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
      set({ error: 'offline', errorCode: undefined, busy: false });
      return;
    }
    set({ busy: true, error: undefined, errorCode: undefined });
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      set({ user: credential.user, status: 'ready', error: undefined, errorCode: undefined, busy: false });
      void syncLibrary(credential.user.uid);
    } catch (error) {
      const code = errorCodeOf(error);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        set({ busy: false });
        return;
      }
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          await signInWithRedirect(auth, googleProvider);
        } catch (redirectError) {
          const redirectCode = errorCodeOf(redirectError);
          console.error('Firebase redirect sign-in failed', redirectCode ?? redirectError);
          set({ busy: false, error: authErrorFor(redirectCode), errorCode: redirectCode ?? 'auth/unknown' });
        }
        return;
      }
      console.error('Firebase Google sign-in failed', code ?? error);
      set({ busy: false, error: authErrorFor(code), errorCode: code ?? 'auth/unknown' });
    }
  },
  async signOutUser() {
    set({ busy: true, error: undefined, errorCode: undefined });
    try {
      await signOut(auth);
      set({ busy: false, syncStatus: 'idle' });
    } catch (error) {
      const code = errorCodeOf(error);
      console.error('Firebase sign-out failed', code ?? error);
      set({ busy: false, error: 'authFailed', errorCode: code ?? 'auth/unknown' });
    }
  },
}));

// Firebase is optional for the core experience. Initialization or network failures degrade to
// a guest profile instead of surfacing an unhandled exception from the login screen.
try {
  onAuthStateChanged(auth, (user) => {
    useAuth.setState({ user, status: 'ready', ...(user ? { error: undefined, errorCode: undefined } : {}) });
    if (user) void syncLibrary(user.uid);
    else {
      syncingUid = undefined;
      useAuth.setState({ syncStatus: 'idle' });
    }
  }, (error) => {
    const code = errorCodeOf(error);
    console.error('Firebase auth state failed', code ?? error);
    useAuth.setState({ user: null, status: 'unavailable', syncStatus: 'idle', error: 'authUnavailable', errorCode: code ?? 'auth/unknown' });
  });
  void getRedirectResult(auth).then((result) => {
    if (!result?.user) return;
    useAuth.setState({ user: result.user, status: 'ready', error: undefined, errorCode: undefined, busy: false });
    void syncLibrary(result.user.uid);
  }).catch((error: unknown) => {
    const code = errorCodeOf(error);
    console.error('Firebase redirect sign-in failed', code ?? error);
    useAuth.setState({ busy: false, error: authErrorFor(code), errorCode: code ?? 'auth/unknown' });
  });
} catch {
  useAuth.setState({ user: null, status: 'unavailable', error: 'authUnavailable' });
}
