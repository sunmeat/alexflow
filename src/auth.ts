import { create } from 'zustand';
import { getRedirectResult, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { get, ref, set } from 'firebase/database';
import { auth, googleProvider, rtdb } from './firebase';
import { mergeLibrarySnapshot } from './library';

export type AuthError = 'authFailed' | 'offline' | 'authUnavailable';
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'offline';
export type AuthStage =
  | 'checking' | 'signedIn' | 'signedOut' | 'startingRedirect' | 'startingPopup'
  | 'waitingPopup' | 'popupClosed' | 'popupTimeout' | 'redirectTimeout'
  | 'error' | 'offline' | 'unavailable';
export type GoogleSignInMode = 'redirect' | 'popup';
interface AuthState {
  user: User | null;
  status: 'loading' | 'ready' | 'unavailable';
  syncStatus: SyncStatus;
  error?: AuthError;
  errorCode?: string;
  errorMessage?: string;
  diagnostic: AuthStage;
  busy: boolean;
  signInWithGoogle: (mode?: GoogleSignInMode) => Promise<void>;
  signOutUser: () => Promise<void>;
}

let syncingUid: string | undefined;
let popupWatchdog: ReturnType<typeof setTimeout> | undefined;
let redirectWatchdog: ReturnType<typeof setTimeout> | undefined;

function errorCodeOf(error: unknown) {
  const code = (error as { code?: unknown })?.code;
  return typeof code === 'string' ? code : undefined;
}

function errorDetails(error: unknown) {
  const value = error as { name?: unknown; message?: unknown };
  return {
    code: errorCodeOf(error),
    name: typeof value?.name === 'string' ? value.name : undefined,
    message: typeof value?.message === 'string' ? value.message : String(error),
  };
}

function authErrorFor(code?: string): AuthError {
  return typeof navigator !== 'undefined' && navigator.onLine === false || code === 'auth/network-request-failed' ? 'offline' : 'authFailed';
}

function logAuth(level: 'info' | 'warn' | 'error', message: string, details?: unknown) {
  const logger = level === 'error' ? console.error : level === 'warn' ? console.warn : console.info;
  if (details === undefined) logger('[AlexFlow Auth] ' + message);
  else logger('[AlexFlow Auth] ' + message, details);
}

function clearWatchdogs() {
  if (popupWatchdog) clearTimeout(popupWatchdog);
  if (redirectWatchdog) clearTimeout(redirectWatchdog);
  popupWatchdog = undefined;
  redirectWatchdog = undefined;
}

function startRedirectWatchdog() {
  if (redirectWatchdog) clearTimeout(redirectWatchdog);
  redirectWatchdog = setTimeout(() => {
    if (!useAuth.getState().busy) return;
    const message = 'signInWithRedirect did not leave the page within 15 seconds';
    logAuth('warn', message);
    useAuth.setState({
      busy: false, diagnostic: 'redirectTimeout', error: 'authFailed',
      errorCode: 'auth/redirect-timeout', errorMessage: message,
    });
  }, 15_000);
}

async function beginRedirect() {
  clearWatchdogs();
  useAuth.setState({
    busy: true, diagnostic: 'startingRedirect', error: undefined, errorCode: undefined, errorMessage: undefined,
  });
  logAuth('info', 'calling signInWithRedirect', {
    origin: typeof window !== 'undefined' ? window.location.origin : undefined,
    authDomain: auth.config.authDomain,
  });
  startRedirectWatchdog();
  try {
    await signInWithRedirect(auth, googleProvider);
  } catch (error) {
    clearWatchdogs();
    const details = errorDetails(error);
    logAuth('error', 'redirect sign-in failed', details);
    useAuth.setState({
      busy: false, diagnostic: 'error', error: authErrorFor(details.code),
      errorCode: details.code ?? 'auth/unknown', errorMessage: details.message,
    });
  }
}

async function syncLibrary(uid: string) {
  if (syncingUid === uid) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    logAuth('warn', 'library sync skipped: offline');
    useAuth.setState({ syncStatus: 'offline' });
    return;
  }
  syncingUid = uid;
  useAuth.setState({ syncStatus: 'syncing' });
  logAuth('info', 'library sync started');
  try {
    const libraryRef = ref(rtdb, 'users/' + uid + '/library');
    const snapshot = await get(libraryRef);
    const merged = await mergeLibrarySnapshot(snapshot.exists() ? snapshot.val() : undefined);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('offline');
    await set(libraryRef, merged);
    if (useAuth.getState().user?.uid === uid) useAuth.setState({ syncStatus: 'synced' });
    logAuth('info', 'library sync completed', { favorites: merged.favorites.length, playlists: merged.playlists.length });
  } catch (error) {
    const details = errorDetails(error);
    logAuth('error', 'library sync failed', details);
    if (useAuth.getState().user?.uid === uid) useAuth.setState({ syncStatus: typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error' });
  } finally {
    if (syncingUid === uid) syncingUid = undefined;
  }
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  status: 'loading',
  syncStatus: 'idle',
  diagnostic: 'checking',
  busy: false,
  async signInWithGoogle(mode = 'redirect') {
    clearWatchdogs();
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      logAuth('warn', 'Google sign-in skipped: offline');
      set({ error: 'offline', errorCode: undefined, errorMessage: undefined, busy: false, diagnostic: 'offline' });
      return;
    }
    if (mode === 'redirect') {
      await beginRedirect();
      return;
    }
    set({
      busy: true, diagnostic: 'startingPopup', error: undefined, errorCode: undefined, errorMessage: undefined,
    });
    logAuth('info', 'starting Google popup sign-in', {
      origin: window.location.origin,
      authDomain: auth.config.authDomain,
    });
    try {
      const popup = signInWithPopup(auth, googleProvider);
      set({ diagnostic: 'waitingPopup' });
      popupWatchdog = setTimeout(() => {
        if (!useAuth.getState().busy) return;
        const message = 'signInWithPopup did not return within 45 seconds';
        logAuth('warn', message);
        useAuth.setState({
          busy: false, diagnostic: 'popupTimeout', error: 'authFailed',
          errorCode: 'auth/popup-timeout', errorMessage: message,
        });
      }, 45_000);
      const credential = await popup;
      clearWatchdogs();
      logAuth('info', 'Google popup sign-in succeeded', { provider: credential.providerId });
      set({
        user: credential.user, status: 'ready', error: undefined, errorCode: undefined,
        errorMessage: undefined, busy: false, diagnostic: 'signedIn',
      });
      void syncLibrary(credential.user.uid);
    } catch (error) {
      clearWatchdogs();
      const details = errorDetails(error);
      const code = details.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        logAuth('info', 'Google popup closed before completing');
        set({ busy: false, diagnostic: 'popupClosed', error: undefined, errorCode: undefined, errorMessage: undefined });
        return;
      }
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        logAuth('warn', 'Google popup unavailable; switching to redirect', details);
        await beginRedirect();
        return;
      }
      logAuth('error', 'Google popup sign-in failed', details);
      set({
        busy: false, diagnostic: 'error', error: authErrorFor(code),
        errorCode: code ?? 'auth/unknown', errorMessage: details.message,
      });
    }
  },
  async signOutUser() {
    clearWatchdogs();
    set({ busy: true, error: undefined, errorCode: undefined, errorMessage: undefined });
    logAuth('info', 'signing out');
    try {
      await signOut(auth);
      logAuth('info', 'signed out');
      set({ busy: false, syncStatus: 'idle', diagnostic: 'signedOut' });
    } catch (error) {
      const details = errorDetails(error);
      logAuth('error', 'Firebase sign-out failed', details);
      set({
        busy: false, error: 'authFailed', errorCode: details.code ?? 'auth/unknown',
        errorMessage: details.message, diagnostic: 'error',
      });
    }
  },
}));

logAuth('info', 'auth module initialized', {
  origin: typeof window !== 'undefined' ? window.location.origin : undefined,
  authDomain: auth.config.authDomain,
});

// Firebase is optional for the core experience. Initialization or network failures degrade to
// a guest profile instead of surfacing an unhandled exception from the login screen.
try {
  onAuthStateChanged(auth, (user) => {
    clearWatchdogs();
    const previous = useAuth.getState();
    const keepDiagnostic = ['popupClosed', 'popupTimeout', 'redirectTimeout', 'error'].includes(previous.diagnostic) || Boolean(previous.errorCode);
    logAuth('info', 'auth state changed', {
      signedIn: Boolean(user),
      provider: user?.providerData[0]?.providerId,
    });
    useAuth.setState({
      user, status: 'ready', busy: false,
      diagnostic: user ? 'signedIn' : keepDiagnostic ? previous.diagnostic : 'signedOut',
      ...(user ? { error: undefined, errorCode: undefined, errorMessage: undefined } : {}),
    });
    if (user) void syncLibrary(user.uid);
    else {
      syncingUid = undefined;
      useAuth.setState({ syncStatus: 'idle' });
    }
  }, (error) => {
    clearWatchdogs();
    const details = errorDetails(error);
    logAuth('error', 'auth state listener failed', details);
    useAuth.setState({
      user: null, status: 'unavailable', syncStatus: 'idle', busy: false,
      error: 'authUnavailable', errorCode: details.code ?? 'auth/unknown',
      errorMessage: details.message, diagnostic: 'unavailable',
    });
  });
  logAuth('info', 'checking redirect result');
  void getRedirectResult(auth).then((result) => {
    const user = result?.user;
    logAuth('info', user ? 'redirect sign-in succeeded' : 'redirect result is empty', user ? { provider: user.providerData[0]?.providerId } : undefined);
    if (!user) return;
    clearWatchdogs();
    useAuth.setState({
      user, status: 'ready', error: undefined, errorCode: undefined,
      errorMessage: undefined, busy: false, diagnostic: 'signedIn',
    });
    void syncLibrary(user.uid);
  }).catch((error: unknown) => {
    clearWatchdogs();
    const details = errorDetails(error);
    logAuth('error', 'redirect sign-in failed', details);
    useAuth.setState({
      busy: false, diagnostic: 'error', error: authErrorFor(details.code),
      errorCode: details.code ?? 'auth/unknown', errorMessage: details.message,
    });
  });
} catch (error) {
  const details = errorDetails(error);
  logAuth('error', 'auth initialization failed', details);
  useAuth.setState({
    user: null, status: 'unavailable', syncStatus: 'idle', busy: false,
    error: 'authUnavailable', errorCode: details.code ?? 'auth/initialization-failed',
    errorMessage: details.message, diagnostic: 'unavailable',
  });
}
