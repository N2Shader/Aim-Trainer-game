# Mistakes log

## 2026-10-18
- `pnpm add -D typescript` resolved to TypeScript 7.0 (native Go port), which ships no JS compiler API, so `vue-tsc` cannot run on it. Fix: pin `typescript@~6.0.3`. Lesson: always pin TypeScript to a version supported by `vue-tsc` and check the installed major after `pnpm add`.

## 2026-10-22
- During `/init-repo` grilling I dumped 13 questions in one round, although `/init-repo` says "one question at a time". The user had to ask where the questions were. Lesson: in `/init-repo`, the command's one-question rule wins over the grilling skill's batch rounds. Ask one question per message.
- My orientation recommendation (landscape-first) was given before the Poki research came back, and Poki strongly advises portrait. Lesson: don't recommend on a question that depends on pending research; wait for it or flag the dependency.
- I asked grilling questions as plain text, so the user got no answer prompt and couldn't answer multi-choice questions with yes/no. Lesson: ask grilling questions with the AskUserQuestion tool, one per call, recommended option first.
- I wrote 19 ticket files with one big bash script of heredocs inside a shell function. It failed on quoting and wrote nothing. Lesson: create many markdown files with the Write tool (parallel calls), not long heredoc scripts.

## 2026-10-25
- I proposed "Targets Cleared out of the total (18 / 20)" for Results, and ADR 0005 asked "what happens to un-Cleared Targets the rail moves past". Both assumed the camera could move on with Targets still up. The point of the game is the opposite: every Target in a Section must be Cleared before the camera moves on. Lesson: when a rule says "shoot them all", check whether it's a gate before proposing partial-completion stats or open questions that contradict it.
- Ticket 20: I assumed `pointerup` always ends a press. With another mouse button held, releasing the primary only sends a `pointermove` (`buttons` changes), so the Machine gun kept firing. Code review caught it. Lesson: for hold-to-act input, also release when `event.buttons` loses the primary bit.
- Ticket 21: I named the No-shoot outcome under `registerHit` / `HitOutcome`, but the glossary says a Shot on a No-shoot Target is a Miss, not a Hit. Code review caught it. Lesson: before naming a function after a glossary term (Hit, Miss, Shot), check that every case it handles fits the term's definition.
- World JSON session: I edited `Engine.ts` with a Python `read_text`/`write_text` script on Windows. It wrote the file in cp1252, not UTF-8, so a `±` in a comment became an invalid byte. Lesson: use the Edit tool for source edits; if a script must write files, pass `encoding='utf-8'` explicitly.
- Results time left session: I rewrote `src/ui/format.ts` and `Results.vue` with `cat > file <<EOF`. That truncates the file first, so the running Vite dev server can catch it empty, and its HMR then serves a module with no exports ("does not provide an export named 'formatAccuracy'") until a full reload. Lesson: write or replace source files with the Write/Edit tools, which write in one step, never with `cat >` while a dev server may be watching.
- Ticket 22: "one Target per Spawn point until it's taken down" let an up No-shoot Target block Emergence, so in a tight stagger Section the player had to take a Miss and a Time penalty to move on. /verify caught it. Lesson: when a shared slot is freed only by a player action, check that Targets the player must not shoot can't hold it.
- Ticket 03: I let a Difficulty tune `resistanceMultiplier` per Target type, so a Difficulty could break the non-negotiable "Armored = 3× Standard Resistance" rule. Code review caught it. Lesson: when exposing a config knob for overrides, check it against the game rules in CLAUDE.md; tune shared ratios through their base value (`baseResistance`), never per type.

## 2026-10-26
- World design: changing the rail's shape (removing the flat top) moved the rail into Section 2's near-right wall (0.39 m, the test wants 1 m). Walls are authored in the Section's frame, so they don't follow a change in the rail's curvature. Caught by a scratch clearance check before handing over. Lesson: after any rail point edit, re-check every Section's wall clearance (the `Levels.test.ts` rule) before calling it done.
- World design: I set the blockout `overlap` default to 22 m but left its panel slider at max 10, so the slider couldn't show or reach the default. Found while adding the Look controls. Lesson: when changing a debug param's default, check its panel binding's min/max too.
- Pointer lock session: I first read `PointerLockControls.isLocked` inside its own `lock` / `unlock` listeners, but three fires those events before it flips `isLocked`, so the state would have been one step behind. Caught by reading the addon source before wiring it. Lesson: before trusting a library flag inside the library's own event, check the source for the order of "dispatch" and "set".

## 2026-10-27
- Pointer lock side limit: my first `limitPlayerTurn` re-placed the camera with `placeCamera`, which also writes `cameraLook`. During a glide `cameraLook` is the baseline for reading the mouse's turn, so each clamp would have erased the player's turn and the view would snap back. Caught on re-read before handing over. Lesson: when adding a second writer to camera state, check which reads use that state as a baseline; aim the camera without touching recorded state.
- Ticket 06: I documented `DamageDarkening` as the darkening "at the last damage step", but the step fraction is step / count, which tops out at (count − 1) / count, so Armored's last step is 60% darker, not 90%. The spec review caught it. Lesson: when a constant scales a fraction, check the fraction's real maximum before saying what the constant means.

## 2026-10-31
- Level 1 five stops: I moved the first Section from `at` 0 to 0.1 without checking how a Round starts. `createRound` placed the camera straight at the first Section, so the rail's start was skipped. The user caught it. Lesson: when a Level edit moves a Section's `at`, check where the Round's camera starts and ends (`Round.ts`), not only wall clearance.

## 2026-11-02
- Machine gun model: I swapped the glTF's PBR materials for `MeshBasicMaterial` and copied only the colour map, not `side`. All its materials are double-sided, so culled faces showed as see-through holes. The user caught it in a screenshot. Lesson: when replacing a loaded material, copy every draw setting (`side`, `transparent`, `opacity`, `alphaTest`) and check the glTF's `doubleSided` / `alphaMode` first.
- Gun render pass: I relied on `renderer.autoClear = false` to keep the world under the gun pass, but three's `WebGLBackground` force-clears whenever `scene.background` is a Color, whatever `autoClear` says. The second pass wiped the world; the user saw only the gun. Lesson: before a multi-pass render, check how the renderer's background step clears (read `WebGLBackground.render`), and use `setClearColor` instead of a Color background.

## 2026-11-03
- Muzzle flash: I deleted the replaced `MuzzleFlash.ts` with `git rm --cached` + `rm`, which staged the deletion in the user's index. The user commits manually. Lesson: delete files with plain `rm`; never run git commands that touch the index (`git rm`, `git add`) unless asked.
- Lower/raise session: I edited `CLAUDE.md` with Python `read_text`/`write_text` on Windows. `write_text` turned every `\n` into `\r\n`, so the LF file became CRLF. Caught by `file` before handing over. Lesson: use the Edit tool for doc edits too; if a script must write, pass `newline='\n'` (and `encoding='utf-8'`).
