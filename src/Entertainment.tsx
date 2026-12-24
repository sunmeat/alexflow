import { ArrowUpRight, Gamepad2, Guitar, Hourglass, ListMusic, Piano, Radio as RadioIcon, Sparkles, Timer, Users } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { QuizGame, quizModeIds } from './Quizzes';
import type { QuizMode } from './Quizzes';
import { Radio } from './Radio';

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
        <div className="entertainment-kicker">{kind === 'radio' ? <RadioIcon size={17} /> : <Gamepad2 size={17} />} AlexFlow / {kind === 'radio' ? t('radioKicker') : t('quizzes')}</div>
        <h1>{kind === 'radio' ? t('radioHeading') : t('quizHeading')}</h1>
        <p>{kind === 'radio' ? t('radioText') : t('quizSubtitle')}</p>
      </div>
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
    </> : <Radio />}
  </section>;
}
