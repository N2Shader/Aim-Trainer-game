# Vue 3 shell around a framework-agnostic three.js core

The stack is Vite + Vue 3 + TypeScript (strict, pinned to ~6.0 because `vue-tsc` can't run on TS 7), with pnpm as the package manager. three.js is used directly, not through Tres.js or another wrapper. The game logic lives in `src/core/` and never imports Vue. It exposes a typed event bus and a state snapshot, and Vue only renders menus and the HUD from that. State is kept in plain composables, not Pinia. There are no UI or CSS frameworks.

We chose this to keep the bundle small for Poki and to make the frame loop, pooling and disposal explicit. three.js and `core/` load in a lazy chunk when a Level starts.

## Consequences

- Every new dependency has to be justified. Where three.js's own `examples/jsm` modules or browser APIs (e.g. GLTFLoader, CatmullRomCurve3, Web Audio) cover a need, they're used instead of a package.
