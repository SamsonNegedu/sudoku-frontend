# Coach: solver, hints, Learn and the after-game takeaway

Status: approved · Tracker: https://github.com/SamsonNegedu/sudoku-frontend/issues/2 · Updated: 2026-12-18

## Problem

Zdoku records every game but never helps the player get better.

- Statistics give totals and best times. They say how a player did, not what to learn next.
- Hints explain only the two simplest skills. On harder boards they point at the square with the fewest options and give no reason that leads to the digit.
- The app has video lessons for eight skills, but nothing connects them to the moment a player needs one, and watching is the only way to learn.
- Eight written guides exist in the code but are not shown. Of their 16 example boards only 2 are correct, and they are in English only.

## Solution

A hint always teaches the easiest step that works on the board in front of the player, whatever the level. After a game, the player sees one moment where they got stuck, on their own board, with the skill that opened it and its lesson one tap away. Learn replaces the video page: one lesson per skill, where the player sees it, tries it, and can watch a video.

## Skills covered

From easiest to hardest. "Easiest" in the criteria means first in this list.

1. Last place in a box, row or column (hidden single)
2. Last digit for a square (naked single)
3. Pointing pair, and its reverse, box-line
4. Naked pair
5. Hidden pair
6. Naked triple
7. Hidden triple
8. X-Wing
9. Skyscraper
10. XY-Wing
11. XYZ-Wing
12. Swordfish

## Acceptance criteria

Tickets cite these IDs; tests name them (for example `it('AC-3: ...')`). Never renumber.

**Solver**

- **AC-1**: Given a board with no mistakes, when the next step is asked for, then the answer names the easiest skill that works, the squares that show it, and the digit it places or the possibilities it removes.
- **AC-2**: Given any puzzle the app makes, when the solver's steps are applied from start to finish, then no step ever contradicts the solution.
- **AC-3**: Given a board that none of the skills can open, when the next step is asked for, then the answer says so instead of naming a skill.
- **AC-4**: Given any board at any level, when a hint is asked for, then it appears within 100 ms with 4x CPU slowdown.

**Hints**

- **AC-5**: Given a step that places a digit, when the player asks for a hint, then it shows where to look, then why, then places the digit, as today.
- **AC-6**: Given a step that only removes possibilities, when the player asks for a hint, then it shows where to look, then names the skill and why it works with its squares marked, and the last step removes those possibilities from the notes as one undoable action.
- **AC-7**: Given squares without notes, when a hint removes possibilities from them, then those squares first get their possible digits, in the same undoable action.
- **AC-8**: Given a board that none of the skills can open, when the player asks for a hint, then it says that this spot needs more than the skills it teaches and offers to place one digit.
- **AC-9**: Given a hint that names a skill, then a link to that skill's lesson is shown; coming back returns to the same game and the same hint.

**After a game**

- **AC-10**: Given a solved game with a stuck moment, when the solved screen shows, then it has one takeaway: the time spent, the name of the skill that was available, and Show me.
- **AC-11**: Given a solved game, then a stuck moment is the longest pause before a correct digit, or before crossing out possibilities (several in a row at one skill are one pause), that lasted at least 30 seconds and at least three times the player's usual pause in that game. A spot where the player took a hint also counts. Time while paused or in the background does not count, and a pause over 5 minutes is ignored.
- **AC-12**: Given a solved game without a stuck moment, when the solved screen shows, then it has no takeaway and no invented praise.
- **AC-13**: Given a takeaway, when the player chooses Show me, then their board appears exactly as it was at that moment, with the skill's squares marked and the reason in one or two short sentences, and a link to the skill's lesson.
- **AC-14**: Given a takeaway, then it says what was available on the board, never what the player does not know.
- **AC-15**: Given any solved game, then New game stays one tap away and the takeaway never has to be answered or closed.

**Learn**

- **AC-19**: Given the start screen, when the player opens Learn, then every skill is listed from easiest to hardest, each with one plain sentence on what it does.
- **AC-20**: Given a lesson, when it opens, then it shows a real board with the skill's squares marked and explains the move in one or two short sentences.
- **AC-21**: Given a lesson, when the player chooses Try it, then they make the move themselves on a board; a right move is confirmed, and a wrong one says why it does not work and lets them try again.
- **AC-22**: Given a lesson, then it has at least three different boards to try, and the player can leave at any point.
- **AC-23**: Given any lesson board, then it has exactly one solution, and the solver finds the taught skill as the easiest next step on it. A board may start with notes that easier steps have already crossed out.
- **AC-24**: Given a skill with a video, then the video is offered after the example and is never needed to finish the lesson. Links to the current video pages keep working.
- **AC-25**: Given any of the five languages, then every lesson's text is in that language.
- **AC-26**: Given practice in a lesson, then the unfinished game and the statistics stay as they were.

**Levels**

- **AC-27**: Given a new game, then its puzzle has exactly one solution and every step to it can be explained by a hint, without guessing.
- **AC-28**: Given a level, then its puzzles cannot be solved without that level's skills and need nothing harder: Beginner only the last place in a box; Intermediate the last place in a row or column or the last digit for a square; Advanced a pointing pair or box-line; Expert a pair or triple; Master an X-Wing, Skyscraper or XY-Wing; Grandmaster an XYZ-Wing or Swordfish. Expert, Master and Grandmaster each mix their skills.
- **AC-29**: Given a level already played, when a new game starts, then it opens without a wait, also offline, and does not look like an earlier one.

**Statistics**

- **AC-30**: Given solved games with timing, then Statistics lists every skill the player met in the last 10 of them, easiest first, each with the usual time to the next step (from three stops on) and the number of long stops as defined in AC-11, and each opens its lesson. Skills not met yet are shown as empty squares.
- **AC-31**: Given a skill with at least two long stops, then Statistics suggests the lesson of the skill at which the largest share of stops was long; otherwise it suggests nothing.
- **AC-32**: Given only games from before timing was kept, then Statistics says how to fill this part instead of showing it empty.

**Everywhere**

- **AC-16**: Given any language, text size, colour or screen size the app supports, then hints, lessons and takeaways are fully readable and cover neither the board nor the pad.
- **AC-17**: Given no connection, then hints, takeaways and lessons work; only the video needs one. Nothing about a game leaves the device.
- **AC-18**: Given a game or statistics saved before this change, when the app opens, then both are kept; a game without the needed timing simply has no takeaway.

## User stories

1. As a stuck player, I want a hint that explains a real next step on any level, so that I can use it again on my own.
2. As a learner, I want to see the one moment that slowed me down, so that I know what to work on.
3. As a beginner, I want to try a skill on a small, clear example, so that I recognise it in a real game.
4. As a relaxed player, I want to ignore all of this, so that a finished game still feels finished.

## Decisions

- One pure solver module owns the skills: board in, next step out. Hints and takeaways both read from it. It is written new; the old, unused hint code is removed with it.
- Lesson boards come from real puzzles the solver has picked out, stored with the app. None of the old example boards are reused. Useful parts of the old text are shortened and translated; the old guides are then removed.
- Build order: solver, hints, Learn, then the takeaway. Links to a lesson appear once Learn exists.
- Puzzles are found and graded ahead of time by a script that uses the app's own solver, 100 per level. The app picks one and changes its digits, rows and columns, which keeps it exactly as hard. This replaces the puzzle library and the web worker.
- The solver works from the digits on the board, not from the player's notes, which may be missing or wrong.
- Each correct digit stores how long the player thought before it. That is enough to rebuild the board at that moment and needs no extra copies of it.
- The stuck moment is judged when the game ends, not while playing, so play is never interrupted.
- The limits in AC-11 (30 seconds, three times, 5 minutes) are first guesses, kept in one place so they can be tuned.

## Testing

- Solver module (Vitest): one known board per skill, plus a run over puzzles made at every level for AC-2.
- Lesson boards (Vitest): every stored board is checked against AC-23, so a wrong one fails the tests.
- Takeaway choice (Vitest): a game history in, a moment or nothing out.
- Running app (browser): hints, lessons, the solved screen and Show me at the screen sizes and languages the app supports.

## Out of scope

Suggestions to change level, practice made from the player's own games, skills beyond Swordfish, new videos, accounts and sync.

## Coverage

Filled in by `implement-loop` when the project's tickets are done.

| AC | Delivered by | Proven by |
| --- | --- | --- |
| 1-3 | `src/game/solver.ts` | `solver.test.ts` |
| 4 | `src/game/solver.ts` | measured in the browser |
| 5-8 | `PlayScreen.tsx`, `StepText.tsx` | `solver.test.ts`, `PlayScreen.test.tsx` |
| 9 | `PlayScreen.tsx`, `gameStore.ts` | `PlayScreen.test.tsx`, browser |
| 10-15, 18 | `src/game/takeaway.ts`, `PlayScreen.tsx` | `takeaway.test.ts`, `PlayScreen.test.tsx` |
| 16, 17 | all of the above | browser, at every size and language |
| 19-26 | `LearnPage.tsx`, `scripts/build-lessons.ts` | `LearnPage.test.tsx` |
| 30-32 | `src/game/skillTimes.ts`, `AnalyticsPage.tsx` | `skillTimes.test.ts`, `AnalyticsPage.test.tsx` |
| 27-29 | `src/game/grade.ts`, `scripts/build-puzzles.ts` | `puzzle.test.ts`, browser |
