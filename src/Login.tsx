import { useEffect } from 'react';
import { LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { safeUrl } from './domain';
import { useAuth } from './auth';
import type { AuthStage } from './auth';
import { Brand } from './components';

const stageKeys: Record<AuthStage, string> = {
  checking: 'authStageChecking',
  signedIn: 'authStageSignedIn',
  signedOut: 'authStageSignedOut',
  startingRedirect: 'authStageStartingRedirect',
  startingPopup: 'authStageStartingPopup',
  waitingPopup: 'authStageWaitingPopup',
  popupClosed: 'authStagePopupClosed',
  popupTimeout: 'authStagePopupTimeout',
  redirectTimeout: 'authStageRedirectTimeout',
  error: 'authStageError',
  offline: 'authStageOffline',
  unavailable: 'authStageUnavailable',
};

function GoogleMark() {
  return <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
    <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.33 2.98-7.36Z" />
    <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.06v2.59A10 10 0 0 0 12 22Z" />
    <path fill="#FBBC05" d="M6.41 13.92A6 6 0 0 1 6.1 12c0-.67.11-1.32.31-1.92V7.49H3.06A10 10 0 0 0 2 12c0 1.61.39 3.14 1.06 4.51l3.35-2.59Z" />
    <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.5 3.82 1.5l2.87-2.87A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.94 5.49l3.35 2.59C7.2 7.72 9.4 5.96 12 5.96Z" />
  </svg>;
}

export function Login() {
  const { t } = useTranslation();
  const { user, status, syncStatus, error, errorCode, errorMessage, diagnostic, busy, signInWithGoogle, signOutUser } = useAuth();
  useEffect(() => {
    if (status === 'unavailable') useAuth.setState({ error: 'authUnavailable' });
  }, [status]);
  const parsedPhoto = safeUrl.safeParse(user?.photoURL);
  const photo = parsedPhoto.success ? parsedPhoto.data : undefined;
  const name = user?.displayName || user?.email || t('authGuest');
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const syncKey = error === 'offline' ? 'authOffline' : error === 'authUnavailable' ? 'authUnavailable' : error === 'authFailed' ? 'authFailed'
    : syncStatus === 'syncing' ? 'authSyncing' : syncStatus === 'synced' ? 'authSynced' : syncStatus === 'error' ? 'authSyncError' : syncStatus === 'offline' ? 'authOffline' : 'authSyncIdle';
  return <section className="login-page">
    <div className="login-card">
      <Brand />
      <div className="login-copy">
        <h1>{t('loginTitle')}</h1>
        <p>{t('loginSubtitle')}</p>
      </div>
      {user ? <div className="login-profile">
        <div className="login-avatar">{photo ? <img src={photo} alt="" referrerPolicy="no-referrer" /> : <span>{initials || 'A'}</span>}</div>
        <div className="login-identity"><strong>{name}</strong>{user.email && user.email !== name && <span>{user.email}</span>}<small role="status">{t(syncKey)}</small></div>
        <button type="button" className="pill" onClick={() => void signOutUser()} disabled={busy}><LogOut size={17} />{t('logout')}</button>
      </div> : <div className="login-actions">
        <button type="button" className="pill primary google-button" onClick={() => void signInWithGoogle('redirect')} disabled={busy || status === 'unavailable'}>
          <GoogleMark />{t(busy ? 'signingIn' : 'signInGoogle')}
        </button>
        <button type="button" className="text-button google-popup-button" onClick={() => void signInWithGoogle('popup')} disabled={busy || status === 'unavailable'}>
          <GoogleMark />{t('signInGooglePopup')}
        </button>
        <p className="login-local-note"><ShieldCheck size={16} />{t('authLocalNote')}</p>
      </div>}
      {user && error && <p className="login-message" role="status">{t(syncKey)}{errorCode && <code className="login-error-code">{errorCode}</code>}</p>}
      {!user && error && <p className="login-message" role="status">{t(error === 'offline' ? 'authOffline' : error === 'authUnavailable' ? 'authUnavailable' : 'authFailed')}{errorCode && <code className="login-error-code">{errorCode}</code>}</p>}
      <div className="login-diagnostics" role="status" aria-live="polite">
        <strong>{t('authDiagnostics')}</strong>
        <dl>
          <div><dt>{t('authDiagStage')}</dt><dd>{t(stageKeys[diagnostic])}</dd></div>
          {errorCode && <div><dt>{t('authDiagCode')}</dt><dd><code className="login-error-code">{errorCode}</code></dd></div>}
          {errorMessage && <div><dt>{t('authDiagMessage')}</dt><dd className="login-diag-message">{errorMessage}</dd></div>}
        </dl>
        <p>{t('authDiagHelp')}</p>
      </div>
      <p className="login-hint"><LogIn size={15} />{t('authSyncHint')}</p>
    </div>
  </section>;
}
