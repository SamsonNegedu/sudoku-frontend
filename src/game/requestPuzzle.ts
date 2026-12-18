import type { Difficulty } from '../types';
import type { Puzzle } from './puzzle';

/** Makes a puzzle off the main thread, so the page keeps responding. */
export async function requestPuzzle(difficulty: Difficulty): Promise<Puzzle> {
  if (typeof Worker === 'undefined')
    return (await import('./puzzle')).makePuzzle(difficulty);
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./puzzle.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (e: MessageEvent<Puzzle>) => {
      resolve(e.data);
      worker.terminate();
    };
    worker.onerror = e => {
      reject(new Error(e.message || 'The puzzle worker failed'));
      worker.terminate();
    };
    worker.postMessage(difficulty);
  });
}
