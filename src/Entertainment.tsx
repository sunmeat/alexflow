import { ArrowUpRight, Gamepad2, Guitar, Hourglass, ListMusic, Piano, Radio, Sparkles, Timer, Users } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { QuizGame, quizModeIds } from './Quizzes';
import type { QuizMode } from './Quizzes';

const modes: Array<{ id: QuizMode; icon: typeof Piano; meta: string; title: string; description: string; tone: string }> = [
  { id: 'composer', icon: Piano, meta: 'quizMetaComposer', title: 'quizComposer', description: 'quizComposerDesc', tone: 'composer-tile' },
  { id: 'ai', icon: Sparkles, meta: 'quizMetaAi', title: 'quizAi', description: 'quizAiDesc', tone: 'ai-tile' },
  { id: 'era', icon: Hourglass, meta: 'quizMetaEra', title: 'quizEra', description: 'quizEraDesc', tone: 'era-tile' },
  { id: 'genre', icon: ListMusic, meta: 'quizMetaGenre', title: 'quizGenre', description: 'quizGenreDesc', tone: 'genre-tile' },
  { id: 'blitz', icon: Timer, meta: 'quizMetaBlitz', title: 'quizBlitz', description: 'quizBlitzDesc', tone: 'blitz-tile' },
  { id: 'instrument', icon: Guitar, meta: 'quizMetaInstrument', title: 'quizInstrument', description: 'quizInstrumentDesc', tone: 'instrument-tile' },
  { id: 'chronology', icon: Users, meta: 'quizMetaChronology', title: 'quizChronology', description: 'quizChronologyDesc', tone: 'chronology-tile' },
];

export function Entertainment({ kind }: { kind: 'quizzes' | 'radio' }) {
  const { t } = useTranslation();
  const { mode: requestedMode } = useParams();
  const mode = kind === 'quizzes' && quizModeIds.includes(requestedMode as QuizMode) ? requestedMode : undefined;
  return <section className="entertainment-page">
    <header className="entertainment-header">
      <div>
        <div className="entertainment-kicker">{kind === 'radio' ? <Radio size={17} /> : <Gamepad2 size={17} />} AlexFlow / {kind === 'radio' ? 'Alex FM' : t('quizzes')}</div>
        <h1>{kind === 'radio' ? 'Alex FM' : t('quizHeading')}</h1>
        <p>{kind === 'radio' ? t('radioText') : t('quizSubtitle')}</p>
      </div>
      {kind === 'radio' && <a className="pill" href="https://alexfm.vercel.app/" target="_blank" rel="noopener noreferrer">{t('openOriginal')} <ArrowUpRight size={15} /></a>}
    </header>
    {kind === 'quizzes' ? <>
      <div className="entertainment-games">
        {modes.map(({ id, icon: Icon, meta, title, description, tone }) => (
          <Link key={id} to={'/quizzes/' + id} className={'entertainment-tile ' + tone + (mode === id ? ' selected' : '')}>
            <Icon size={29} aria-hidden="true" />
            <div><small>{t(meta)}</small><h2>{t(title)}</h2><p>{t(description)}</p></div>
            <ArrowUpRight size={20} aria-hidden="true" />
          </Link>
        ))}
      </div>
      {mode ? <QuizGame /> : <p className="entertainment-note">{t('quizChoose')} · {t('quizKeyboardNote')}</p>}
    </> : <>
      <iframe className="entertainment-frame radio-frame" src="https://alexfm.vercel.app/?autoplay=1" title="Alex FM" allow="autoplay; fullscreen" allowFullScreen />
      <p className="radio-hint" role="note">{t('radioAutoplayHint')}</p>
    </>}
  </section>;
}
