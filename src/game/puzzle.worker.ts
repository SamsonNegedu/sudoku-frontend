import type { Difficulty } from '../types';
import { makePuzzle } from './puzzle';

self.onmessage = (e: MessageEvent<Difficulty>) =>
  self.postMessage(makePuzzle(e.data));
