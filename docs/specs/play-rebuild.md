# Play rebuild

Status: approved · Tracker: see the GitHub issue `Spec: play-rebuild` · Updated: 2026-12-18

## Problem

Playing Zdoku fights the player on every device. Observed in the running app at `2a6601b`:

- The number pad starts below the fold on desktop (1440x900) and tablet landscape (1180x820). Phone landscape (844x390) shows barely two rows of the board.
- Digit keys are 36px wide on phones, and keys 1 and 9 are cut off at 360px. The install prompt covers the space under the pad.
- Space does nothing after clicking a cell: the cell and the page both handle the key, so note mode toggles twice.
- Notes cannot be undone, redo is an empty stub, and selecting a cell copies all 81 cells.
- The first load is 206 KB of JS and 95 KB of CSS, gzipped.

## Solution

The board and everything needed to play fit on one screen on phone, tablet and desktop. Each device gets the controls its players expect, and all of them follow the same rules. The puzzle engine, saved games, analytics data and the five languages stay.

## Acceptance criteria

Tickets cite these IDs; tests name them (for example `it('AC-3: ...')`). Never renumber.

- **AC-1**: Given a game in progress, when the viewport is 360x640, 390x844, 844x390, 820x1180, 1180x820 or 1440x900, then the board, digits and actions are all fully visible without scrolling.
- **AC-2**: Given a phone in portrait, when a game is open, then the board is above a 5x2 pad (1 to 9 and erase), and every pad and action target is at least 44x44px.
- **AC-3**: Given a tablet or phone in landscape, when a game is open, then the pad sits beside the board (an upright tablet has it below, like a phone); choosing left- or right-handed moves it to that side, and the choice survives a reload.
- **AC-4**: Given a desktop, when a game is open, then the board has a side panel, a whole game can be completed with the keyboard alone, and each key press acts exactly once wherever focus is on the play screen.
- **AC-5**: Given a selected cell, when a digit is tapped, then it is placed there. Given no selected cell, when a digit is tapped, then it is armed, and each empty cell tapped next receives it until it is disarmed.
- **AC-6**: Given a game in progress, when the player drags across cells (touch, pen or mouse) or uses Shift+arrows, then those cells are selected together, and a digit adds that note to every empty one.
- **AC-7**: Given any device, when a game is open, then a notes toggle is visible and shows its state; on a keyboard, Space toggles it and Shift+digit enters one note without changing it.
- **AC-8**: Given any digit, note, erase or multi-cell note action, when the player undoes it, then the board returns to exactly its state before that action in one step; redo reapplies it in one step.
- **AC-9**: Given a game in progress, when the pad is shown, then each digit shows how many are left to place, and a digit with none left is disabled.
- **AC-10**: Given a game in progress, when a hint, error or install prompt appears, then it covers neither the board nor the pad. When the game is paused, then the board's digits are hidden.
- **AC-11**: Given the light or dark theme, then text and controls meet WCAG AA contrast and a wrong digit is marked by more than colour; given reduced motion is requested, then nothing animates movement.
- **AC-12**: Given 4x CPU slowdown, when a cell or digit is tapped or keyed, then the result is painted within 50 ms; while a puzzle is generated, the page keeps responding to input.
- **AC-13**: Given an empty cache, when `/game` first loads, then it transfers at most 130 KB of JS and 20 KB of CSS, gzipped. Given one earlier visit, when the device is offline, then `/game` opens and a new game can be played.
- **AC-14**: Given a game in progress, analytics history and a theme saved by the previous version, when the new version first opens, then all three are kept and the game can be continued.
- **AC-15**: Given an unfinished saved game, when the app opens, then one tap continues it. Given none, then one tap on Play starts the puzzle shown on the board, at the last level played, or Beginner on a first visit.
- **AC-16**: Given a game in progress, when the player asks for a hint, then the first step shows where to look, the second says why, and only the third places the digit; the player can stop after any step. While a hint is open, its two buttons replace the other actions.
- **AC-17**: Given any theme, then amber is used only for notes mode (on the controls and the selected cells), red only for mistakes, and green only for a brief mark when a row, column or box is completed; the player's digits look different from the given ones.
- **AC-18**: Given a game on Advanced or harder, when the player chooses to fill in notes, then every empty cell gets all its possible digits as one undoable action (easier levels do not offer it, since it would all but solve them); on any level, placing a digit removes it from the notes in its row, column and box.
- **AC-19**: Given the settings, when the player picks colours by level (the default) or one of at least three fixed colour themes, in light or dark, then it applies at once and survives a reload.
- **AC-20**: Given a control the player has not used, when a tip is useful, then one short tip appears outside the board and pad; once used or dismissed, it does not return.

- **AC-21**: Given no game on screen, when the app opens, then the start screen always shows a board (the unfinished game, or a fresh puzzle) and all six levels, each one tap away.
- **AC-22**: Given the settings, when the player picks Normal, Large or Extra large text, then every screen grows at once, nothing is cut off in any language, and the choice survives a reload.
- **AC-23**: Given an unfinished game, when the player starts another by mistake, then Go back restores the first one until the first move in the new one, also after a reload, and statistics are unaffected.
- **AC-24**: Given any level, when a puzzle is made, then it has exactly one solution.
- **AC-25**: Given the statistics or video screens, then they use the same header, colours, text sizes and settings as the game; statistics show a sudoku board on which every solved puzzle fills one square in its level's colour, also before the first game.
- **AC-26**: Given colours by level, when a level is opened, then its table has the colour of the tile that was tapped, and Play or Continue already shows that colour.
- **AC-27**: Given a game in progress, then its playing time stands beside the pause button, as prominent as the level's name, and counts up each second; while the game is paused or the app is in the background, it stands still.
- **AC-28**: Given the settings, when the player hides the clock, then neither the game nor the message after it shows a time, the pause button stays, and the choice survives a reload.

## User stories

1. As a phone player, I want every control in thumb reach, so that I can play one-handed.
2. As a tablet player, I want the pad beside my dominant hand, so that my arm does not cover the board.
3. As a desktop player, I want to play without leaving the keyboard, so that I can play fast.
4. As a careful solver, I want to note several cells at once and undo anything, so that I can explore safely.
5. As a returning player, I want my game and history kept, so that the update costs me nothing.
6. As a new player, I want to start in one tap and learn as I play, so that I never need a tutorial.
7. As a stuck player, I want a hint that teaches before it tells, so that I still solve it myself.

## Decisions

- One pure game module owns the rules: it takes a game and a command (place, note, erase, undo, redo) and returns the new game. Touch, pen, mouse and keyboard are adapters that send the same commands.
- Selection, armed digit and note mode are view state, kept out of the saved board.
- Layout responds to available space, not device names.
- One set of design tokens drives colour, size and motion. One component library remains; the Radix Themes and Tailwind overlap goes.
- Puzzles are stored with the app, graded by the solver (see `coach.md`). Analytics and videos load only when opened.
- The current storage keys stay; older saves are migrated when read.
- Visual direction: the Dock look, chosen from three prototypes. One control panel holds a Digit/Notes switch, the actions and the keys. Each key shows its remaining count as a number, and erase is labelled.
- Colour carries meaning, so digits do not each get their own colour. The left- or right-handed choice lives in settings.

## Testing

- Game module (Vitest): commands in, game out. Covers the rules in AC-5 to AC-9 and the migration in AC-14, using saves captured from the previous version.
- Running app (Playwright, a new dev dependency): layout, input, offline, size and speed, at the six viewports in AC-1.
- By hand: feel on a real iPhone, iPad and Android device.
- Prior art: one store test, `analyticsStore.test.ts`, which does not pass today.

## Out of scope

Accounts, sync, leaderboards, daily puzzles, native apps, new puzzle types, handwriting input.

## Coverage

Filled in by `implement-loop` when the project's tickets are done.

| AC | Delivered by | Proven by |
| --- | --- | --- |
