import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { PageFrame } from '../components/play/PageFrame';
import { SolvedBoard } from '../components/play/SolvedBoard';
import { LEVELS, levelTheme } from '../config/difficulty';
import { finishedDigit } from '../game/board';
import type { Lesson } from '../game/lessons';
import { LESSONS } from '../game/lessons';
import { clock } from '../game/save';
import { skillTimes, toPractise } from '../game/skillTimes';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useGameStore } from '../stores/gameStore';
import { usePlaySettings } from '../stores/playSettingsStore';

const RECENT = 10;
const SQUARES = 81;
/** What one square of a skill's box stands for. The texts name it too. */
const SQUARE_MS = 10_000;

/** A sudoku box as a clock: the longer it takes, the more squares are lit. */
function TimeBox({ ms }: { ms: number }) {
  return (
    <i aria-hidden="true">
      {Array.from({ length: 9 }, (_, n) => (
        <u key={n} data-on={ms > n * SQUARE_MS} />
      ))}
    </i>
  );
}

export function AnalyticsPage() {
  const { t, i18n } = useTranslation();
  const { userAnalytics, clearAllData } = useAnalyticsStore();
  const { currentGame, openGame, startNewGame } = useGameStore();
  const palette = usePlaySettings(s => s.palette);
  const [asking, setAsking] = useState(false);

  const games = userAnalytics?.gamesPlayed ?? [];
  const solved = games.filter(g => g.completed);
  // A full board stays until the next puzzle starts a new one
  const board = Math.floor(Math.max(solved.length - 1, 0) / SQUARES);
  const onBoard = solved.slice(board * SQUARES);
  const saved = !!currentGame && !currentGame.isCompleted;
  const level = currentGame?.difficulty ?? 'beginner';
  const average = userAnalytics?.overallStats.averageTimePerGame;
  const levels = LEVELS.map(level => {
    const done = solved.filter(g => g.difficulty === level);
    const times = done.flatMap(g => g.duration || []);
    return {
      level,
      solved: done.length,
      best: times.length ? Math.min(...times) : null,
    };
  });
  const skills = skillTimes(solved);
  const practise = toPractise(skills);
  const skillName = (lesson: Lesson) =>
    lesson.skills.map(s => t(`play.skill.${s}`)).join(' / ');
  const when = new Intl.DateTimeFormat(i18n.language, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <PageFrame title={t('play.statistics')} className="dk-home dk-stats">
      <SolvedBoard
        levels={onBoard.map(g => g.difficulty)}
        label={t('stats.filled', { n: onBoard.length })}
      />
      <main>
        <p className="dk-hello">
          {board > 0 && <span>{t('stats.board', { n: board + 1 })}</span>}{' '}
          <span>
            {solved.length
              ? t('stats.filled', { n: onBoard.length })
              : t('stats.empty')}
          </span>{' '}
          {!solved.length && <span>{t('stats.how')}</span>}
        </p>
        <Link
          className="dk-go"
          data-theme={palette === 'level' ? levelTheme(level) : undefined}
          to="/game"
          onClick={() => (saved ? openGame() : startNewGame(level))}
        >
          <b>{t(saved ? 'play.continue' : 'stats.play')}</b>
          <span>{t(`difficulty.${level}`)}</span>
        </Link>
        <h2>{t('stats.byLevel')}</h2>
        <ul className="dk-cards">
          {levels.map((l, i) => (
            <li key={l.level} data-level={i + 1}>
              <i>{l.solved}</i>
              <b>{t(`difficulty.${l.level}`)}</b>
              <p>
                {t('stats.best', {
                  time: l.best === null ? '–' : clock(l.best),
                })}
              </p>
            </li>
          ))}
        </ul>
      </main>
      {games.length > 0 && (
        <div className="dk-more">
          <section>
            <div className="dk-words">
              <h2>{t('stats.skills')}</h2>
              {practise && (
                <>
                  <p>
                    {t('stats.practise', { skill: skillName(practise.lesson) })}
                  </p>
                  <Link
                    className="dk-pill"
                    to="/learn/$skill"
                    params={{ skill: practise.lesson.id }}
                  >
                    {t('stats.toLesson')}
                  </Link>
                </>
              )}
              {skills.length ? (
                <p>
                  {t('stats.skillsHow')} {t('stats.square')}
                </p>
              ) : (
                <p>{t('stats.skillsEmpty')}</p>
              )}
            </div>
            <ul className="dk-skills">
              {LESSONS.map(lesson => {
                const met = skills.find(s => s.lesson === lesson);
                return (
                  <li key={lesson.id}>
                    <Link
                      to="/learn/$skill"
                      params={{ skill: lesson.id }}
                      data-level={met && lesson.level}
                      data-top={!!met && met === practise}
                    >
                      <TimeBox ms={met?.usual ?? 0} />
                      <b>{skillName(lesson)}</b>
                      {met && (
                        <strong data-time={met.usual !== null}>
                          {met.usual === null
                            ? t('stats.tooFew')
                            : clock(met.usual)}
                        </strong>
                      )}
                      {!!met?.long && (
                        <small>{t('stats.long', { n: met.long })}</small>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
          <section>
            <div className="dk-words">
              <h2>{t('stats.recent')}</h2>
              <p>
                {t('stats.total', {
                  solved: solved.length,
                  games: games.length,
                })}{' '}
                {!!average && t('stats.averageTime', { time: clock(average) })}
              </p>
            </div>
            <ol className="dk-games">
              {games
                .slice(-RECENT)
                .reverse()
                .map(g => (
                  <li key={g.gameId}>
                    {/* The square it filled on the board above */}
                    <i
                      aria-hidden="true"
                      data-level={
                        g.completed
                          ? LEVELS.indexOf(g.difficulty) + 1
                          : undefined
                      }
                    >
                      {g.completed &&
                        finishedDigit(solved.indexOf(g) % SQUARES)}
                    </i>
                    <p>
                      <b>{t(`difficulty.${g.difficulty}`)}</b>
                      <span>
                        {when.format(new Date(g.endTime ?? g.startTime))}
                      </span>
                    </p>
                    <p>
                      {g.completed ? (
                        <>
                          <b>{clock(g.duration ?? 0)}</b>
                          <span>
                            {t('stats.correct', {
                              n: Math.round(g.accuracy || 0),
                            })}
                          </span>
                        </>
                      ) : (
                        <span>{t('stats.unfinished')}</span>
                      )}
                    </p>
                  </li>
                ))}
            </ol>
            {asking ? (
              <div className="dk-ask">
                <p>{t('stats.sure')}</p>
                <button className="dk-pill" onClick={clearAllData}>
                  {t('stats.clear')}
                </button>
                <button className="dk-quiet" onClick={() => setAsking(false)}>
                  {t('stats.keep')}
                </button>
              </div>
            ) : (
              <button className="dk-quiet" onClick={() => setAsking(true)}>
                {t('stats.clear')}
              </button>
            )}
          </section>
        </div>
      )}
    </PageFrame>
  );
}
