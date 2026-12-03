import { useRegisterSW } from 'virtual:pwa-register/react';
import { useTranslation } from 'react-i18next';

export default function UpdateNotice() {
  const { t } = useTranslation();
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW();
  if (!needRefresh) return null;
  return <div className="toast update-notice" role="status">
    <strong>{t('updateReady')}</strong>
    <button type="button" className="pill primary" onClick={() => void updateServiceWorker(true)}>{t('update')}</button>
    <button type="button" className="pill" onClick={() => setNeedRefresh(false)}>{t('close')}</button>
  </div>;
}
