# Training Day v1: spec

Synthesised from the `/init-repo` grilling of 2026-10-22. Terms follow `GLOSSARY.md`; decisions with lasting weight are in `docs/adr/`; Poki facts are in `docs/research/poki-requirements.md`.

## Problem and players

A non-violent, target-only rail shooter for Poki's casual audience (kids included), on desktop, mobile and tablet. The player Clears every Target in each Section of a Level, Section by Section, before the Timer runs out. The prototype proved the shooting core; v1 turns it into a full game that can be submitted to Poki.

## Priority

Mechanics come first: shooting feel, Targets and the Round. Audio, art polish, UI styling and everything else come second. When priorities clash the mechanic wins, and mechanic tickets are built before presentation tickets.

## Done means

The full game, submitted to Poki:

- 3 Levels × 3 Difficulties (Easy, Medium, Hard), each Level with its own route, layout, Target mix, look and Level mechanic.
- Camera rail, Poki SDK, audio, styled menus/HUD and the v1 accessibility options.
- Built in two milestones:
  - **M1:** Level 1 complete end to end.
  - **M2:** Levels 2 and 3 added as config, art and their Level mechanic.
- Submit once all three Levels are in.

## Non-goals

- Online features: leaderboards, accounts, our own cloud saves, multiplayer.
- Meta-progression: upgrades, shop, currency, rewarded ads.
- More than one weapon: no weapon switching, pickups, upgrades or alternate fire (ADR 0004).
- Story, characters, voice-over.
- Gamepad or keyboard aiming.
- Localization (English only, minimal text).
- Any ads or analytics other than Poki's.
- Accessibility options beyond Reduced motion and Aim assist (no Target size, Game speed or High contrast in v1).

## Platform

- **Platform:** web on Poki, a Vite SPA (ADR 0003).
- **Layout:** portrait-first, both orientations playable on tablets and desktop (ADR 0001); phones play in landscape only and show a "turn your phone sideways" prompt in portrait (ADR 0009).
- **Input:** pointer only (mouse, touch, pen).
- **Saves:** localStorage, no accounts. Poki syncs it for logged-in players.
- **Size budget:** ≤5 MB initial, ≤8 MB total (Poki guidance). three.js and `core/` stay in the lazy chunk.
- **Art:** glTF made by the team in Blender, loaded per Level, meshopt meshes, KTX2/WebP textures (ADR 0002). Code uses placeholder shapes until a model arrives.

## Rules

### Rounds and flow

- **Timer:** a Round counts down from the Level's time limit (60 s today) and ends at zero. On touch devices every Level gets 10 s more (ADR 0009).
- **Opening:** the game always opens straight into a Round, never on level select (Poki: get into play fast). A first-time player (no save data) gets Level 1 on Easy; a returning player gets the Level and Difficulty they last played.
- **Ready:** a Round waits for the player's first press ("Click or tap when ready to begin"), and that press never fires (ADR 0008).
- **Unlocks:** Levels are Unlocked in order. Level 1 always is; the next opens, with all its Difficulties, when every Section of the one before is Cleared on any Difficulty (ADR 0010). No stars.
- **Results:** shows Score (with the Time bonus as its own line), Accuracy and Best score, and any Level the Round Unlocked, and offers:
  - Retry (same Level and Difficulty)
  - Try Harder (next Difficulty; hidden on Hard)
  - Levels (level select)
- **Ads:** a Poki `commercialBreak` may run before the next Round.
- **Pause:** with a mouse, leaving pointer lock (Esc or a tab switch) pauses the Round until the next press (ADR 0008). It also pauses when the tab is hidden or an ad plays. Options are reachable from menus only.

### Weapon

- **One weapon:** a futuristic, fully automatic Machine gun (ADR 0004). Holding fire shoots continuously at its fire rate; every round fired is a Shot.
- **Tuning:** fire rate, Magazine size and reload delay are config. Difficulties may tune them; the weapon never changes.

### Targets

- **Spawning:** Targets emerge from Spawn points on the Level's walls and stay until Cleared. They never disappear on their own; there is no Lifetime (ADR 0005).
- **Sections:** a Level is a sequence of Sections along the Camera rail, each with a fixed set of Targets. All Targets in a Section must be Cleared before the camera moves to the next Section. This gate is the point of the game.
- **Camera:** a rail shooter, not a roller-coaster shooter. Each Section has one authored view (its Look) that shows all its Targets, and the rail turns the camera to face it on arrival. The player never moves the camera. With a mouse they turn the view freely under pointer lock (up to 45° to either side of the Look) and shoot at the screen centre (ADR 0008); on touch a drag turns the view the same way and a Fire button shoots at the screen centre (ADR 0009). The camera moves to the next Section only when the current one is Cleared.
- **Goal:** Clear every Section before the Timer runs out. If the Timer runs out mid-Section, the Round ends there.
- **Resistance:** the number of Hits a Target takes before it's Cleared, set per Target type and tuned against the fire rate.
- **Types:** Standard, Moving, Bonus, Armored, No-shoot. Only the Moving type moves. Types always differ by shape and colour together.
- **Armored:** 3× the Resistance of a Standard Target. Every Hit counts for Accuracy and shows a damage step. Points come only on the clearing Hit.
- **Bonus:** small and worth many points. It's no longer short-lived.
- **No-shoot:** hitting it gives a Time penalty set per Difficulty (e.g. Easy 5 s, Medium 5 s, Hard 10 s). The Shot counts as a Miss. Score never goes down. It stays up until a Shot lands on it, then leaves, so a burst through it costs one Time penalty. It is never Cleared and doesn't block its Section.

### Scoring

- **Points:** flat per Target type (config tuning). No streak or combo multiplier.
- **Time bonus:** clearing every Section before the Timer runs out adds points per second left (rate in Level config), touch +10 s included; it counts toward the Best score (ADR 0010).
- **Accuracy:** Hits ÷ Shots. Dry fire is not a Shot.
- **Best score:** kept per Level × Difficulty (9 total). Aim assist doesn't affect it.

### Ammo by Difficulty

| Difficulty | Magazine | Reload |
|---|---|---|
| Easy | none (unlimited) | — |
| Medium | yes | automatic after a short delay; on desktop, R or right-click can start one early |
| Hard | yes | manual: a large HUD Reload button in a bottom corner, or R or right-click on desktop |

- Pressing the Reload button is never a Shot.
- Firing while empty or reloading is a Dry fire: an empty click, and the Reload button pulses on Hard.

### Level mechanics

- **Level 1, Outdoor range:** none. It teaches the Target types.
- **Level 2:** Speed. Faster Target emergence and faster moves between Sections.
- **Level 3:** Low light. A dark scene where Targets are readable in moving spotlights. It's the same on every Difficulty. This is a known, accepted accessibility gap for low-vision players, and a mobile performance risk.
- Mechanics are code; each Level switches its mechanic on in config, so adding a Level stays config-only.

### Accessibility options

- **Reduced motion:** no camera sway or shake, and a gentler Camera rail. Defaults to the OS `prefers-reduced-motion` setting.
- **Aim assist:** a small snap radius around Targets, applied to each Shot of a burst.

### Audio

- **Effects:** Machine gun fire (built for sustained fire), Hit, Clear, Miss, No-shoot, Dry fire, Reload, Round start and end.
- **Music:** one loop.
- **Controls:** separate music and effects volume, plus mute.
- **Ads:** audio is muted during Poki ads.
- **Implementation:** plain Web Audio, about 1 MB of audio in total.

### UI

A clean sci-fi HUD:

- dark translucent panels and one accent colour
- big touch-friendly buttons
- snappy motion (≤200 ms) that respects Reduced motion
- the HUD stays clear of Poki's mobile button

Reference games and sites: pending from the user.

## Open questions

- **Camera rail motion (Q4):** settled as Section to Section (ADR 0005). One Look per Section, which the player turns from with the mouse or a drag (ADR 0008, 0009). The move between Sections is a glide with a speed and easing per Level (ADR 0006). The number of Sections is per Level; Level 1 has 5. The Timer keeps running during Travel (user's decision), so travel speed and the distance between Sections count against it.
- **Round length:** open, against Poki's playtime target (>3 min average, ≥25% of plays over 3 min). The user will ask Poki; until then Level 1 stays at 60 s (70 s on touch). ADR 0010.
- **Within a Section:** settled, ADR 0006. Each Section sets `stagger` or `all`; the order is random, each Target at a random free Spawn point.
- **Finishing early:** settled, ADR 0010: a Time bonus per second left.
- **No-shoot under automatic fire:** settled by the user: the first Shot that lands on a No-shoot Target makes it leave, so a burst costs one Time penalty.
- **Progression (Q5):** settled, ADR 0010: Levels unlock in order, no stars.
- **Level 2's Speed:** the rule and its numbers are decided in ticket 17.
- **Asset compression tooling:** gltf-transform script, Blender exporter only, or ad hoc. Still being explored.
- **UI references:** pending from the user.
- **Spikes before the related tickets:**
  - Touch aiming: settled, ADR 0009. A drag turns the view, a Fire button shoots at the screen centre, Reload bottom left, phones in landscape only.
  - Low light on mobile: frame rate and readability on a low-end phone.

## Tickets

One file per ticket in this folder (`NN-<slug>.md`), with `status` and `blocked-by` in the front matter.

Build order follows the Priority rule: mechanic tickets (01, 03, 05–08, 20, 21) come before presentation tickets (11, 13–16).
