import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Pause, Play, RotateCcw } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { safeUrl } from './domain';
import { providerRegistry } from './providers';
import { sourceName } from './components';
import type { Track } from './domain';

export const quizModeIds = ['composer', 'ai', 'era', 'genre', 'blitz', 'instrument', 'chronology'] as const;
export type QuizMode = typeof quizModeIds[number];
const TOTAL = 10;
const PERIODS = ['baroque', 'classical', 'romantic', 'modern'] as const;
type Period = typeof PERIODS[number];
const INSTRUMENTS = ['piano', 'strings', 'orchestra', 'chamber', 'electronic'] as const;
type Instrument = typeof INSTRUMENTS[number];
const GENRES = ['classical', 'jazz', 'electronic', 'rock', 'ambient', 'folk', 'blues', 'hiphop', 'pop'] as const;
type GenreKey = typeof GENRES[number];

interface ClassicalTrack {
  id: string; composer: string; title: string; artist?: string; years?: string; fact?: string;
  start?: number; audio: string; source?: string; sourceUrl: string; license?: string;
  period?: Period; instrument?: Instrument; composed?: number; composerBorn?: number; composerDied?: number;
}
interface AudioTrack {
  id: string; kind: 'human' | 'ai'; title: string; artist?: string; audio: string;
  source: string; sourceUrl: string; license?: string;
}
interface GenreTrack extends AudioTrack { genreKey: GenreKey }
interface QuizData { classical: ClassicalTrack[]; human: AudioTrack[]; ai: AudioTrack[]; genre: GenreTrack[] }
interface QuestionOption { id: string; label: string; sublabel?: string }
interface Question {
  key: string; audio: string; start: number; seconds: number; promptKey: string;
  options: QuestionOption[]; correct: string; answerLabel: string; title: string; artist?: string;
  fact?: string; source?: string; sourceUrl?: string; license?: string; speedBonus?: boolean;
}
interface QuizRecord { bestScore: number; bestAccuracy: number; games: number }

const modeTitle: Record<QuizMode, string> = {
  composer: 'quizComposer', ai: 'quizAi', era: 'quizEra', genre: 'quizGenre',
  blitz: 'quizBlitz', instrument: 'quizInstrument', chronology: 'quizChronology',
};
const modeDescription: Record<QuizMode, string> = {
  composer: 'quizComposerDesc', ai: 'quizAiDesc', era: 'quizEraDesc', genre: 'quizGenreDesc',
  blitz: 'quizBlitzDesc', instrument: 'quizInstrumentDesc', chronology: 'quizChronologyDesc',
};
const EMPTY: QuizData = { classical: [], human: [], ai: [], genre: [] };
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
const shuffle = <T,>(items: T[]) => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
};
const validUrl = (value: unknown): value is string => safeUrl.safeParse(value).success;
const storageKey = (mode: QuizMode) => 'alexflow-quiz:' + mode;

function readRecord(mode: QuizMode): QuizRecord {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(mode)) ?? '{}') as Partial<QuizRecord>;
    return {
      bestScore: Number.isFinite(raw.bestScore) ? Math.max(0, Number(raw.bestScore)) : 0,
      bestAccuracy: Number.isFinite(raw.bestAccuracy) ? Math.max(0, Math.min(100, Number(raw.bestAccuracy))) : 0,
      games: Number.isFinite(raw.games) ? Math.max(0, Number(raw.games)) : 0,
    };
  } catch {
    return { bestScore: 0, bestAccuracy: 0, games: 0 };
  }
}

function writeRecord(mode: QuizMode, record: QuizRecord) {
  try { localStorage.setItem(storageKey(mode), JSON.stringify(record)); } catch { /* Storage can be unavailable in private mode. */ }
}

function normalizeGenre(value?: string): GenreKey | undefined {
  const text = (value ?? '').toLocaleLowerCase();
  if (/classic|baroque|romantic|symphon|orchestr|chamber|opera|sonata|concerto/.test(text)) return 'classical';
  if (/jazz|swing|bebop|ragtime/.test(text)) return 'jazz';
  if (/electronic|electro|techno|house|edm|synth|trance|drum|dubstep/.test(text)) return 'electronic';
  if (/rock|metal|punk|grunge|indie/.test(text)) return 'rock';
  if (/ambient|drone|new age|chill|downtempo/.test(text)) return 'ambient';
  if (/folk|country|acoustic|bluegrass|celtic/.test(text)) return 'folk';
  if (/blues/.test(text)) return 'blues';
  if (/hip.?hop|rap|trap/.test(text)) return 'hiphop';
  if (/pop|r&b|soul|funk/.test(text)) return 'pop';
  return undefined;
}

function periodFor(track: ClassicalTrack): Period {
  if (track.period && PERIODS.includes(track.period)) return track.period;
  const born = track.composerBorn ?? Number(track.years?.match(/\d{4}/)?.[0]);
  if (!Number.isFinite(born)) return 'classical';
  if (born < 1700) return 'baroque';
  if (born <= 1780) return 'classical';
  if (born <= 1880) return 'romantic';
  return 'modern';
}

function instrumentFor(track: ClassicalTrack): Instrument {
  if (track.instrument && INSTRUMENTS.includes(track.instrument)) return track.instrument;
  const text = (track.title + ' ' + (track.artist ?? '')).toLocaleLowerCase();
  if (/synth|electronic|electro|терменвокс|theremin/.test(text)) return 'electronic';
  if (/symphon|orchestr|concerto|симфон|оркестр|концерт для оркестру/.test(text)) return 'orchestra';
  if (/quartet|quintet|trio|sonata for|chamber|квінтет|тріо|квартет|сюїта для дух/.test(text)) return 'chamber';
  if (/violin|cello|viola|string|струнн|скрипк/.test(text)) return 'strings';
  return 'piano';
}

function audioFromTrack(track: Track, kind: 'human' | 'ai'): AudioTrack | undefined {
  const source = track.sources.find((entry) => entry.stream && validUrl(entry.stream));
  if (!source?.stream || !validUrl(source.page)) return undefined;
  return {
    id: track.id, kind, title: track.title, artist: track.artist, audio: source.stream,
    source: sourceName(source), sourceUrl: source.page, license: source.license?.label,
  };
}

async function loadClassical(signal: AbortSignal) {
  const response = await fetch(import.meta.env.BASE_URL + 'quiz-game/classical.json', { signal });
  if (!response.ok) return [];
  const value: unknown = await response.json();
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): ClassicalTrack[] => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Record<string, unknown>;
    if (typeof row.id !== 'string' || typeof row.title !== 'string' || typeof row.composer !== 'string' ||
        !validUrl(row.audio) || !validUrl(row.sourceUrl)) return [];
    return [{
      id: row.id, title: row.title, composer: row.composer, artist: typeof row.artist === 'string' ? row.artist : undefined,
      years: typeof row.years === 'string' ? row.years : undefined, fact: typeof row.fact === 'string' ? row.fact : undefined,
      start: Number.isFinite(Number(row.start)) ? Math.max(0, Number(row.start)) : 0,
      audio: row.audio, sourceUrl: row.sourceUrl, source: typeof row.source === 'string' ? row.source : undefined,
      license: typeof row.license === 'string' ? row.license : undefined,
      period: typeof row.period === 'string' && PERIODS.includes(row.period as Period) ? row.period as Period : undefined,
      instrument: typeof row.instrument === 'string' && INSTRUMENTS.includes(row.instrument as Instrument) ? row.instrument as Instrument : undefined,
      composed: Number.isFinite(Number(row.composed)) && Number(row.composed) > 0 ? Number(row.composed) : undefined,
      composerBorn: Number.isFinite(Number(row.composerBorn)) && Number(row.composerBorn) > 0 ? Number(row.composerBorn) : undefined,
      composerDied: Number.isFinite(Number(row.composerDied)) && Number(row.composerDied) > 0 ? Number(row.composerDied) : undefined,
    }];
  });
}

async function loadStaticHuman(signal: AbortSignal) {
  const response = await fetch(import.meta.env.BASE_URL + 'quiz-game/tracks.json', { signal });
  if (!response.ok) return [];
  const value: unknown = await response.json();
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): AudioTrack[] => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Record<string, unknown>;
    if (row.kind !== 'human' || typeof row.id !== 'string' || typeof row.title !== 'string' ||
        !validUrl(row.audio) || !validUrl(row.sourceUrl)) return [];
    return [{
      id: row.id, kind: 'human', title: row.title, artist: typeof row.artist === 'string' ? row.artist : undefined,
      audio: row.audio, source: typeof row.source === 'string' ? row.source : 'Wikimedia Commons',
      sourceUrl: row.sourceUrl, license: typeof row.license === 'string' ? row.license : undefined,
    }];
  });
}

async function searchTracks(provider: 'audius' | 'incompetech' | 'suno' | 'fma', query: string, signal: AbortSignal) {
  const entry = providerRegistry.get(provider);
  if (!entry?.search) return [];
  try { return (await entry.search({ text: query, page: 1 }, signal)).tracks; }
  catch { return []; }
}

async function loadQuizData(mode: QuizMode, signal: AbortSignal): Promise<QuizData> {
  const data: QuizData = { classical: [], human: [], ai: [], genre: [] };
  const classicalModes: QuizMode[] = ['composer', 'era', 'instrument', 'chronology', 'genre', 'blitz'];
  const classicalPromise = classicalModes.includes(mode) ? loadClassical(signal).catch(() => []) : Promise.resolve([]);
  const audiusPromise = mode === 'ai' || mode === 'genre' || mode === 'blitz' ? searchTracks('audius', 'jazz', signal) : Promise.resolve([]);
  const [classical, audius] = await Promise.all([classicalPromise, audiusPromise]);
  data.classical = classical;
  if (mode === 'ai') {
    const [staticHuman, sunoTracks] = await Promise.all([loadStaticHuman(signal).catch(() => []), searchTracks('suno', 'music', signal)]);
    const humans = [...staticHuman, ...audius.flatMap((track) => { const item = audioFromTrack(track, 'human'); return item ? [item] : []; })];
    data.human = [...new Map(humans.map((track) => [track.id, track])).values()];
    data.ai = sunoTracks.flatMap((track) => { const item = audioFromTrack(track, 'ai'); return item ? [item] : []; });
  }
  if (mode === 'genre' || mode === 'blitz') {
    const searchJobs: Array<{ provider: 'audius' | 'incompetech' | 'fma'; query: string }> = [
      ...['electronic', 'rock', 'ambient'].map((query) => ({ provider: 'audius' as const, query })),
      { provider: 'incompetech', query: 'jazz' },
      { provider: 'fma', query: 'jazz' },
    ];
    const searched = await Promise.all(searchJobs.map(async (job) => ({ ...job, tracks: await searchTracks(job.provider, job.query, signal) })));
    const extras = searched.flatMap((job) => job.tracks.map((track) => ({ track, fallback: job.query })));
    const all = mode === 'blitz' ? [...audius.map((track) => ({ track, fallback: 'jazz' })), ...extras] : extras;
    const genre = all.flatMap(({ track, fallback }): GenreTrack[] => {
      const item = audioFromTrack(track, 'human');
      const genreKey = normalizeGenre(track.genre) ?? normalizeGenre(fallback);
      return item && genreKey ? [{ ...item, genreKey }] : [];
    });
    for (const track of classical) genre.push({
      id: track.id, kind: 'human', title: track.title, artist: track.composer, audio: track.audio,
      source: track.source ?? 'Wikimedia Commons', sourceUrl: track.sourceUrl, license: track.license, genreKey: 'classical',
    });
    data.genre = [...new Map(genre.map((track) => [track.id, track])).values()];
  }
  return data;
}

function hasEnough(mode: QuizMode, data: QuizData) {
  if (mode === 'composer') return new Set(data.classical.map((track) => track.composer)).size >= 3;
  if (mode === 'ai') return data.human.length > 0 && data.ai.length > 0;
  if (mode === 'era' || mode === 'instrument') return data.classical.length > 0;
  if (mode === 'genre') return new Set(data.genre.map((track) => track.genreKey)).size >= 2;
  if (mode === 'blitz') return data.classical.length > 0 && data.genre.length > 0;
  if (mode === 'chronology') {
    const dated = data.classical.filter((track) => track.composed && (track.composerBorn ?? Number(track.years?.match(/\d{4}/)?.[0])));
    return dated.length >= 2 && new Set(dated.map((track) => track.composed)).size >= 2;
  }
  return false;
}

export function QuizGame() {
  const { mode: rawMode } = useParams();
  const mode = quizModeIds.includes(rawMode as QuizMode) ? rawMode as QuizMode : undefined;
  const { t } = useTranslation();
  const [data, setData] = useState<QuizData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'starting' | 'playing' | 'paused' | 'answered' | 'finished'>('idle');
  const [question, setQuestion] = useState<Question>();
  const [questionNumber, setQuestionNumber] = useState(1);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<string>();
  const [lastCorrect, setLastCorrect] = useState(false);
  const [bonus, setBonus] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [record, setRecord] = useState<QuizRecord>({ bestScore: 0, bestAccuracy: 0, games: 0 });
  const [clipStarted, setClipStarted] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const used = useRef(new Set<string>());
  const resolvedKey = useRef<string | undefined>(undefined);
  const deadline = useRef(Infinity);
  const timeLeftRef = useRef(0);
  const phaseRef = useRef(phase);
  const questionRef = useRef(question);
  phaseRef.current = phase;
  questionRef.current = question;
  function pickUnused<T extends { id: string }>(items: T[]): T | undefined {
    let available = items.filter((item) => !used.current.has(item.id));
    if (!available.length) {
      used.current = new Set();
      available = items;
    }
    const selected = pick(available);
    if (selected) used.current.add(selected.id);
    return selected;
  }

  useEffect(() => {
    if (!mode) return;
    setRecord(readRecord(mode));
    setLoading(true);
    setAvailable(false);
    setPhase('idle');
    setQuestion(undefined);
    setAnsweredCount(0);
    setCorrectCount(0);
    setStreak(0);
    setScore(0);
    setSelected(undefined);
    used.current = new Set();
    const controller = new AbortController();
    void loadQuizData(mode, controller.signal).then((loaded) => {
      if (controller.signal.aborted) return;
      setData(loaded);
      setAvailable(hasEnough(mode, loaded));
      setLoading(false);
    }).catch(() => {
      if (!controller.signal.aborted) { setData(EMPTY); setAvailable(false); setLoading(false); }
    });
    return () => controller.abort();
  }, [mode]);

  useEffect(() => () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }, []);

  function periodOptions() {
    return shuffle(PERIODS.map((period) => ({ id: period, label: t('period' + period[0].toUpperCase() + period.slice(1)) })));
  }

  function instrumentOptions() {
    return shuffle(INSTRUMENTS.map((instrument) => ({ id: instrument, label: t('instrument' + instrument[0].toUpperCase() + instrument.slice(1)) })));
  }

  function genreOptions(correct: GenreKey) {
    const other = shuffle(GENRES.filter((genre) => genre !== correct)).slice(0, 3);
    return shuffle([correct, ...other].map((genre) => ({ id: genre, label: t(genre) })));
  }

  function composerOptions(correct: string, pool: ClassicalTrack[]) {
    const composers = [...new Set(pool.map((track) => track.composer))].filter((composer) => composer !== correct);
    return shuffle([{ id: correct, label: correct }, ...shuffle(composers).slice(0, 3).map((composer) => ({ id: composer, label: composer }))]);
  }

  function makeQuestion(): Question | undefined {
    if (!mode) return undefined;
    if (mode === 'composer') {
      const track = pickUnused(data.classical);
      if (!track) return undefined;
      return {
        key: 'composer:' + track.id, audio: track.audio, start: track.start ?? 0, seconds: 30,
        promptKey: 'quizQuestionComposer', options: composerOptions(track.composer, data.classical),
        correct: track.composer, answerLabel: track.composer, title: track.title, artist: track.composer,
        fact: track.fact, source: track.source, sourceUrl: track.sourceUrl, license: track.license,
      };
    }
    if (mode === 'ai') {
      const kind: 'ai' | 'human' = Math.random() < 0.5 ? 'ai' : 'human';
      const track = pickUnused(data[kind]);
      if (!track) return undefined;
      return {
        key: 'ai:' + track.id, audio: track.audio, start: 0, seconds: 30,
        promptKey: 'quizQuestionAi', correct: kind, answerLabel: t(kind === 'ai' ? 'quizOptionAi' : 'quizOptionHuman'),
        options: shuffle([{ id: 'human', label: t('quizOptionHuman') }, { id: 'ai', label: t('quizOptionAi') }]),
        title: track.title, artist: track.artist, source: track.source, sourceUrl: track.sourceUrl, license: track.license,
      };
    }
    if (mode === 'era') {
      const track = pickUnused(data.classical);
      if (!track) return undefined;
      const period = periodFor(track);
      return {
        key: 'era:' + track.id, audio: track.audio, start: track.start ?? 0, seconds: 30,
        promptKey: 'quizQuestionEra', options: periodOptions(), correct: period,
        answerLabel: t('period' + period[0].toUpperCase() + period.slice(1)), title: track.title, artist: track.composer,
        fact: track.fact, source: track.source, sourceUrl: track.sourceUrl, license: track.license,
      };
    }
    if (mode === 'instrument') {
      const track = pickUnused(data.classical);
      if (!track) return undefined;
      const instrument = instrumentFor(track);
      return {
        key: 'instrument:' + track.id, audio: track.audio, start: track.start ?? 0, seconds: 30,
        promptKey: 'quizQuestionInstrument', options: instrumentOptions(), correct: instrument,
        answerLabel: t('instrument' + instrument[0].toUpperCase() + instrument.slice(1)), title: track.title, artist: track.composer,
        fact: track.fact, source: track.source, sourceUrl: track.sourceUrl, license: track.license,
      };
    }
    if (mode === 'genre') {
      const track = pickUnused(data.genre);
      if (!track) return undefined;
      return {
        key: 'genre:' + track.id, audio: track.audio, start: 0, seconds: 25,
        promptKey: 'quizQuestionGenre', options: genreOptions(track.genreKey), correct: track.genreKey,
        answerLabel: t(track.genreKey), title: track.title, artist: track.artist,
        source: track.source, sourceUrl: track.sourceUrl, license: track.license,
      };
    }
    if (mode === 'blitz') {
      const chooseComposer = Math.random() < 0.5;
      if (chooseComposer) {
        const track = pickUnused(data.classical);
        if (!track) return undefined;
        return {
          key: 'blitz-composer:' + track.id, audio: track.audio, start: track.start ?? 0, seconds: 10,
          promptKey: 'quizQuestionBlitzComposer', options: composerOptions(track.composer, data.classical),
          correct: track.composer, answerLabel: track.composer, title: track.title, artist: track.composer,
          fact: track.fact, source: track.source, sourceUrl: track.sourceUrl, license: track.license, speedBonus: true,
        };
      }
      const track = pickUnused(data.genre);
      if (!track) return undefined;
      return {
        key: 'blitz-genre:' + track.id, audio: track.audio, start: 0, seconds: 10,
        promptKey: 'quizQuestionBlitzGenre', options: genreOptions(track.genreKey), correct: track.genreKey,
        answerLabel: t(track.genreKey), title: track.title, artist: track.artist,
        source: track.source, sourceUrl: track.sourceUrl, license: track.license, speedBonus: true,
      };
    }
    if (mode === 'chronology') {
      const dated = data.classical.filter((track) => track.composed && (track.composerBorn ?? Number(track.years?.match(/\d{4}/)?.[0])));
      if (dated.length < 2) return undefined;
      const olderComposer = Math.random() < 0.5;
      for (let attempt = 0; attempt < 30; attempt += 1) {
        const left = pick(dated);
        const right = pick(dated.filter((track) => track.id !== left.id));
        if (!right) continue;
        const leftYear = olderComposer ? Number(left.years?.match(/\d{4}/)?.[0] ?? left.composerBorn) : left.composed!;
        const rightYear = olderComposer ? Number(right.years?.match(/\d{4}/)?.[0] ?? right.composerBorn) : right.composed!;
        if (!Number.isFinite(leftYear) || !Number.isFinite(rightYear) || leftYear === rightYear) continue;
        const earlier = leftYear < rightYear ? left : right;
        const later = earlier === left ? right : left;
        const played = Math.random() < 0.5 ? earlier : later;
        const pairKey = (olderComposer ? 'older:' : 'earlier:') + [left.id, right.id].sort().join('|');
        if (used.current.has(pairKey)) continue;
        used.current.add(pairKey);
        const fact = olderComposer
          ? `${earlier.composer} (${earlier.years ?? earlier.composerBorn}) — ${earlier.fact ?? earlier.title}`
          : `${earlier.title} (${earlier.composed}) — ${earlier.composer}; ${later.title} (${later.composed}) — ${later.composer}. ${earlier.fact ?? ''}`.trim();
        return {
          key: pairKey + ':' + played.id, audio: played.audio, start: played.start ?? 0, seconds: 25,
          promptKey: olderComposer ? 'quizQuestionOlder' : 'quizQuestionChronology',
          options: shuffle([
            { id: left.id, label: left.title, sublabel: left.composer },
            { id: right.id, label: right.title, sublabel: right.composer },
          ]),
          correct: earlier.id, answerLabel: earlier.title + ' · ' + earlier.composer,
          title: played.title, artist: played.composer, fact, source: played.source, sourceUrl: played.sourceUrl, license: played.license,
        };
      }
    }
    return undefined;
  }

  async function playClip() {
    const audio = audioRef.current;
    const currentQuestion = questionRef.current;
    if (!audio || !currentQuestion) return;
    try {
      await audio.play();
      if (questionRef.current?.key !== currentQuestion.key) return;
      if (phaseRef.current === 'answered' || phaseRef.current === 'finished' || phaseRef.current === 'idle') {
        audio.pause();
        return;
      }
      deadline.current = performance.now() + Math.max(0, timeLeftRef.current) * 1000;
      setClipStarted((value) => value + 1);
      setAudioBlocked(false);
      setPhase('playing');
    } catch (error) {
      if ((error as DOMException).name === 'NotAllowedError') {
        setAudioBlocked(true);
        setPhase('paused');
      } else if ((error as DOMException).name !== 'AbortError') {
        setAudioError(true);
      }
    }
  }

  function toggleClip() {
    const audio = audioRef.current;
    const currentQuestion = questionRef.current;
    if (!audio || !currentQuestion || phaseRef.current === 'answered' || phaseRef.current === 'finished' || phaseRef.current === 'idle') return;
    if (phaseRef.current === 'playing') {
      audio.pause();
      const left = Math.max(0, (deadline.current - performance.now()) / 1000);
      timeLeftRef.current = left;
      setTimeLeft(left);
      setPhase('paused');
      return;
    }
    if (timeLeftRef.current <= 0.05) {
      timeLeftRef.current = currentQuestion.seconds;
      setTimeLeft(currentQuestion.seconds);
      try { audio.currentTime = currentQuestion.start; } catch { /* Metadata can still be loading. */ }
    }
    void playClip();
  }

  function answerQuestion(optionId?: string) {
    const currentQuestion = questionRef.current;
    if (!currentQuestion || (phaseRef.current !== 'playing' && phaseRef.current !== 'paused') || resolvedKey.current === currentQuestion.key) return;
    if (phaseRef.current === 'playing' && !Number.isFinite(deadline.current)) return;
    resolvedKey.current = currentQuestion.key;
    audioRef.current?.pause();
    const correct = optionId === currentQuestion.correct;
    let gained = 0;
    let speed = 0;
    if (correct) {
      gained = 100;
      if (currentQuestion.speedBonus) {
        speed = Math.round(50 * Math.max(0, Math.min(1, timeLeftRef.current / currentQuestion.seconds)));
        gained += speed;
      }
    }
    setSelected(optionId);
    setLastCorrect(correct);
    setBonus(correct ? speed : 0);
    setCorrectCount((value) => value + (correct ? 1 : 0));
    setStreak((value) => correct ? value + 1 : 0);
    setScore((value) => value + gained);
    setAnsweredCount((value) => value + 1);
    setPhase('answered');
  }
  const answerRef = useRef(answerQuestion);
  answerRef.current = answerQuestion;

  useEffect(() => {
    if (!question || !audioRef.current) return;
    const audio = audioRef.current;
    setAudioError(false);
    setAudioBlocked(false);
    timeLeftRef.current = question.seconds;
    setTimeLeft(question.seconds);
    deadline.current = Infinity;
    audio.pause();
    audio.src = question.audio;
    audio.load();
    let cancelled = false;
    const beginClip = () => {
      if (cancelled) return;
      try { audio.currentTime = question.start; } catch { /* Some browsers need metadata first. */ }
      if (phaseRef.current === 'playing' || phaseRef.current === 'starting') void playClip();
    };
    audio.addEventListener('loadedmetadata', beginClip, { once: true });
    if (audio.readyState >= 1) beginClip();
    return () => {
      cancelled = true;
      audio.removeEventListener('loadedmetadata', beginClip);
      audio.pause();
    };
  }, [question?.key]);

  useEffect(() => {
    if (phase !== 'playing' || !question || timeLeftRef.current <= 0 || !Number.isFinite(deadline.current)) return;
    const timer = window.setInterval(() => {
      const left = Math.max(0, (deadline.current - performance.now()) / 1000);
      timeLeftRef.current = left;
      setTimeLeft(left);
      if (left > 0) return;
      window.clearInterval(timer);
      audioRef.current?.pause();
      if (questionRef.current?.speedBonus) answerRef.current();
      else setPhase('paused');
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase, question?.key, clipStarted]);

  useEffect(() => {
    if (!question) return;
    const handler = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === ' ') {
        if (target?.closest('button, a, summary')) return;
        if (phaseRef.current === 'playing' || phaseRef.current === 'paused') {
          event.preventDefault();
          toggleClip();
        }
        return;
      }
      if (/^[1-9]$/.test(event.key) && (phaseRef.current === 'playing' || phaseRef.current === 'paused')) {
        const option = questionRef.current?.options[Number(event.key) - 1];
        if (option) {
          event.preventDefault();
          answerRef.current(option.id);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [question?.key]);

  function begin() {
    if (!mode || !available) return;
    used.current = new Set();
    resolvedKey.current = undefined;
    const first = makeQuestion();
    if (!first) return;
    setQuestion(first);
    setQuestionNumber(1);
    setAnsweredCount(0);
    setCorrectCount(0);
    setStreak(0);
    setScore(0);
    setSelected(undefined);
    setLastCorrect(false);
    setBonus(0);
    setTimeLeft(first.seconds);
    timeLeftRef.current = first.seconds;
    setPhase('starting');
  }

  function finish() {
    const accuracy = answeredCount > 0 ? Math.round(correctCount / answeredCount * 100) : 0;
    if (mode) {
      const next = {
        bestScore: Math.max(record.bestScore, score),
        bestAccuracy: Math.max(record.bestAccuracy, accuracy),
        games: record.games + 1,
      };
      writeRecord(mode, next);
      setRecord(next);
    }
    audioRef.current?.pause();
    setPhase('finished');
  }

  function nextQuestion() {
    if (answeredCount >= TOTAL) { finish(); return; }
    const next = makeQuestion();
    if (!next) return;
    setQuestion(next);
    setQuestionNumber((value) => value + 1);
    setSelected(undefined);
    setLastCorrect(false);
    setBonus(0);
    setTimeLeft(next.seconds);
    timeLeftRef.current = next.seconds;
    setPhase('starting');
  }

  if (!mode) return null;
  const accuracy = answeredCount > 0 ? Math.round(correctCount / answeredCount * 100) : 0;
  const title = t(modeTitle[mode]);
  const description = t(modeDescription[mode]);
  return <section className="quiz-game" aria-labelledby="quiz-game-title" data-quiz-mode={mode}>
    <audio ref={audioRef} preload="auto" onEnded={() => {
      timeLeftRef.current = 0;
      setTimeLeft(0);
      if (phaseRef.current !== 'playing') return;
      if (questionRef.current?.speedBonus) answerRef.current();
      else setPhase('paused');
    }} onError={() => {
      if (questionRef.current) { setAudioError(true); setPhase('paused'); }
    }} />
    <div className="quiz-topline">
      <Link className="quiz-back" to="/quizzes"><ChevronLeft size={17} />{t('quizBack')}</Link>
      <span className="quiz-mode-chip">{title}</span>
    </div>
    <header className="quiz-game-header">
      <div><h2 id="quiz-game-title">{title}</h2><p>{description}</p></div>
      <div className="quiz-record"><small>{t('quizBest')}</small><strong>{record.bestScore || '—'}</strong><span>{record.games > 0 ? t('quizGames', { count: record.games }) : t('quizNoRecord')}</span></div>
    </header>
    {loading ? <div className="quiz-state" role="status"><span className="quiz-loader" aria-hidden="true" /><p>{t('quizLoading')}</p></div>
      : !available ? <div className="quiz-state" role="alert"><strong>{t('quizUnavailable')}</strong><p>{t('quizUnavailableHint')}</p></div>
      : phase === 'idle' ? <div className="quiz-start-panel">
        <span className="quiz-badge">{t('quizSeconds', { count: mode === 'blitz' ? 10 : mode === 'genre' || mode === 'chronology' ? 25 : 30 })}</span>
        <h3>{title}</h3><p>{description}</p>
        <button type="button" className="pill primary" onClick={begin}>{t('quizStart')}</button>
        <small>{t('quizHintKeyboard')}</small>
      </div>
      : phase === 'finished' ? <div className="quiz-start-panel quiz-finished">
        <span className="quiz-badge">{t('quizFinishedTitle')}</span>
        <h3>{accuracy >= 70 ? t('quizGreatResult') : t('quizKeepListening')}</h3>
        <p>{t('quizFinishedText', { correct: correctCount, total: answeredCount })}</p>
        <dl className="quiz-final-stats"><div><dt>{t('quizScore')}</dt><dd>{score}</dd></div><div><dt>{t('quizAccuracy')}</dt><dd>{accuracy}%</dd></div><div><dt>{t('quizBest')}</dt><dd>{record.bestScore}</dd></div></dl>
        <button type="button" className="pill primary" onClick={begin}><RotateCcw size={16} />{t('quizRestart')}</button>
      </div>
      : question ? <>
        <div className="quiz-progress-row"><span>{t('quizQuestion', { current: Math.min(TOTAL, answeredCount + (phase === 'answered' ? 0 : 1)), total: TOTAL })}</span>
          <progress aria-label={t('quizRoundProgress')} max={TOTAL} value={answeredCount} /></div>
        <div className="quiz-stats">
          <div><small>{t('quizRound')}</small><strong>{questionNumber}/{TOTAL}</strong></div>
          <div><small>{t('quizScore')}</small><strong>{score}</strong></div>
          <div><small>{t('quizAccuracy')}</small><strong>{answeredCount ? accuracy + '%' : '—'}</strong></div>
          <div><small>{t('quizStreak')}</small><strong>{streak}</strong></div>
        </div>
        <div className={'quiz-stage' + (phase === 'playing' ? ' listening' : '')}>
          <div className="quiz-stage-head"><span className="quiz-live-dot" aria-hidden="true" />{t('quizListening')}<span className="quiz-timer" aria-label={t('quizTimeLeft')}>{t('quizSeconds', { count: Math.max(0, Math.ceil(timeLeft)) })}</span></div>
          <div className="quiz-wave" aria-hidden="true">{Array.from({ length: 32 }, (_, index) => <i key={index} style={{ height: `${18 + ((index * 17) % 62)}%` }} />)}</div>
          <div className="quiz-audio-controls">
            <button type="button" className="icon-button quiz-play" aria-label={t(phase === 'playing' ? 'quizPauseClip' : timeLeft <= 0.05 ? 'quizReplayClip' : 'quizPlayClip')}
              disabled={phase === 'answered' || phase === 'starting'} onClick={toggleClip}>
              {phase === 'playing' ? <Pause fill="currentColor" /> : timeLeft <= 0.05 ? <RotateCcw /> : <Play fill="currentColor" />}
            </button>
            <progress aria-hidden="true" max={question.seconds} value={Math.max(0, question.seconds - timeLeft)} />
            <span>{t('quizSeconds', { count: Math.max(0, Math.ceil(timeLeft)) })} / {t('quizSeconds', { count: question.seconds })}</span>
          </div>
          {audioBlocked && <p className="quiz-audio-hint" role="status">{t('quizAudioBlocked')}</p>}
          {audioError && <p className="quiz-audio-hint" role="status">{t('quizAudioError')}</p>}
        </div>
        <h3 className="quiz-prompt">{t(question.promptKey)}</h3>
        <div className={'quiz-options' + (question.options.length > 4 ? ' five' : '')}>
          {question.options.map((option, index) => {
            const correct = phase === 'answered' && option.id === question.correct;
            const wrong = phase === 'answered' && selected === option.id && option.id !== question.correct;
            return <button type="button" key={option.id} disabled={phase === 'answered' || phase === 'starting'} onClick={() => answerQuestion(option.id)}
              className={'quiz-option' + (correct ? ' correct' : '') + (wrong ? ' wrong' : '')} aria-pressed={selected === option.id}>
              <kbd>{index + 1}</kbd><span><strong>{option.label}</strong>{option.sublabel && <small>{option.sublabel}</small>}</span>
            </button>;
          })}
        </div>
        {phase === 'answered' && <div className={'quiz-feedback ' + (lastCorrect ? 'good' : 'bad')} role="status">
          <div className="quiz-feedback-head"><strong>{t(lastCorrect ? 'quizCorrect' : 'quizWrong')}</strong>
            {lastCorrect && bonus > 0 && <span className="quiz-bonus">{t('quizSpeedBonus', { bonus })}</span>}
            <span className="quiz-earned">{lastCorrect ? '+' + (100 + bonus) : '+0'}</span></div>
          {!lastCorrect && <p>{t('quizCorrectAnswer', { answer: question.answerLabel })}</p>}
          <h4>{question.title}</h4>{question.artist && <p>{question.artist}</p>}
          {question.fact && <div className="quiz-fact"><strong>{t('quizFact')}</strong><p>{question.fact}</p></div>}
          <p className="quiz-source">{t('quizSource')}: {question.source ?? '—'}{question.license ? ' · ' + question.license : ''}
            {question.sourceUrl && <> · <a id="sourceLink" href={question.sourceUrl} target="_blank" rel="noreferrer">{t('quizSourceLink')}</a></>}
          </p>
          <button type="button" className="pill primary" onClick={nextQuestion}>{answeredCount >= TOTAL ? t('quizFinish') : t('quizNext')}</button>
        </div>}
      </> : null}
  </section>;
}
