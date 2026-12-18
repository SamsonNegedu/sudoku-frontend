import { useEffect, useState } from 'react';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link, useParams, useSearch } from '@tanstack/react-router';
import { ArrowLeft, Check, Lightbulb, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LevelBox } from '../components/play/LevelBox';
import { PageFrame } from '../components/play/PageFrame';
import { Square } from '../components/play/Square';
import { StepText } from '../components/play/StepText';
import { LEVELS } from '../config/difficulty';
import boards from '../data/lessons.json';
import { CELLS, DIGITS } from '../game/board';
import type { Lesson } from '../game/lessons';
import { LESSONS } from '../game/lessons';
import { disguise, optionsOf, readPuzzle } from '../game/puzzle';
import type { Skill, Step } from '../game/solver';
import { nextStep } from '../game/solver';
import { usePlaySettings } from '../stores/playSettingsStore';

const MOVES: Record<string, number> = {
  ArrowUp: -9,
  ArrowDown: 9,
  ArrowLeft: -1,
  ArrowRight: 1,
};

export function LearnPage() {
  const { t } = useTranslation();
  return (
    <PageFrame title={t('learn.title')}>
      <nav className="dk-lessons">
        {LESSONS.map(lesson => (
          <Link
            key={lesson.id}
            to="/learn/$skill"
            params={{ skill: lesson.id }}
            data-level={lesson.level}
          >
            <LevelBox digits={lesson.mark} />
            <b>{lesson.skills.map(s => t(`play.skill.${s}`)).join(' / ')}</b>
            <span>{t(`learn.about.${lesson.id}`)}</span>
            <small>{t(`difficulty.${LEVELS[lesson.level - 1]}`)}</small>
          </Link>
        ))}
      </nav>
    </PageFrame>
  );
}

export function LessonPage() {
  const { skill } = useParams({ strict: false });
  const lesson = LESSONS.find(l => l.id === skill);
  return lesson ? (
    <LessonView key={lesson.id} lesson={lesson} />
  ) : (
    <LearnPage />
  );
}

interface Shown {
  values: number[];
  options: number[][];
  step: Step;
}
function open(stored: string, mixed: boolean): Shown {
  const read = readPuzzle(stored);
  const made = mixed ? disguise(read) : read;
  const values = made.puzzle;
  const options = optionsOf(made);
  return { values, options, step: nextStep(options)! };
}

const isHidden = (skill: Skill) =>
  skill === 'hiddenPair' || skill === 'hiddenTriple';
const isGroup = (skill: Skill) =>
  isHidden(skill) || skill === 'nakedPair' || skill === 'nakedTriple';
const isWing = (skill: Skill) => skill === 'xyWing' || skill === 'xyzWing';
/** Skills whose move lands inside the marked squares. */
const staysInside = (skill: Skill) =>
  skill === 'hiddenSingle' || isGroup(skill);

/** The possible digits that matter for the step, so the board stays calm. */
function notesOf({ step, options }: Shown, i: number) {
  const { skill, area, cells, digits } = step;
  if (step.place) return [];
  if (isGroup(skill)) return area.includes(i) ? options[i] : [];
  if (isWing(skill) && cells.includes(i)) return options[i];
  return options[i].filter(d => digits.includes(d));
}

/** Why a tapped square is not the move, as the key of its text. Null if it is. */
function mistake({ step, options, values }: Shown, i: number) {
  const { skill, area, cells, digits, place, removes } = step;
  if (place ? place.cell === i : removes.some(r => r.cell === i)) return null;
  // One of its squares may have nothing to lose, but finding it is the move
  if (isHidden(skill) && cells.includes(i)) return null;
  if (staysInside(skill) && !area.includes(i)) return 'outside';
  if (values[i]) return 'filled';
  if (place) return 'blocked';
  if (isHidden(skill)) return 'neither';
  if (cells.includes(i)) return 'pattern';
  return digits.some(d => options[i].includes(d)) ? 'far' : 'nothing';
}

function LessonView({ lesson }: { lesson: Lesson }) {
  const { t } = useTranslation();
  const showPanel = usePlaySettings(s => s.showPanel);
  const panelOpen = usePlaySettings(s => s.panelOpen);
  const { back } = useSearch({ strict: false });
  const stored = boards[lesson.id as keyof typeof boards];
  /** 0 is the example, then one board after the other to try. */
  const [n, setN] = useState(0);
  const [shown, setShown] = useState(() => open(stored[0], false));
  const [answer, setAnswer] = useState<'right' | 'told' | null>(null);
  const [wrong, setWrong] = useState('');
  const [focused, setFocused] = useState(0);

  const { step, values } = shown;
  const { skill, unit, digits, area, cells, place, removes } = step;
  const asking = n > 0 && !answer;
  const title = lesson.skills.map(s => t(`play.skill.${s}`)).join(' / ');

  const next = () => {
    const tries = stored.slice(1);
    setShown(open(tries[n % tries.length], true));
    setN(n + 1);
    setAnswer(null);
    setWrong('');
  };
  const judge = (why: string | null, digit = digits[0]) => {
    if (why) setWrong(t(`learn.wrong.${why}`, { digit }));
    else {
      setWrong('');
      setAnswer('right');
    }
  };
  const tell = () => {
    setWrong('');
    setAnswer('told');
  };
  const tap = (i: number) => {
    if (asking && skill !== 'nakedSingle') judge(mistake(shown, i));
  };
  const pick = (d: number) => judge(d === place?.digit ? null : 'blocked', d);

  // A number key answers, as it does in the game
  useEffect(() => {
    if (!asking || skill !== 'nakedSingle' || panelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
      if (d && !e.metaKey && !e.ctrlKey && !e.altKey) pick(Number(d));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const move = MOVES[e.key];
    if (e.key === 'Enter' || e.key === ' ') tap(focused);
    else if (move) {
      const to = focused + move;
      const leavesRow =
        Math.abs(move) === 1 && Math.floor(to / 9) !== Math.floor(focused / 9);
      if (to < 0 || to > 80 || leavesRow) return;
      setFocused(to);
      e.currentTarget
        .querySelector<HTMLElement>(`[data-cell="${to}"]`)
        ?.focus();
    } else return;
    e.preventDefault();
  };

  const mark = (i: number) => {
    const isCell = cells.includes(i);
    const isArea = area.includes(i);
    if (asking) {
      if (skill === 'nakedSingle' || isWing(skill))
        return isCell ? 'cell' : isWing(skill) || isArea ? 'area' : 'dim';
      return staysInside(skill) && !isArea ? 'dim' : 'area';
    }
    if (isCell) return 'cell';
    if (removes.some(r => r.cell === i)) return 'out';
    return isArea ? 'area' : 'dim';
  };

  const ask = () => {
    const values = { digit: digits[0], skill: t(`play.skill.${skill}`) };
    if (skill === 'hiddenSingle') return t(`learn.ask.place_${unit}`, values);
    if (isWing(skill)) return t('learn.ask.xyWing', values);
    if (skill === 'xWing' || skill === 'skyscraper' || skill === 'swordfish')
      return t('learn.ask.lines', values);
    return t(`learn.ask.${skill}`, values);
  };

  let message = t(`learn.about.${lesson.id}`);
  if (asking) message = wrong;
  else if (n > 0) message = answer === 'right' ? t('learn.right') : '';

  return (
    <div className="dk-game dk-lesson">
      <header className="dk-head">
        {back ? (
          <Link to="/game" aria-label={t('learn.back')} title={t('learn.back')}>
            <ArrowLeft size={22} />
          </Link>
        ) : (
          <Link
            to="/learn"
            aria-label={t('learn.title')}
            title={t('learn.title')}
          >
            <ArrowLeft size={22} />
          </Link>
        )}
        <h1>
          <strong style={{ '--len': title.length } as CSSProperties}>
            {title}
          </strong>
        </h1>
        <button
          onClick={() => showPanel(true)}
          aria-label={t('play.settings')}
          title={t('play.settings')}
        >
          <Settings size={22} />
        </button>
      </header>

      <div
        className="dk-board"
        role="grid"
        aria-label={t('play.board')}
        data-tap={asking && skill !== 'nakedSingle'}
        onKeyDown={onKeyDown}
      >
        {CELLS.map(i => (
          <Square
            key={i}
            i={i}
            value={
              values[i] || (!asking && place?.cell === i && place.digit) || 0
            }
            given={!!values[i]}
            notes={notesOf(shown, i)}
            isKey={d => !asking && cells.includes(i) && digits.includes(d)}
            isOut={d =>
              !asking && removes.some(r => r.cell === i && r.digit === d)
            }
            data-hint={mark(i)}
            data-peer={asking && !staysInside(skill) && area.includes(i)}
            tabIndex={i === focused ? 0 : -1}
            onFocus={() => setFocused(i)}
            onClick={() => tap(i)}
          />
        ))}
      </div>

      <div className="dk-strip" aria-live="polite">
        {asking ? (
          <p>{ask()}</p>
        ) : (
          <>
            {answer === 'right' ? (
              <Check size={24} aria-hidden="true" />
            ) : (
              <Lightbulb size={24} aria-hidden="true" />
            )}
            <p>
              <StepText skill={skill} unit={unit} digits={digits} />
            </p>
          </>
        )}
      </div>

      <section className="dk-dock">
        <p className="dk-say" aria-live="polite">
          {message}
        </p>
        {asking && skill === 'nakedSingle' ? (
          <div className="dk-pad">
            {DIGITS.map(d => (
              <button key={d} onClick={() => pick(d)}>
                <b>{d}</b>
              </button>
            ))}
            <button onClick={tell}>
              <small>{t('learn.showMe')}</small>
            </button>
          </div>
        ) : (
          <div className="dk-tools dk-hinting">
            {asking ? (
              <button onClick={tell}>{t('learn.showMe')}</button>
            ) : (
              <button className="dk-main" onClick={next}>
                {t(n ? 'learn.next' : 'learn.try')}
              </button>
            )}
            {n === 0 && lesson.video && (
              <Link
                to="/videos/$videoId"
                params={{ videoId: lesson.video }}
                search={back ? { back } : {}}
              >
                {t('learn.video')}
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
