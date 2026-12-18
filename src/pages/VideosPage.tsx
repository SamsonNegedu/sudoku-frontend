import { useEffect, useState } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageFrame } from '../components/play/PageFrame';
import { LEVELS } from '../config/difficulty';
import { videoTutorials } from '../data/videoTutorials';

const GROUPS = (
  [
    { level: 'basic', name: 'beginner' },
    { level: 'intermediate', name: 'intermediate' },
    { level: 'advanced', name: 'advanced' },
    { level: 'expert', name: 'expert' },
  ] as const
).map(g => ({ ...g, videos: videoTutorials.filter(v => v.level === g.level) }));

function useOffline() {
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return offline;
}

export function VideosPage() {
  const { t } = useTranslation();
  const offline = useOffline();
  return (
    <PageFrame title={t('play.videos')}>
      {offline && <p role="status">{t('videoTutorials.offline')}</p>}
      {GROUPS.filter(g => g.videos.length).map(({ name, videos }) => (
        <section key={name}>
          <h2>{t(`difficulty.${name}`)}</h2>
          <div className="dk-videos">
            {videos.map(v => (
              <Link
                key={v.id}
                to="/videos/$videoId"
                params={{ videoId: v.id }}
                data-level={LEVELS.indexOf(name) + 1}
              >
                <i aria-hidden="true">
                  <Play size={22} />
                </i>
                <b>{t(`videoTutorials.videos.${v.id}.title`)}</b>
                <span>{t(`videoTutorials.videos.${v.id}.description`)}</span>
                <small>
                  {v.creator}, {v.duration} {t('videoTutorials.min')}
                </small>
              </Link>
            ))}
          </div>
        </section>
      ))}
      <p>{t('videoTutorials.legalNotice')}</p>
    </PageFrame>
  );
}

export function VideoPage() {
  const { t } = useTranslation();
  const offline = useOffline();
  const { videoId } = useParams({ strict: false });
  const video = videoTutorials.find(v => v.id === videoId);
  if (!video) return <VideosPage />;
  const title = t(`videoTutorials.videos.${video.id}.title`);
  return (
    <PageFrame title={title} toVideos>
      {offline ? (
        <p role="status">{t('videoTutorials.offline')}</p>
      ) : (
        <iframe
          className="dk-player"
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}
      <section className="dk-paper">
        <h2>{t('videoTutorials.techniqueInsight')}</h2>
        <p>{t(`videoTutorials.techniqueNotes.${video.techniqueId}`)}</p>
        <p>
          {t('videoTutorials.videoBy')}{' '}
          <a
            href={video.creatorChannel}
            target="_blank"
            rel="noopener noreferrer"
          >
            {video.creator}
          </a>
          , {video.duration} {t('videoTutorials.min')}.{' '}
          {t('videoTutorials.license')}: {video.licenseType}.{' '}
          {t('videoTutorials.embeddedNotice')}.
        </p>
      </section>
    </PageFrame>
  );
}
