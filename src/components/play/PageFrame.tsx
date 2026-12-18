import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { House, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySettings } from '../../stores/playSettingsStore';
import '../../styles/pages.css';

interface Props {
  title: string;
  /** A link to show instead of the one to the start screen. */
  back?: ReactNode;
  /** Replaces the single column with another layout. */
  className?: string;
  children: ReactNode;
}

/** The header and layout shared by every screen other than the game. */
export function PageFrame({
  title,
  back,
  className = 'dk-page',
  children,
}: Props) {
  const { t } = useTranslation();
  const openHome = useGameStore(s => s.openHome);
  const showPanel = usePlaySettings(s => s.showPanel);
  return (
    <div className={className}>
      <header className="dk-top">
        {back ?? (
          <Link
            to="/game"
            onClick={openHome}
            aria-label={t('play.home')}
            title={t('play.home')}
          >
            <House size={24} />
          </Link>
        )}
        <h1>{title}</h1>
        <button
          onClick={() => showPanel(true)}
          aria-label={t('play.settings')}
          title={t('play.settings')}
        >
          <Settings size={24} />
        </button>
      </header>
      {children}
    </div>
  );
}
