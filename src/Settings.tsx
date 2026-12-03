import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IconButton } from './components';
import { providers } from './providers';
import { defaults, moveItem, usePreferences } from './preferences';
import { clearLibrary, exportLibrary, importLibrary, library } from './library';
import { Equalizer } from './PlayerUI';
import { player } from './player';

import { menuLanguages } from './locales';
export const shortcuts = [['Space', 'play'], ['←', 'seekBack'], ['→', 'seekForward'], ['↑', 'louder'], ['↓', 'quieter'], ['M', 'mute'],
  ['S', 'shuffle'], ['R', 'repeat'], ['F', 'nowPlaying'], ['Q', 'queue'], ['Ctrl / ⌘ + K', 'search'], ['Esc', 'close']] as const;

export function Settings({ act }: { act: (operation: Promise<unknown>) => void }) {
  const { t } = useTranslation();
  const prefs = usePreferences();
  const client = useQueryClient();
  const [message, setMessage] = useState('');
  const sorted = [...providers].sort((a, b) => (prefs.priority.includes(a.id) ? prefs.priority.indexOf(a.id) : 99) - (prefs.priority.includes(b.id) ? prefs.priority.indexOf(b.id) : 99));
  return <><div className="page-heading"><h1>{t('settings')}</h1></div><div className="settings-grid">
    <section className="settings-card"><h2>{t('appearance')}</h2>
      <label className="field">{t('theme')}<select aria-label={t('theme')} value={prefs.theme} onChange={(event) => usePreferences.setState({ theme: event.target.value as typeof prefs.theme })}>
        {(['dark', 'light', 'system'] as const).map((theme) => <option key={theme} value={theme}>{t(theme)}</option>)}</select></label>
      <label className="field">{t('language')}<select aria-label={t('language')} value={prefs.language} onChange={(event) => usePreferences.setState({ language: event.target.value as typeof prefs.language })}>
        {menuLanguages.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
    </section>
    <section className="settings-card"><h2>{t('playback')}</h2>
      <label className="toggle-row"><input type="checkbox" checked={prefs.autoplay} onChange={(event) => usePreferences.setState({ autoplay: event.target.checked })} />{t('autoplay')}</label>
      <details><summary>{t('eq')}</summary><Equalizer /></details>
    </section>
    <section className="settings-card wide"><h2>{t('sources')}</h2>
      <ul className="settings-providers">{sorted.map((item) => {
        const disabled = prefs.disabled.includes(item.id);
        const index = prefs.priority.indexOf(item.id);
        const status = disabled ? 'disabled' : item.capabilities.external ? 'externalOnly' : !item.capabilities.search ? 'unavailable' :
          item.capabilities.audio === 'full' ? 'full' : item.capabilities.audio === 'conditional' ? 'conditional' : 'metadata';
        return <li key={item.id}>
          <div><strong>{item.name}</strong><small>{t(item.note)}</small></div>
          <span className="provider-capability">{t(status)}</span>
          <div className="actions">
            {index >= 0 && <><IconButton className="small-icon" label={t('up') + ' · ' + item.name} disabled={index === 0} onClick={() => usePreferences.setState({ priority: moveItem(prefs.priority, index, -1) })}>↑</IconButton>
            <IconButton className="small-icon" label={t('down') + ' · ' + item.name} disabled={index === prefs.priority.length - 1} onClick={() => usePreferences.setState({ priority: moveItem(prefs.priority, index, 1) })}>↓</IconButton></>}
            <input type="checkbox" aria-label={item.name + ' · ' + t('enabled')} checked={!disabled} onChange={(event) => usePreferences.setState({ disabled: event.target.checked ? prefs.disabled.filter((id) => id !== item.id) : [...prefs.disabled, item.id] })} />
          </div>
        </li>;
      })}</ul>
    </section>
    <section className="settings-card"><h2>{t('privacy')}</h2><p>{t('privacyHint')}</p>
      <div className="actions">
        <button className="pill" onClick={() => act(exportLibrary())}><Download size={16} />{t('export')}</button>
        <label className="pill file-picker"><Upload size={16} />{t('import')}<input type="file" accept="application/json,.json" onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) void importLibrary(file).then(() => setMessage(t('done')), () => setMessage(t('badBackup')));
          event.currentTarget.value = '';
        }} /></label>
        <button className="pill" onClick={() => { client.removeQueries({ queryKey: ['search'] }); setMessage(t('done')); }}>{t('clearCache')}</button>
        <button className="pill" onClick={() => { if (window.confirm(t('confirmClear'))) act(library.history.clear()); }}>{t('clearHistory')}</button>
        <button className="pill danger" onClick={() => {
          if (!window.confirm(t('confirmClear'))) return;
          act(clearLibrary().then(() => {
            player.reset();
            usePreferences.setState(defaults);
            client.clear();
            setMessage(t('done'));
          }));
        }}>{t('clearData')}</button>
      </div>{message && <p role="status">{message}</p>}
    </section>
    <section className="settings-card"><h2>{t('shortcuts')}</h2><dl className="shortcuts">{shortcuts.map(([key, label]) =>
      <div key={key}><dt><kbd>{key}</kbd></dt><dd>{t(label)}</dd></div>)}</dl></section>
  </div></>;
}
