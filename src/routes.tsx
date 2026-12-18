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
const videosRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/videos',
  component: lazyRouteComponent(
    () => import('./pages/VideosPage'),
    'VideosPage'
  ),
});
const videoRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/videos/$videoId',
  component: lazyRouteComponent(
    () => import('./pages/VideosPage'),
    'VideoPage'
  ),
});

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    indexRoute,
    gameRoute,
    analyticsRoute,
    videosRoute,
    videoRoute,
  ]),
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
