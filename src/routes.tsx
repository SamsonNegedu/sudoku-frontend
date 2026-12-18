import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
} from '@tanstack/react-router';
import Root from './Root';
import { GamePage } from './pages/GamePage';

const rootRoute = createRootRoute({ component: Root });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    throw redirect({ to: '/game' });
  },
});

const gameRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/game',
  component: GamePage,
});

// Loaded when opened, so they do not slow down the game.
const analyticsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/analytics',
  component: lazyRouteComponent(
    () => import('./pages/AnalyticsPage'),
    'AnalyticsPage'
  ),
});
/** Set when a lesson was opened from a game, so its arrow leads back there. */
const validateSearch = (search: Record<string, unknown>): { back?: 'game' } =>
  search.back === 'game' ? { back: 'game' } : {};

const learnRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/learn',
  component: lazyRouteComponent(() => import('./pages/LearnPage'), 'LearnPage'),
});
const lessonRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/learn/$skill',
  validateSearch,
  component: lazyRouteComponent(
    () => import('./pages/LearnPage'),
    'LessonPage'
  ),
});
// Learn replaced the list of videos. Links to a single video still work.
const videosRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/videos',
  beforeLoad: () => {
    throw redirect({ to: '/learn' });
  },
});
const videoRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/videos/$videoId',
  validateSearch,
  component: lazyRouteComponent(() => import('./pages/VideoPage'), 'VideoPage'),
});

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    indexRoute,
    gameRoute,
    analyticsRoute,
    learnRoute,
    lessonRoute,
    videosRoute,
    videoRoute,
  ]),
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
