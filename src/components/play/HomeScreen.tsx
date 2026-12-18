import { useEffect } from 'react';
import type { CSSProperties } from 'react';
import { Link } from '@tanstack/react-router';
import { ChartColumn, GraduationCap, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LEVELS, levelTheme } from '../../config/difficulty';
import { CELLS, box, col, row } from '../../game/board';
import { emptyLeft } from '../../game/save';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySettings } from '../../stores/playSettingsStore';
import { LevelBox } from './LevelBox';
import { Logo } from './Logo';

/** One sudoku box per level. It empties as the level gets harder. */
const BOXES = [
  '534672198',
  '53467 19 ',
  '5 467 1 8',
  ' 3 6 2 9 ',
  '5   7   8',
  '    7    ',
];

const partOfDay = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  return hour < 18 ? 'afternoon' : 'evening';
};

export function HomeScreen() {
  const { t } = useTranslation();
  const { showPanel, palette } = usePlaySettings();
  const {
    currentGame,
    isGeneratingPuzzle,
    generationFailed,
    nextPuzzle,
    prepareNext,
    startNewGame,
    openGame,
  } = useGameStore();
  const saved = currentGame && !currentGame.isCompleted ? currentGame : null;

  const level = currentGame?.difficulty ?? 'beginner';
  const shown = saved
    ? saved.board.flat().map(c => ({ value: c.value, given: c.isFixed }))
    : CELLS.map(i => ({
        value: (nextPuzzle?.level === level && nextPuzzle.puzzle[i]) || null,
        given: true,
      }));
  const theme = palette === 'level' ? levelTheme(level) : undefined;
  const play = () => (saved ? openGame() : startNewGame(level));

  useEffect(() => {
    if (!saved) prepareNext(level);
  }, [saved, level, prepareNext]);

  let status = t(saved ? 'play.waiting' : 'play.ready');
  if (isGeneratingPuzzle) status = t('play.making');
  else if (generationFailed) status = t('play.failed');

  return (
    <div className="dk-home">
      <header className="dk-top">
        <h1>
          <Logo /> Zdoku
        </h1>
        <nav>
          <Link
            to="/analytics"
            aria-label={t('play.statistics')}
            title={t('play.statistics')}
          >
            <ChartColumn size={24} />
            <span>{t('play.statistics')}</span>
          </Link>
          <Link
            to="/learn"
            aria-label={t('learn.title')}
            title={t('learn.title')}
          >
            <GraduationCap size={24} />
            <span>{t('learn.title')}</span>
          </Link>
          <button
            onClick={() => showPanel(true)}
            aria-label={t('play.settings')}
            title={t('play.settings')}
          >
            <Settings size={24} />
            <span>{t('play.settings')}</span>
          </button>
        </nav>
      </header>
      <button
        className="dk-mini"
        data-theme={theme}
        onClick={play}
        disabled={isGeneratingPuzzle}
        tabIndex={-1}
        aria-hidden="true"
      >
        {shown.map(({ value, given }, i) => (
          <span
            key={i}
            data-given={given}
            data-r={col(i) % 3 === 2 && col(i) < 8}
            data-b={row(i) % 3 === 2 && row(i) < 8}
            data-deep={box(i) % 2 === 1}
            style={{ '--i': row(i) + col(i) } as CSSProperties}
          >
            {value && <em>{value}</em>}
          </span>
        ))}
      </button>
      <main>
        <p className="dk-hello" aria-live="polite">
          <span>{t(`play.${partOfDay()}`)}</span> <span>{status}</span>
        </p>
        <button
          className="dk-go"
          data-theme={theme}
          onClick={play}
          disabled={isGeneratingPuzzle}
        >
          <b>{t(saved ? 'play.continue' : 'stats.play')}</b>
          <span>
            {saved
              ? t('play.toGoLong', {
                  level: t(`difficulty.${level}`),
                  n: emptyLeft(saved),
                })
              : t(`difficulty.${level}`)}
          </span>
        </button>
        <h2>{t(saved ? 'play.startNew' : 'play.pick')}</h2>
        <div className="dk-cards">
          {LEVELS.map((name, i) => (
            <button
              key={name}
              data-level={i + 1}
              disabled={isGeneratingPuzzle}
              onClick={() => startNewGame(name)}
            >
              <LevelBox digits={BOXES[i]} />
              <b>{t(`difficulty.${name}`)}</b>
              <span>{t(`play.feel.${name}`)}</span>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
