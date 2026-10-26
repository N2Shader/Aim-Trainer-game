# Level JSON drives the world: SVG-sketched rail, glide between Sections, random Spawn points

Each Level is now a JSON file (`src/levels/<level>.json`), validated in the editor by `src/levels/level.schema.json`. It is the source of truth for how the Level's world behaves:

- the Camera rail points
- the travel speed and easing between Sections
- the Target types
- the Sections, each with its stop on the rail (`at`), its Emergence (`stagger` or `all`), its Target count per type, and its walls

The Level 1 rail comes from the user's SVG sketch, read as a top-down plan: SVG x → world x, SVG y → world z, 1 px = 10 cm, centred on the origin, camera height 1.7 m. It is a centripetal Catmull-Rom curve through points sampled from the SVG's beziers. Positions on the rail are progress 0..1 by distance, so a Section's `at` keeps its meaning when the points are edited. The camera always looks forward along the rail; `lookAt` is reserved for later. When a Section is Cleared, the camera glides to the next one. After the last Section it glides to the end of the rail, and the Round ends.

Spawn points are no longer authored one by one. Every wall gets Spawn points spaced one Target apart behind its top edge. Each emergence takes a random free one, and Targets emerge in a random order. Section walls are authored in the Section's own frame (x right, distance ahead), and must leave the rail a corridor.

Target types are config built on code behaviors (`static`, `moving`, `noShoot`). Armored is a `static` type with `resistanceMultiplier: 3` against the Level's `baseResistance`, so the 3× rule lives in data. Moving Targets now emerge from a wall and then fly around the Section's view at random speeds; they no longer follow a short path.

We chose JSON over TypeScript configs so the user can author Levels, and paste values copied from the `#debug` panel, without touching code. Random Spawn points make replays less predictable with less authoring.

## Consequences

- ADR 0005's "Spawn points authored per Level, never a random position" is replaced by random free Spawn points along the walls. Everything else in ADR 0005 stands.
- Ticket 08's open questions are partly settled: the move between Sections is a glide (speed and easing per Level), and Emergence (`stagger` or `all`) is set per Section. Round length, progression and the early-finish reward stay open.
- A No-shoot Target leaves when the first Shot lands on it (a Miss plus its Time penalty), so a burst costs one penalty. ADR 0005 had it stay up all Section.
- A No-shoot Target never holds back Emergence. If the next Target is due and every Spawn point is taken, the oldest No-shoot Target up gives way: it leaves without a Miss or a penalty, and the next Target emerges on time. Only Targets still to Clear make Emergence wait.
- The Timer keeps running during Travel (user's decision), and the Machine gun doesn't fire during it. Travel time therefore counts against the Round, so ticket 08's Round length has to allow for it.
- `Levels.test.ts` checks that every wall stays at least 1 m from the rail and that `all` Sections have a Spawn point for every Target. Rail edits must keep it passing.
- The `#debug` tools (tweakpane) load only on the dev server, so they never reach the Poki build.
- The reserved `lookAt` is now settled by ADR 0007: a Section's Look is a yaw and pitch from the rail, and the yaw turns the whole Section.
