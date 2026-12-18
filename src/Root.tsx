import { Suspense, useCallback, useEffect, useRef } from 'react';
import { Outlet, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { SettingsPanel } from './components/play/SettingsPanel';
import { useGameStore } from './stores/gameStore';
import { usePlaySettings } from './stores/playSettingsStore';
import { useThemeStore } from './stores/themeStore';

/** The coloured table every screen sits on, and the settings that change it. */
export default function Root() {
  const { i18n } = useTranslation();
  const path = useRouterState({ select: s => s.location.pathname });
  const { isDarkMode, initializeTheme } = useThemeStore();
  const { palette, textSize, leftHanded, panelOpen, showPanel } =
    usePlaySettings();
  const playing = useGameStore(
    s => s.screen === 'play' && s.currentGame !== null
  );
  const tableRef = useRef<HTMLDivElement>(null);
  const closePanel = useCallback(() => showPanel(false), [showPanel]);

  useEffect(() => initializeTheme(), [initializeTheme]);

  useEffect(() => {
    document.documentElement.lang = i18n.resolvedLanguage ?? 'en';
  }, [i18n.resolvedLanguage]);

  // The browser's own bars and overscroll take the table's colour.
  useEffect(() => {
    const colour = getComputedStyle(tableRef.current!)
      .getPropertyValue('--bg')
      .trim();
    document.documentElement.style.background = colour;
    document
      .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
      .forEach(meta => (meta.content = colour));
  }, [palette, isDarkMode]);

  useEffect(() => {
    tableRef.current!.scrollTop = 0;
    if (path !== '/game') useGameStore.getState().pauseGame();
  }, [path]);

  // Time with the app in the background does not count.
  useEffect(() => {
    let pausedHere = false;
    const onChange = () => {
      const { currentGame, pauseGame, resumeGame } = useGameStore.getState();
      if (document.hidden) {
        pausedHere =
          !!currentGame && !currentGame.isPaused && !currentGame.isCompleted;
        pauseGame();
      } else if (pausedHere) {
        pausedHere = false;
        resumeGame();
      }
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  return (
    <div
      ref={tableRef}
      className="dk"
      data-screen={path === '/game' && playing ? 'play' : 'page'}
      data-theme={palette}
      data-dark={isDarkMode}
      data-left={leftHanded}
      data-size={textSize}
    >
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
      {panelOpen && <SettingsPanel onClose={closePanel} />}
    </div>
  );
}
