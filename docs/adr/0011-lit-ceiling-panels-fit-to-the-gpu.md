# Lit ceiling panels are fitted to the GPU by measuring, not by a GPU list

Every lit fragment pays for every visible rect light, and Level 1's Hallway has 20 ceiling panels. Lighting all 20 was too slow, so only the panels nearest the camera are lit. A strong PC can light many more than a phone, so the count is chosen per device.

- **Measure on the "ready" screen:** where the browser has the GPU timer (`EXT_disjoint_timer_query_webgl2`, mostly desktop Chrome and Edge), the game times its own frames while the Round waits for its first press. It tries 4, 6, 10, 14 and then every panel, and keeps the most whose median GPU time fits a 10 ms budget.
- **Without the timer** (Safari, many phones, some Firefox setups), mouse devices light 12 panels and touch devices 6.
- **Safety net:** if a Round then plays under 50 FPS (median frame over 3 s), the count halves, once, to no fewer than 4.
- **Kept for the session:** the result is reused by every later Round, so Retry doesn't measure again. A Round that starts before the measuring finishes keeps the best count so far for itself, and the next Round measures again.
- **The visible count only changes in one step:** each change recompiles every lit material (a short hitch), so it happens while measuring, on the one drop, or from #debug.

## Considered

- **`detect-gpu` (pmndrs):** the only maintained library that gives GPU tiers. It reads the GPU's name and looks it up in gfxbench scores. Rejected because:
  - its benchmark data is fetched at runtime from unpkg by default, and Poki blocks external requests, so it would have to be self-hosted in `public/` and re-copied on every upgrade;
  - Safari reports only "Apple GPU" and Firefox blurs the name, so tiers are guesses on many devices, and it's reported to rank an M1 Mac as a weak mobile GPU;
  - a benchmark score says nothing about this game's lights at this resolution.

  Its forks (`detect-gpu-js`, `grepp/detect-gpu`) work the same way.
- **Frame rate alone:** vsync caps every capable device at the same rate, so it can tell a device is too slow, not that it has room for more. It's kept only as the safety net.
- **A fixed count for everyone:** either wastes a strong PC or is too slow on phones.

## Consequences

- The ready screen may brighten in steps for about a second as more panels light, with a short hitch at each step.
- A Quality setting in the Options menu (ticket 12) can later override the measured count.
