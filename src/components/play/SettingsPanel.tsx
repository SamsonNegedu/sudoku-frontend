import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from '@tanstack/react-router';
import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LEVELS } from '../../config/difficulty';
import { pwaService } from '../../services/pwaService';
import {
  PALETTES,
  TEXT_SIZES,
  usePlaySettings,
} from '../../stores/playSettingsStore';
import { useThemeStore } from '../../stores/themeStore';

const SAMPLE = [5, 3, '', 6, '', 9, 4, '', 8];
// A wide space, as flags run into the name with a normal one
const LANGUAGES = {
  en: '🇺🇸\u2002English',
  de: '🇩🇪\u2002Deutsch',
  es: '🇪🇸\u2002Español',
  fr: '🇫🇷\u2002Français',
  it: '🇮🇹\u2002Italiano',
};

export function SettingsPanel({ onClose }: { onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const { palette, textSize, leftHanded, showTime, change } = usePlaySettings();
  const { theme, isDarkMode, setTheme } = useThemeStore();
  const [canInstall, setCanInstall] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => pwaService.onInstallAvailable(setCanInstall), []);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => opener?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      // Keep focus in the panel while it is open.
      const stops =
        panelRef.current!.querySelectorAll<HTMLElement>('button, a, select');
      const [first, last] = [stops[0], stops[stops.length - 1]];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === panelRef.current)) {
        last.focus();
        e.preventDefault();
      } else if (!e.shiftKey && at === last) {
        first.focus();
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="dk-veil" onClick={onClose}>
      <div
        className="dk-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t('play.settings')}
        tabIndex={-1}
        ref={panelRef}
        onClick={e => e.stopPropagation()}
      >
        <header>
          <h2>{t('play.settings')}</h2>
          <button className="dk-done" onClick={onClose}>
            {t('play.done')}
          </button>
        </header>

        <section className="dk-set">
          <h3>{t('play.colour')}</h3>
          <div className="dk-swatches">
            <button
              className="dk-bylevel"
              aria-pressed={palette === 'level'}
              onClick={() => change({ palette: 'level' })}
            >
              {t('play.byLevel')}
              <i aria-hidden="true">
                {LEVELS.map((level, n) => (
                  <u key={level} data-level={n + 1} />
                ))}
              </i>
            </button>
            {PALETTES.map(p => (
              <button
                key={p}
                className="dk-swatch"
                data-theme={p}
                data-dark={isDarkMode}
                aria-label={t(`play.${p}`)}
                aria-pressed={p === palette}
                onClick={() => change({ palette: p })}
              >
                <i aria-hidden="true">
                  {SAMPLE.map((d, n) => (
                    <em key={n}>{d}</em>
                  ))}
                </i>
                {t(`play.${p}`)}
              </button>
            ))}
          </div>
          <div className="dk-seg">
            <button
              aria-pressed={theme === 'light'}
              onClick={() => setTheme('light')}
            >
              <Sun size={18} /> {t('play.light')}
            </button>
            <button
              aria-pressed={theme === 'dark'}
              onClick={() => setTheme('dark')}
            >
              <Moon size={18} /> {t('play.dark')}
            </button>
            <button
              aria-pressed={theme === 'system'}
              onClick={() => setTheme('system')}
            >
              {t('play.auto')}
            </button>
          </div>
        </section>

        <section className="dk-set">
          <h3>{t('play.textSize')}</h3>
          <div className="dk-seg" data-tall="true">
            {TEXT_SIZES.map((z, n) => (
              <button
                key={z}
                aria-label={t(`play.${z}`)}
                aria-pressed={z === textSize}
                onClick={() => change({ textSize: z })}
              >
                <span
                  className="dk-sample"
                  aria-hidden="true"
                  style={{ '--z': `${20 + n * 7}px` } as CSSProperties}
                >
                  Aa
                </span>
                {t(`play.${z}`)}
              </button>
            ))}
          </div>
        </section>

        <section className="dk-set">
          <h3>{t('play.clock')}</h3>
          <div className="dk-seg">
            {[true, false].map(show => (
              <button
                key={String(show)}
                aria-pressed={showTime === show}
                onClick={() => change({ showTime: show })}
              >
                {t(show ? 'play.clockShow' : 'play.clockHide')}
              </button>
            ))}
          </div>
        </section>

        <section className="dk-set dk-side">
          <h3>{t('play.keysSide')}</h3>
          <div className="dk-seg" data-tall="true">
            {[true, false].map(side => (
              <button
                key={String(side)}
                aria-pressed={leftHanded === side}
                onClick={() => change({ leftHanded: side })}
              >
                <span
                  className="dk-place"
                  data-left={side}
                  aria-hidden="true"
                />
                {t(side ? 'play.onLeft' : 'play.onRight')}
              </button>
            ))}
          </div>
        </section>

        <label className="dk-set">
          <h3>{t('play.language')}</h3>
          <select
            className="dk-select"
            value={(i18n.resolvedLanguage ?? 'en').slice(0, 2)}
            onChange={e => i18n.changeLanguage(e.target.value)}
          >
            {Object.entries(LANGUAGES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <section className="dk-set dk-keyboard">
          <h3>{t('play.keyboard')}</h3>
          <p>{t('play.keyboardHelp')}</p>
        </section>

        <footer>
          <Link to="/analytics" onClick={onClose}>
            {t('play.statistics')}
          </Link>
          <Link to="/learn" onClick={onClose}>
            {t('learn.title')}
          </Link>
          {canInstall &&
            (pwaService.isIOSSafari() ? (
              <p>{t('play.installIos')}</p>
            ) : (
              <button onClick={() => pwaService.promptInstall()}>
                {t('play.install')}
              </button>
            ))}
        </footer>
      </div>
    </div>
  );
}
