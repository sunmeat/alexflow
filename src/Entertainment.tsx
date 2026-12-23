import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Gamepad2, Piano, Radio, Sparkles } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const labels = {
  uk: { quizzes: 'Вікторини', alexfm: 'Alex FM', heading: 'Музичні вікторини', subtitle: 'Перевір свій музичний слух.', composer: 'Композитор за 30 секунд', ai: 'ШІ чи людина?', live: 'Авторське онлайн-радіо', radioText: 'Спільний ефір, живі візуалізації та тексти пісень.', open: 'Відкрити оригінал', start: 'Відкрити ефір', choose: 'Обрати гру', note: 'Ігри та радіо російською мовою.' },
  ru: { quizzes: 'Викторины', alexfm: 'Alex FM', heading: 'Музыкальные викторины', subtitle: 'Проверь свой музыкальный слух.', composer: 'Композитор за 30 секунд', ai: 'ИИ или человек?', live: 'Авторское онлайн-радио', radioText: 'Общий эфир, живые визуализации и тексты песен.', open: 'Открыть оригинал', start: 'Открыть эфир', choose: 'Выбрать игру', note: 'Два музыкальных испытания.' },
  en: { quizzes: 'Quizzes', alexfm: 'Alex FM', heading: 'Music quizzes', subtitle: 'Put your musical ear to the test.', composer: 'Composer in 30 seconds', ai: 'AI or human?', live: 'Independent online radio', radioText: 'Shared live broadcast, visuals and lyrics.', open: 'Open original', start: 'Open live radio', choose: 'Choose a game', note: 'Games and radio are in Russian.' },
  fr: { quizzes: 'Quiz', alexfm: 'Alex FM', heading: 'Quiz musicaux', subtitle: 'Testez votre oreille musicale.', composer: 'Compositeur en 30 secondes', ai: 'IA ou humain ?', live: 'Radio en ligne indépendante', radioText: 'Diffusion en direct, effets visuels et paroles.', open: 'Ouvrir l’original', start: 'Ouvrir la radio', choose: 'Choisir un jeu', note: 'Jeux et radio en russe.' },
  de: { quizzes: 'Quiz', alexfm: 'Alex FM', heading: 'Musikquiz', subtitle: 'Teste dein musikalisches Gehör.', composer: 'Komponist in 30 Sekunden', ai: 'KI oder Mensch?', live: 'Unabhängiges Onlineradio', radioText: 'Live-Sendung, Visualisierungen und Liedtexte.', open: 'Original öffnen', start: 'Radio öffnen', choose: 'Spiel auswählen', note: 'Spiele und Radio auf Russisch.' },
  es: { quizzes: 'Concursos', alexfm: 'Alex FM', heading: 'Concursos musicales', subtitle: 'Pon a prueba tu oído musical.', composer: 'Compositor en 30 segundos', ai: '¿IA o humano?', live: 'Radio independiente en línea', radioText: 'Emisión en directo, visualizaciones y letras.', open: 'Abrir original', start: 'Abrir radio', choose: 'Elegir juego', note: 'Juegos y radio en ruso.' },
};
export function entertainmentText(language: string) {
  const key = language.split('-')[0] as keyof typeof labels;
  return labels[key] ?? labels.en;
}
export function Entertainment({ kind }: { kind: 'quizzes' | 'radio' }) {
  const { i18n } = useTranslation();
  const l = entertainmentText(i18n.language);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const gameFrame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== gameFrame.current?.contentWindow) return;
      if (event.data?.type === 'alexflow-quiz-mode' && ['ai', 'composer'].includes(event.data.mode)) navigate('/quizzes/' + event.data.mode);
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [navigate]);
  const [radioOpen, setRadioOpen] = useState(false);
  const mode = pathname === '/quizzes/ai' ? 'ai' : pathname === '/quizzes/composer' ? 'composer' : null;
  const gameUrl = import.meta.env.BASE_URL + 'quiz-game/index.html' + (mode === 'ai' ? '?mode=ai' : '');
  const original = kind === 'radio' ? 'https://alexfm.vercel.app/' : 'https://suno-nesuno.vercel.app/' + (mode === 'ai' ? '?mode=ai' : '');
  return <section className="entertainment-page">
    <header className="entertainment-header">
      <div><div className="entertainment-kicker">{kind === 'radio' ? <Radio size={17} /> : <Gamepad2 size={17} />} AlexFlow / {kind === 'radio' ? l.alexfm : l.quizzes}</div>
      <h1>{kind === 'radio' ? 'Alex FM' : l.heading}</h1><p>{kind === 'radio' ? l.radioText : l.subtitle}</p></div>
      <a className="pill" href={original} target="_blank" rel="noopener noreferrer">{l.open} <ArrowUpRight size={15} /></a>
    </header>
    {kind === 'quizzes' ? <>
      <div className="entertainment-games">
        <Link to="/quizzes/composer" className={'entertainment-tile composer-tile' + (mode === 'composer' ? ' selected' : '')}><Piano size={30} /><div><small>CLASSICAL · 30 SEC</small><h2>{l.composer}</h2></div><ArrowUpRight size={20} /></Link>
        <Link to="/quizzes/ai" className={'entertainment-tile ai-tile' + (mode === 'ai' ? ' selected' : '')}><Sparkles size={30} /><div><small>AI / HUMAN · 30 SEC</small><h2>{l.ai}</h2></div><ArrowUpRight size={20} /></Link>
      </div>
      {mode ? <iframe ref={gameFrame} key={mode} className="entertainment-frame" title={mode === 'ai' ? l.ai : l.composer} src={gameUrl} allow="autoplay; fullscreen" allowFullScreen /> : <p className="entertainment-note">{l.choose} · {l.note}</p>}
    </> : <>
      {!radioOpen && <div className="entertainment-radio"><Radio size={54} /><div><small>● LIVE · ALEX FM</small><h2>{l.live}</h2><p>{l.radioText}</p></div><button type="button" className="pill primary" onClick={() => setRadioOpen(true)}>{l.start}</button></div>}
      {radioOpen && <iframe className="entertainment-frame radio-frame" src="https://alexfm.vercel.app/" title="Alex FM" allow="autoplay; fullscreen" allowFullScreen />}
      <p className="entertainment-note">{l.note}</p>
    </>}
  </section>;
}
