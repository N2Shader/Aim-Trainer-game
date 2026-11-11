# Portrait-first layout, both orientations playable

> **Amended by ADR 0009:** phones play in landscape only; a phone in portrait shows a "turn your phone sideways" prompt. Tablets and desktop keep both orientations.

Poki requires the game to work on desktop, mobile and tablet, and strongly advises portrait (see `docs/research/poki-requirements.md`). Rail shooters are usually landscape. We chose portrait-first instead: Camera rail framing, Spawn points and the HUD are designed for a tall viewport, and landscape or desktop simply shows more of the scene. The HUD stays clear of Poki's on-screen mobile button.

## Consequences

- Each Level's Spawn points and rail framing must fit a portrait view. The prototype's "widen the FOV on narrow screens" behaviour becomes the baseline, not a fallback.
- Input is pointer only (mouse, touch, pen).
