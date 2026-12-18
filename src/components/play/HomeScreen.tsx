import type { CSSProperties } from 'react';
import { Link } from '@tanstack/react-router';
import { ChartColumn, CirclePlay, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LEVELS } from '../../config/difficulty';
import { col, row } from '../../game/board';
import { emptyLeft } from '../../game/save';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySettings } from '../../stores/playSettingsStore';

const partOfDay = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  return hour < 18 ? 'afternoon' : 'evening';
};

export function HomeScreen() {
  const { t } = useTranslation();
  const showPanel = usePlaySettings(s => s.showPanel);
  const {
    currentGame,
    isGeneratingPuzzle,
    generationFailed,
    startNewGame,
    openGame,
  } = useGameStore();
  const saved = currentGame && !currentGame.isCompleted ? currentGame : null;

  let status = t(saved ? 'play.waiting' : 'play.ready');
  if (isGeneratingPuzzle) status = t('play.making');
  else if (generationFailed) status = t('play.failed');

  return (
    <div className="dk-home" data-unfinished={saved !== null}>
      <header className="dk-top">
        <h1>Zdoku</h1>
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
            to="/videos"
            aria-label={t('play.videos')}
            title={t('play.videos')}
          >
            <CirclePlay size={24} />
            <span>{t('play.videos')}</span>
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
      {saved && (
        <button
          className="dk-mini"
          onClick={openGame}
          tabIndex={-1}
          aria-hidden="true"
        >
          {saved.board.flat().map((cell, i) => (
            <span
              key={i}
              data-given={cell.isFixed}
              data-r={col(i) % 3 === 2 && col(i) < 8}
              data-b={row(i) % 3 === 2 && row(i) < 8}
              style={{ '--i': row(i) + col(i) } as CSSProperties}
            >
              <em>{cell.value}</em>
            </span>
          ))}
        </button>
      )}
      <main>
        <p className="dk-hello" aria-live="polite">
          {t(`play.${partOfDay()}`)} {status}
        </p>
        {saved && (
          <button className="dk-go" onClick={openGame}>
            <b>{t('play.continue')}</b>
            <span>
              {t('play.toGoLong', {
                level: t(`difficulty.${saved.difficulty}`),
                n: emptyLeft(saved),
              })}
            </span>
          </button>
        )}
        <h2>{t(saved ? 'play.startNew' : 'play.pick')}</h2>
        <div className="dk-cards">
          {LEVELS.map((level, i) => (
            <button
              key={level}
              disabled={isGeneratingPuzzle}
              onClick={() => startNewGame(level)}
            >
              <b>{t(`difficulty.${level}`)}</b>
              <span>{t(`play.feel.${level}`)}</span>
              <i aria-hidden="true">
                {LEVELS.map((l, n) => (
                  <u key={l} data-on={n <= i} />
                ))}
              </i>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
