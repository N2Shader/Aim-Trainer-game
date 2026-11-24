---
status: needs-triage
blocked-by: []
---
# Art budget and asset pipeline for the team

The asset compression tooling is still open (being explored).

## Done when
- A one-page brief for the art team in `docs/` gives per-Level and per-Target budgets (triangles, texture size, file size) that fit ≤5 MB initial and ≤8 MB total, plus export settings and naming.
- The compression tooling is chosen and recorded as an ADR.

## Comments

- 2026-11-13 (from ticket 13): the build measured 6.17 MB raw in total: gun glb 1.93 MB, Hallway glb 1.75 MB, JS 1.2 MB (~380 KB gzipped), Basis transcoder 0.58 MB, muzzle flash 0.24 MB, Impact mark png 0.35 MB. The game opens straight into a Round, so all of it loads on open and counts as initial, over the 5 MB guidance (raw or gzipped is unconfirmed). The budget must cover what loads on open, not only per-Level art.
