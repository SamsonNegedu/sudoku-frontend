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
import { Link } from '@tanstack/react-router';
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
import { lessonFor } from '../../game/lessons';
import type { Skill } from '../../game/solver';
import { applyHint, findHint } from '../../game/solver';
import { findTakeaway } from '../../game/takeaway';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySettings } from '../../stores/playSettingsStore';
import type { GameState } from '../../types';
import { PlayTime } from './PlayTime';
import { Square } from './Square';
import { StepText } from './StepText';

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

const stopText = (hinted: boolean, showTime: boolean) =>
  (hinted ? 'play.tookHint' : 'play.longestStop') + (showTime ? '' : 'Plain');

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
    openHint: hint,
    showHint: setHint,
  } = useGameStore();
  const { tipsDone, finishTip, panelOpen, showPanel, showTime } =
    usePlaySettings();
  const [sel, setSel] = useState<number[]>([]);
  const [armed, setArmed] = useState<number | null>(null);
  const [notes, setNotes] = useState(false);
  /** On a solved board: shows the moment of the takeaway again. */
  const [looking, setLooking] = useState(false);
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
  const takeaway = useMemo(() => findTakeaway(game), [game]);
  const review = looking ? takeaway : null;
  const shown = review?.board ?? board;
  /** What is marked on the board: an open hint, or the takeaway. */
  const marks = review ? { data: review.hint, step: 2 } : hint;

  // Back from the lesson of an open hint: play goes on where it stopped
  useEffect(() => {
    if (useGameStore.getState().openHint) resumeGame();
  }, [resumeGame]);

  const commit = useCallback(
    (next: Board, hinted = false) => {
      setHint(null);
      setFixFirst(false);
      save(next, hinted);
      const done = completedCells(board, next, solution);
      if (done.length) setFlash(done);
    },
    [board, save, setHint, solution]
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
    [redo, setHint, undo]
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
    // Let go outside the window, where no pointerup arrives
    if (!e.buttons) dragging.current = false;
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
  }, [active, clear, digit, setHint, step]);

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
    if (!marks) return undefined;
    const { area, cells, removes } = marks.data;
    if (marks.step === 2 && cells.includes(i)) return 'cell';
    if (marks.step === 2 && removes.some(r => r.cell === i)) return 'out';
    return area.includes(i) ? 'area' : 'dim';
  };
  /** The notes in a square. A hint shows the true ones where it needs them. */
  const shownNotes = (i: number) =>
    (marks?.step === 2 && marks.data.options.get(i)) || shown.notes[i];
  const isOut = (cell: number, d: number) =>
    marks?.step === 2 &&
    marks.data.removes.some(r => r.cell === cell && r.digit === d);
  const isKey = (cell: number, d: number) =>
    marks?.step === 2
      ? marks.data.cells.includes(cell) && marks.data.digits.includes(d)
      : d === focusDigit;
  const newGame = (main = false) => (
    <button
      className={main ? 'dk-main' : undefined}
      disabled={isGeneratingPuzzle}
      onClick={() => startNewGame(game.difficulty)}
    >
      {t('play.newGame')}
    </button>
  );
  const lessonLink = (skill: Skill, main = false) => (
    <Link
      className={main ? 'dk-main' : undefined}
      to="/learn/$skill"
      params={{ skill: lessonFor(skill) }}
      search={{ back: 'game' }}
    >
      {t('learn.lesson')}
    </Link>
  );
  const closeButton = (close: () => void) => (
    <button
      className="dk-shut"
      onClick={close}
      aria-label={t('play.dismiss')}
      title={t('play.dismiss')}
    >
      <X size={22} />
    </button>
  );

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
  else if (solved && !review)
    strip = say(
      showTime
        ? t('play.solved', { time: clock(elapsed(game)) })
        : t('play.solvedPlain'),
      newGame(true)
    );
  else if (marks)
    strip = (
      <>
        <Lightbulb size={24} aria-hidden="true" />
        <p>
          <StepText {...marks.data} where={marks.step === 1} />
        </p>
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
  // A paused board is blank: even a tint would tell where the digits are
  const marked = !review && !paused;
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
        <div className="dk-clock" data-bare={!showTime}>
          <button
            onClick={paused ? resumeGame : pauseGame}
            disabled={solved}
            aria-label={t(paused ? 'play.resume' : 'play.pause')}
            title={t(paused ? 'play.resume' : 'play.pause')}
          >
            {paused ? <Play size={22} /> : <Pause size={22} />}
          </button>
          {showTime && <PlayTime game={game} />}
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
        {shown.values.map((v, i) => (
          <Square
            key={i}
            i={i}
            value={v}
            given={given[i]}
            notes={shownNotes(i)}
            hidden={paused}
            isKey={d => isKey(i, d)}
            isOut={d => isOut(i, d)}
            data-sel={marked && sel.includes(i)}
            data-peer={marked && sel.length === 1 && related(sel[0], i)}
            data-same={marked && focusDigit !== null && v === focusDigit}
            data-hint={paused ? undefined : shownHint(i)}
            data-flash={!paused && flash.includes(i)}
            data-wrong={!paused && isWrong(shown, solution, i)}
            aria-selected={!paused && sel.includes(i)}
            onPointerDown={e => {
              if (e.button > 0) return;
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                e.currentTarget.releasePointerCapture(e.pointerId);
              if (active) tapCell(i);
            }}
          />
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

      {takeaway && (
        <section className="dk-dock dk-after">
          {review ? (
            <div className="dk-tools dk-hinting">
              {lessonLink(review.hint.skill, true)}
              {newGame()}
              {closeButton(() => setLooking(false))}
            </div>
          ) : (
            <>
              <p className="dk-say">
                {t(stopText(takeaway.hinted, showTime), {
                  time: clock(takeaway.ms),
                  skill: t(`play.skill.${takeaway.hint.skill}`),
                })}
              </p>
              <div className="dk-tools dk-hinting">
                <button onClick={() => setLooking(true)}>
                  {t('learn.showMe')}
                </button>
              </div>
            </>
          )}
        </section>
      )}
      {!takeaway && (
        <section className="dk-dock" aria-label={t('play.controls')}>
          {hint && !locked ? (
            <div className="dk-tools dk-hinting">
              {/* For keyboard players: takes the focus of the Hint button */}
              <button
                className="dk-main"
                autoFocus={hint.byKey}
                onClick={() => askHint()}
              >
                {t(hintAction())}
              </button>
              {hint.step === 2 &&
                hint.data.skill &&
                lessonLink(hint.data.skill)}
              {closeButton(() => setHint(null))}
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
      )}
    </div>
  );
}
