import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CSSProperties,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react';
import {
  Eraser,
  House,
  Lightbulb,
  Pause,
  Pencil,
  Play,
  Redo2,
  Settings,
  Undo2,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { canFillNotes } from '../../config/difficulty';
import type { Board } from '../../game/board';
import {
  DIGITS,
  col,
  completedCells,
  erase,
  fillNotes,
  isWrong,
  note,
  place,
  related,
  row,
} from '../../game/board';
import {
  clock,
  elapsed,
  readBoard,
  readGiven,
  readSolution,
} from '../../game/save';
import type { Hint } from '../../game/solver';
import { applyHint, findHint } from '../../game/solver';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySettings } from '../../stores/playSettingsStore';
import type { GameState } from '../../types';
import { PlayTime } from './PlayTime';

const FLASH_MS = 900;

/** A clicked button must not keep the focus: its ring would show at the next key press. */
const dropFocus = (e: ReactMouseEvent) => {
  e.preventDefault();
  if (document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
};
const MOVES: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

export function PlayScreen({ game }: { game: GameState }) {
  const { t } = useTranslation();
  const {
    replacedGame,
    isGeneratingPuzzle,
    startNewGame,
    goBackToReplacedGame,
    openHome,
    pauseGame,
    resumeGame,
    commit: save,
    undo,
    redo,
    recordHint,
  } = useGameStore();
  const { tipsDone, finishTip, panelOpen, showPanel } = usePlaySettings();
  const [sel, setSel] = useState<number[]>([]);
  const [armed, setArmed] = useState<number | null>(null);
  const [notes, setNotes] = useState(false);
  const [hint, setHint] = useState<{
    data: Hint;
    step: 1 | 2;
    byKey: boolean;
  } | null>(null);
  const [fixFirst, setFixFirst] = useState(false);
  const [flash, setFlash] = useState<number[]>([]);
  const dragging = useRef(false);

  const board = useMemo(() => readBoard(game), [game]);
  const given = useMemo(() => readGiven(game), [game]);
  const solution = useMemo(() => readSolution(game), [game]);
  const paused = game.isPaused;
  const solved = game.isCompleted;
  const active = !paused && !panelOpen && !solved;
  const level = t(`difficulty.${game.difficulty}`);

  const commit = useCallback(
    (next: Board, hinted = false) => {
      setHint(null);
      setFixFirst(false);
      save(next, hinted);
      const done = completedCells(board, next, solution);
      if (done.length) setFlash(done);
    },
    [board, save, solution]
  );
  useEffect(() => {
    if (!flash.length) return;
    const timer = setTimeout(() => setFlash([]), FLASH_MS);
    return () => clearTimeout(timer);
  }, [flash]);

  const step = useCallback(
    (back: boolean) => {
      setHint(null);
      setFixFirst(false);
      if (back) undo();
      else redo();
    },
    [redo, undo]
  );

  const enter = useCallback(
    (cells: number[], d: number, asNote: boolean) => {
      if (cells.length > 1 || asNote) {
        if (cells.length > 1) finishTip('drag');
        commit(note(board, cells, d));
      } else if (!given[cells[0]]) {
        finishTip('start');
        commit(place(board, cells[0], d));
      }
    },
    [board, commit, finishTip, given]
  );
  const digit = useCallback(
    (d: number, asNote = false) => {
      if (sel.length) enter(sel, d, notes || asNote);
      else {
        setFixFirst(false);
        setArmed(a => (a === d ? null : d));
      }
    },
    [enter, notes, sel]
  );
  const clear = useCallback(
    () =>
      commit(
        erase(
          board,
          sel.filter(i => !given[i])
        )
      ),
    [board, commit, given, sel]
  );

  const tapCell = (i: number) => {
    setFixFirst(false);
    if (
      armed !== null &&
      !given[i] &&
      (!board.values[i] || board.values[i] === armed)
    ) {
      enter([i], armed, notes);
      return;
    }
    setArmed(null);
    dragging.current = true;
    setSel(s => (s.length === 1 && s[0] === i ? [] : [i]));
  };
  const drag = (e: ReactPointerEvent) => {
    if (!dragging.current) return;
    const el = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLElement>('[data-cell]');
    if (!el) return;
    const i = Number(el.dataset.cell);
    setSel(s => (s.includes(i) || !s.length ? s : [...s, i]));
  };
  useEffect(() => {
    const stop = () => {
      dragging.current = false;
    };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, []);

  /** First where to look, then why, and only then the digit. */
  const askHint = (byKey = false) => {
    if (hint?.step === 1) {
      setHint({ ...hint, step: 2 });
      return;
    }
    if (hint) {
      if (hint.data.place) setSel([hint.data.place.cell]);
      commit(applyHint(board, hint.data), true);
      return;
    }
    setArmed(null);
    const wrongCell = board.values.findIndex((_, i) =>
      isWrong(board, solution, i)
    );
    if (wrongCell >= 0) {
      setSel([wrongCell]);
      setFixFirst(true);
      return;
    }
    const data = findHint(board, solution);
    if (!data) return;
    recordHint(data);
    setSel([]);
    setHint({ data, step: 1, byKey });
  };
  const hintText = () => {
    const { skill, unit, digits } = hint!.data;
    const values = {
      digit: digits[0],
      digits: digits.join(', '),
      b: digits[1],
    };
    const isFish = skill === 'xWing' || skill === 'swordfish';
    if (hint!.step === 1) {
      if (isFish) return t(`play.where_${unit}s`, values);
      if (skill === 'xyWing') return t('play.where_three');
      if (skill === 'pointing') return t('play.where_box');
      return t(`play.where_${unit ?? 'near'}`);
    }
    if (!skill) return t('play.why_beyond');
    if (skill === 'nakedSingle') return t('play.why_digit', values);
    if (skill === 'hiddenSingle') return t(`play.why_${unit}`, values);
    const why = skill === 'xyWing' ? 'xyWing' : `${skill}_${unit}`;
    return (
      <>
        <b>{t(`play.skill.${skill}`)}</b> {t(`play.why_${why}`, values)}
      </>
    );
  };
  const hintAction = () => {
    if (hint!.step === 1) return 'play.whyAction';
    return hint!.data.place ? 'play.placeIt' : 'play.crossOut';
  };

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const d = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
      const move = MOVES[e.key];
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') step(!e.shiftKey);
      else if (mod && e.key.toLowerCase() === 'y') step(false);
      else if (mod || e.altKey) return;
      else if (d) digit(Number(d), e.shiftKey);
      else if (e.key === ' ') {
        if (!e.repeat) setNotes(n => !n);
      } else if (e.key === 'Backspace' || e.key === 'Delete') clear();
      else if (e.key === 'Escape') {
        setSel([]);
        setArmed(null);
        setHint(null);
        setFixFirst(false);
      } else if (move) {
        setArmed(null);
        setSel(s => {
          if (!s.length) return [40];
          const at = s[s.length - 1];
          const r = Math.min(8, Math.max(0, row(at) + move[0]));
          const c = Math.min(8, Math.max(0, col(at) + move[1]));
          const next = r * 9 + c;
          return e.shiftKey ? [...s.filter(x => x !== next), next] : [next];
        });
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, clear, digit, step]);

  const left = useMemo(
    () =>
      DIGITS.map(d =>
        Math.max(0, 9 - board.values.filter(v => v === d).length)
      ),
    [board]
  );
  const toGo = board.values.filter(v => !v).length;
  const focusDigit =
    armed ?? (sel.length === 1 ? board.values[sel[0]] || null : null);
  const shownHint = (i: number) => {
    if (!hint) return undefined;
    const { area, cells, removes } = hint.data;
    if (hint.step === 2 && cells.includes(i)) return 'cell';
    if (hint.step === 2 && removes.some(r => r.cell === i)) return 'out';
    return area.includes(i) ? 'area' : 'dim';
  };
  /** The notes in a square. A hint shows the true ones where it needs them. */
  const shownNotes = (i: number) =>
    (hint?.step === 2 && hint.data.options.get(i)) || board.notes[i];
  const isOut = (cell: number, d: number) =>
    hint?.step === 2 &&
    hint.data.removes.some(r => r.cell === cell && r.digit === d);
  const isKey = (cell: number, d: number) =>
    hint?.step === 2
      ? hint.data.cells.includes(cell) && hint.data.digits.includes(d)
      : d === focusDigit;

  const say = (text: string, action?: ReactNode, close?: () => void) => (
    <>
      <p>{text}</p>
      {action}
      {close && (
        <button className="dk-x" onClick={close} aria-label={t('play.dismiss')}>
          <X size={18} />
        </button>
      )}
    </>
  );
  let strip: ReactNode = null;
  if (paused) strip = say(t('play.paused'));
  else if (solved)
    strip = say(
      t('play.solved', { time: clock(elapsed(game)) }),
      <button
        disabled={isGeneratingPuzzle}
        onClick={() => startNewGame(game.difficulty)}
      >
        {t('play.newGame')}
      </button>
    );
  else if (hint)
    strip = (
      <>
        <Lightbulb size={24} aria-hidden="true" />
        <p>{hintText()}</p>
      </>
    );
  else if (fixFirst)
    strip = say(t('play.fixFirst'), undefined, () => setFixFirst(false));
  else if (replacedGame)
    strip = say(
      t('play.started', { level }),
      <button onClick={goBackToReplacedGame}>{t('play.goBack')}</button>
    );
  else if (sel.length === 1 && isWrong(board, solution, sel[0]))
    strip = say(
      t('play.wrong', { digit: board.values[sel[0]] }),
      <button onClick={clear}>{t('play.eraseIt')}</button>
    );
  else if (armed !== null)
    strip = say(
      t(notes ? 'play.noteTap' : 'play.placeTap', { digit: armed }),
      <button onClick={() => setArmed(null)}>{t('play.stop')}</button>
    );
  else if (sel.length > 1) strip = say(t('play.several', { n: sel.length }));
  else if (notes)
    strip = say(
      t(tipsDone.includes('drag') ? 'play.notesOn' : 'play.drag'),
      canFillNotes(game.difficulty) && (
        <button onClick={() => commit(fillNotes(board))}>
          {t('play.fillAll')}
        </button>
      )
    );
  else if (!tipsDone.includes('start'))
    strip = say(t('play.tapStart'), undefined, () => finishTip('start'));

  const locked = paused || solved;
  return (
    <div className="dk-game" data-notes={notes} onMouseDown={dropFocus}>
      <header className="dk-head">
        <button
          onClick={openHome}
          aria-label={t('play.home')}
          title={t('play.home')}
        >
          <House size={22} />
        </button>
        <p>
          <strong style={{ '--len': level.length } as CSSProperties}>
            {level}
          </strong>
          <span>{t('play.toGo', { n: toGo })}</span>
        </p>
        <div className="dk-clock">
          <button
            onClick={paused ? resumeGame : pauseGame}
            disabled={solved}
            aria-label={t(paused ? 'play.resume' : 'play.pause')}
            title={t(paused ? 'play.resume' : 'play.pause')}
          >
            {paused ? <Play size={22} /> : <Pause size={22} />}
          </button>
          <PlayTime game={game} />
        </div>
        <button
          onClick={() => showPanel(true)}
          aria-label={t('play.settings')}
          title={t('play.settings')}
        >
          <Settings size={22} />
        </button>
      </header>

      <div
        className="dk-board"
        role="grid"
        aria-label={t('play.board')}
        onPointerMove={drag}
      >
        {board.values.map((v, i) => (
          <div
            key={i}
            role="gridcell"
            data-cell={i}
            data-given={given[i]}
            data-sel={sel.includes(i)}
            data-peer={sel.length === 1 && related(sel[0], i)}
            data-same={focusDigit !== null && v === focusDigit}
            data-hint={shownHint(i)}
            data-flash={flash.includes(i)}
            data-wrong={!paused && isWrong(board, solution, i)}
            data-r={col(i) % 3 === 2 && col(i) < 8}
            data-b={row(i) % 3 === 2 && row(i) < 8}
            aria-selected={sel.includes(i)}
            aria-label={t('play.cell', {
              row: row(i) + 1,
              column: col(i) + 1,
              value: paused ? t('play.paused') : v || t('play.empty'),
            })}
            onPointerDown={e => {
              if (e.button > 0) return;
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                e.currentTarget.releasePointerCapture(e.pointerId);
              if (active) tapCell(i);
            }}
          >
            {paused ? null : v ? (
              v
            ) : (
              <span className="dk-notes">
                {DIGITS.map(d => (
                  <em key={d} data-same={isKey(i, d)} data-out={isOut(i, d)}>
                    {shownNotes(i).includes(d) ? d : ''}
                  </em>
                ))}
              </span>
            )}
          </div>
        ))}
        {paused && (
          <button className="dk-resume" onClick={resumeGame}>
            {t('play.resume')}
          </button>
        )}
      </div>

      <div className="dk-strip" aria-live="polite">
        {strip}
      </div>

      <section className="dk-dock" aria-label={t('play.controls')}>
        {hint ? (
          <div className="dk-tools dk-hinting">
            {/* For keyboard players: takes the focus of the Hint button */}
            <button autoFocus={hint.byKey} onClick={() => askHint()}>
              {t(hintAction())}
            </button>
            <button onClick={() => setHint(null)}>{t('play.dismiss')}</button>
          </div>
        ) : (
          <div className="dk-tools">
            <div
              className="dk-mode"
              role="group"
              aria-label={t('play.entryMode')}
            >
              <button
                disabled={locked}
                aria-pressed={!notes}
                onClick={() => setNotes(false)}
              >
                {t('play.digit')}
              </button>
              <button
                disabled={locked}
                aria-pressed={notes}
                onClick={() => setNotes(true)}
              >
                <Pencil size={15} /> {t('play.notes')}
              </button>
            </div>
            <button
              onClick={() => step(true)}
              disabled={locked || !game.past?.length}
            >
              <Undo2 size={20} />
              {t('play.undo')}
            </button>
            <button
              onClick={() => step(false)}
              disabled={locked || !game.future?.length}
            >
              <Redo2 size={20} />
              {t('play.redo')}
            </button>
            <button onClick={e => askHint(e.detail === 0)} disabled={locked}>
              <Lightbulb size={20} />
              {t('play.hint')}
            </button>
          </div>
        )}
        <div className="dk-pad">
          {DIGITS.map(d => (
            <button
              key={d}
              disabled={locked || left[d - 1] === 0}
              aria-pressed={armed === d}
              aria-label={`${d}, ${t('play.left', { n: left[d - 1] })}`}
              onClick={() => digit(d)}
            >
              <b>{d}</b>
              <small>{t('play.left', { n: left[d - 1] })}</small>
            </button>
          ))}
          <button onClick={clear} disabled={locked || !sel.length}>
            <Eraser size={24} />
            <small>{t('play.erase')}</small>
          </button>
        </div>
      </section>
    </div>
  );
}
