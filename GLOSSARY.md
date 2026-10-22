# Training Day

A non-violent, target-only rail shooter for the Poki web platform. The player shoots as many targets as possible before time runs out in a futuristic military training ground.

## Language

### Play structure

**Level**:
One authored training course with its own layout and settings. The game has three.
_Avoid_: Stage, map, mission

**Difficulty**:
A named variant of a Level that changes its settings (e.g. how fast targets appear), never its layout.
_Avoid_: Mode, tier

**Round**:
One timed play-through of a Level at a Difficulty, from start to Results.
_Avoid_: Match, game, session, run

**Results**:
The summary shown when a Round ends: score, accuracy and best score.
_Avoid_: Game over, end screen

**Camera rail**:
The fixed path the camera travels along during a Round. The player aims but does not steer.
_Avoid_: Track, spline (implementation term)

### Targets

**Target**:
The only thing the player shoots: an abstract object, never a person, creature or enemy.
_Avoid_: Enemy, mob, dummy

**Spawn area**:
The region of the Level where Targets may appear.

**Lifetime**:
How long a Target stays up before it disappears unshot.
_Avoid_: TTL, duration

### Shooting and scoring

**Shot**:
One fire action by the player, whether it lands or not.

**Hit**:
A Shot that lands on a Target.

**Miss**:
A Shot that lands on no Target.

**Accuracy**:
Hits divided by Shots in a Round.

**Score**:
Points earned in a Round.
_Avoid_: Points total

**Best score**:
The highest Score the player has reached on a Level.
_Avoid_: High score, record
