# No Reduced motion or Aim assist in v1; Options holds volume and mute

The v1 spec planned two accessibility options for the Options menu (ticket 12): Reduced motion (a gentler Camera rail, no camera sway or shake, defaulting to the OS `prefers-reduced-motion`) and Aim assist (a small snap radius around Targets for each Shot). The user dropped both when ticket 12 was built (2026-11-13): the game doesn't support Reduced motion, and Aim assist isn't wanted.

- **Options menu:** music volume, effects volume and mute, reached from Level select and Results, never mid-Round. They're kept in the save and apply at once, to the music playing over the menus too.
- **Reduced motion is gone, not just hidden:** the one thing it did before, Targets appearing in place when the OS asked for reduced motion, is removed. Targets always rise out of their wall.
- **Shots go exactly where the player aims:** nothing bends a Shot onto a Target.

## Consequences

- The spec's Accessibility options and the Best score's "Aim assist doesn't affect it" are gone; the Non-goals now list both options.
- ADR 0008's and 0009's notes on Aim assist (ticket 12) no longer apply.
- Ticket 16's "motion respects Reduced motion" has no game setting to follow. The Reload button's pulse still swaps its movement for a plain cue under the OS `prefers-reduced-motion` (CSS only).
