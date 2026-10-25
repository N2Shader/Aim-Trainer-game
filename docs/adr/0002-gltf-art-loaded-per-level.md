# glTF art for everything, loaded per Level

The prototype had no assets. For v1, all environment and Target art is glTF made by the team in Blender. We rejected procedural three.js geometry, which is smaller but looks generic. Poki asks for at most 5 MB initial and 8 MB total (`docs/research/poki-requirements.md`), so each Level loads only its own models when it starts, behind a short loading screen. The shared Target models load with Level 1. Meshes are meshopt-compressed and textures are KTX2 or WebP.

## Consequences

- Code uses placeholder shapes until a model arrives, so art never blocks gameplay work.
- The team needs an art budget per Level: triangles, texture size and file size.
- The CLAUDE.md "no assets" rule is replaced by this budget.
