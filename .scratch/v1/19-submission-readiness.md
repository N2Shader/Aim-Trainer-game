---
status: blocked
blocked-by: [10, 12, 16, 17, 18]
---
# Poki submission readiness

## Done when
- The build fits ≤5 MB initial and ≤8 MB total.
- Every item in `docs/research/poki-requirements.md` is checked, including unconfirmed points (resolved or accepted).
- The game is played through on desktop, a phone in landscape (with the rotate prompt checked in portrait, ADR 0009), and a tablet in both orientations.
- The HUD, the Fire button and the Reload button stay clear of Poki's on-screen mobile button (moved here from ticket 09). Where Poki puts that button is still unknown: find out from Poki's docs or Poki, then move anything that overlaps it.
- `/audit-all` has run, and the game is submitted to Poki.
