import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { PageFrame } from '../components/play/PageFrame';
import { SolvedBoard } from '../components/play/SolvedBoard';
import { LEVELS, levelTheme } from '../config/difficulty';
import { clock } from '../game/save';
import { skillTimes, toPractise } from '../game/skillTimes';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useGameStore } from '../stores/gameStore';
import { usePlaySettings } from '../stores/playSettingsStore';

const RECENT = 10;
const SQUARES = 81;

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
  const slowest = Math.max(...skills.map(s => s.usual ?? 0));
  const practise = toPractise(skills);
  const skillName = ({ lesson }: (typeof skills)[number]) =>
    lesson.skills.map(s => t(`play.skill.${s}`)).join(' / ');
  const when = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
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
          <section className="dk-wide">
            <h2>{t('stats.skills')}</h2>
            {practise && (
              <div className="dk-ask">
                <p>{t('stats.practise', { skill: skillName(practise) })}</p>
                <Link
                  className="dk-pill"
                  to="/learn/$skill"
                  params={{ skill: practise.lesson.id }}
                >
                  {t('stats.toLesson')}
                </Link>
              </div>
            )}
            {skills.length ? (
              <p>{t('stats.skillsHow')}</p>
            ) : (
              <p className="dk-paper">{t('stats.skillsEmpty')}</p>
            )}
            {skills.length > 0 && (
              <ul className="dk-skills">
                {skills.map(s => (
                  <li key={s.lesson.id} data-top={s === practise}>
                    <Link to="/learn/$skill" params={{ skill: s.lesson.id }}>
                      <b>{skillName(s)}</b>
                      <i aria-hidden="true">
                        {s.usual !== null && (
                          <u
                            style={{ width: `${(s.usual / slowest) * 100}%` }}
                          />
                        )}
                      </i>
                      <span>
                        {s.usual === null ? t('stats.tooFew') : clock(s.usual)}
                      </span>
                      <small>
                        {s.long > 0 && t('stats.long', { n: s.long })}
                      </small>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2>{t('stats.all')}</h2>
            <dl className="dk-tiles">
              <div>
                <dt>{t('stats.started')}</dt>
                <dd>{games.length}</dd>
              </div>
              <div>
                <dt>{t('stats.solved')}</dt>
                <dd>{solved.length}</dd>
              </div>
              <div>
                <dt>{t('stats.share')}</dt>
                <dd>{Math.round((solved.length / games.length) * 100)}%</dd>
              </div>
              <div>
                <dt>{t('stats.average')}</dt>
                <dd>{average ? clock(average) : '–'}</dd>
              </div>
            </dl>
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
          <section>
            <h2>{t('stats.recent')}</h2>
            <ol className="dk-games">
              {games
                .slice(-RECENT)
                .reverse()
                .map(g => (
                  <li key={g.gameId}>
                    <p>
                      <b>{t(`difficulty.${g.difficulty}`)}</b>
                      <span>
                        {when.format(new Date(g.endTime ?? g.startTime))}
                      </span>
                    </p>
                    <p>
                      {g.completed
                        ? t('stats.solvedIn', { time: clock(g.duration ?? 0) })
                        : t('stats.unfinished')}{' '}
                      <span>
                        {t('stats.correct', { n: Math.round(g.accuracy || 0) })}
                      </span>
                    </p>
                  </li>
                ))}
            </ol>
          </section>
        </div>
      )}
    </PageFrame>
  );
}
