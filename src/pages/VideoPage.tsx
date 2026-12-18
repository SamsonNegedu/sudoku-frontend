import { useEffect, useState } from 'react';
import { Link, useParams, useSearch } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PageFrame } from '../components/play/PageFrame';
import { videoTutorials } from '../data/videoTutorials';
import { LESSONS } from '../game/lessons';
import { LearnPage } from './LearnPage';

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

/** The video of a lesson. */
export function VideoPage() {
  const { t } = useTranslation();
  const offline = useOffline();
  const { videoId } = useParams({ strict: false });
  const { back } = useSearch({ strict: false });
  const video = videoTutorials.find(v => v.id === videoId);
  const lesson = LESSONS.find(l => l.video === videoId);
  if (!video || !lesson) return <LearnPage />;
  const title = t(`videoTutorials.videos.${video.id}.title`);
  return (
    <PageFrame
      title={title}
      back={
        <Link
          to="/learn/$skill"
          params={{ skill: lesson.id }}
          search={back ? { back } : {}}
          aria-label={t('learn.toLesson')}
          title={t('learn.toLesson')}
        >
          <ArrowLeft size={24} />
        </Link>
      }
    >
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
        <p>{t('videoTutorials.legalNotice')}</p>
      </section>
    </PageFrame>
  );
}
