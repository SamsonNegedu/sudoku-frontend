import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { LevelBox } from '../components/play/LevelBox';
import { PageFrame } from '../components/play/PageFrame';
import { LEVELS } from '../config/difficulty';
import { clock } from '../game/save';
import { useAnalyticsStore } from '../stores/analyticsStore';
import { useGameStore } from '../stores/gameStore';

const RECENT = 10;

export function AnalyticsPage() {
  const { t, i18n } = useTranslation();
  const { userAnalytics, clearAllData } = useAnalyticsStore();
  const openHome = useGameStore(s => s.openHome);
  const [asking, setAsking] = useState(false);

  const games = userAnalytics?.gamesPlayed ?? [];
  const solved = games.filter(g => g.completed);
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
  const when = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <PageFrame title={t('play.statistics')}>
      {!solved.length && (
        <>
          <p className="dk-lead">{t('stats.empty')}</p>
          <Link className="dk-pill" to="/game" onClick={openHome}>
            {t('stats.play')}
          </Link>
        </>
      )}
      {games.length > 0 && (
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
      )}

      <ul className="dk-cards dk-progress">
        {levels.map((l, i) => (
          <li key={l.level} data-level={i + 1}>
            <LevelBox digits={'123456789'.slice(0, l.solved)} />
            <b>{t(`difficulty.${l.level}`)}</b>
            <p>
              {t('stats.solvedN', { n: l.solved })}
              {l.best !== null && (
                <>
                  <br />
                  {t('stats.best', { time: clock(l.best) })}
                </>
              )}
            </p>
          </li>
        ))}
      </ul>

      {games.length > 0 && (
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
      )}

      {games.length === 0 ? null : asking ? (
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
    </PageFrame>
  );
}
