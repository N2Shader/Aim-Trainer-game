# Training Day

A non-violent, target-only rail shooter for the Poki web platform. The player Clears every Target in each Section, Section by Section, before time runs out in a futuristic military training ground.

## Language

### Play structure

**Level**:
One authored training course with its own layout and settings. The game has three.
_Avoid_: Stage, map, mission

**Level mechanic**:
An extra rule a Level adds on top of the shared rules. v1 has Speed (Level 2: faster Camera rail and faster Target emergence) and Low light (Level 3: a dark scene where Targets are readable in moving spotlights). Level 1 has none.
_Avoid_: Twist, modifier, gimmick

**Difficulty**:
A named variant of a Level that changes its settings (e.g. how fast targets appear, ammo rules), never its layout. The three are Easy, Medium and Hard.
_Avoid_: Mode, tier, Normal (say Medium)

**Round**:
One timed play-through of a Level at a Difficulty, from start to Results.
_Avoid_: Match, game, session, run

**Timer**:
The countdown of a Round, from the Level's time limit to zero. The Round ends when it reaches zero.
_Avoid_: Clock, temporizador, time left (that's the Timer's current value)

**Time penalty**:
Seconds taken off the Timer as punishment, e.g. for hitting a No-shoot Target.

**Results**:
The summary shown when a Round ends: score, accuracy and best score.
_Avoid_: Game over, end screen

**Camera rail**:
The fixed path the camera travels along during a Round, from Section to Section. The camera only moves when the current Section is Cleared; it never moves continuously while Targets are up. The player can't move or turn the view, only aim.
_Avoid_: Track, spline (implementation term), roller coaster

**Section**:
One stop on the Camera rail with its own fixed set of Targets and one fixed, authored camera view that shows all of them. The camera waits there until every Target in it is Cleared, then moves to the next Section. A Level is a sequence of Sections.
_Avoid_: Station, wave, room, checkpoint

### Targets

**Target**:
The only thing the player shoots: an abstract object, never a person, creature or enemy. It emerges from a wall at a Spawn point and stays until it is Cleared; it never disappears on its own.
_Avoid_: Enemy, mob, dummy

**Resistance**:
The number of Hits a Target takes before it is Cleared. Set per Target type; an Armored Target has 3× the Resistance of a Standard Target.
_Avoid_: Health, HP, life (violent framing)

**Cleared**:
A Target that has taken as many Hits as its Resistance. It is removed and its points are added to the Score. All Targets in a Section must be Cleared before the camera moves to the next Section; the goal of a Round is to Clear every Section before the Timer runs out.
_Avoid_: Killed, destroyed

**Target type**:
The kind of a Target, which sets how it scores and behaves. Every type differs by shape and colour, never colour alone. The v1 types are Standard, Moving, Bonus, Armored and No-shoot.
_Avoid_: Enemy type, variant

**Standard Target**:
A static Target worth base points, with the base Resistance.

**Moving Target**:
A Target that slides or swings along a short path.

**Bonus Target**:
A small Target worth many points.

**Armored Target**:
A Target with 3× the Resistance of a Standard Target.

**No-shoot Target**:
A Target the player must not shoot; hitting it gives a Time penalty. It is never Cleared and doesn't block its Section. It is an abstract shape, never a person.
_Avoid_: Civilian, hostage, friendly

**Spawn point**:
A place on a wall of the Level where a Target emerges. Authored per Level, never a random position.
_Avoid_: Spawn area (the prototype's random region), Lifetime (Targets don't expire)

### Shooting and scoring

**Machine gun**:
The game's only weapon: a futuristic, fully automatic gun. Holding fire shoots continuously at its fire rate.
_Avoid_: Weapon types, loadout, rifle

**Shot**:
One round fired by the Machine gun, whether it lands or not. Holding fire produces many Shots.

**Hit**:
A Shot that lands on any Target except a No-shoot Target.

**Miss**:
A Shot that lands on no Target, or on a No-shoot Target.

**Magazine**:
The number of Shots available before a Reload. Easy has no Magazine (unlimited Shots).
_Avoid_: Clip, ammo count

**Reload**:
Refilling the Magazine. Automatic after a short delay on Medium; a deliberate player action on Hard.

**Dry fire**:
Trying to fire while the Magazine is empty or reloading. Nothing fires and it is not a Shot.

**Accuracy**:
Hits divided by Shots in a Round.

**Score**:
Points earned in a Round. It never goes down.
_Avoid_: Points total

**Best score**:
The highest Score the player has reached on one Level at one Difficulty. Aim assist doesn't affect it.
_Avoid_: High score, record
