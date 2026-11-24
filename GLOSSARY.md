# Training Day

A non-violent, target-only rail shooter for the Poki web platform. The player Clears every Target in each Section, Section by Section, before time runs out in a futuristic military training ground.

## Language

### Play structure

**Level**:
One authored training course with its own layout and settings. The game has three.
_Avoid_: Stage, map, mission

**Unlocked**:
A Level the player can start. Level 1 always is; each next Level is Unlocked by Clearing every Section of the one before it, on any Difficulty, and then all its Difficulties are open (ADR 0010).
_Avoid_: Available, open

**Level mechanic**:
An extra rule a Level adds on top of the shared rules. v1 has Speed (Level 2: faster Camera rail and faster Target emergence) and Low light (Level 3: a dark scene where Targets are readable in moving spotlights). Level 1 has none.
_Avoid_: Twist, modifier, gimmick

**Difficulty**:
A named variant of a Level that changes its settings (e.g. how fast targets appear, ammo rules), never its layout. The three are Easy, Medium and Hard.
_Avoid_: Mode, tier, Normal (say Medium)

**Round**:
One timed play-through of a Level at a Difficulty, from start to Results.
_Avoid_: Match, game, session, run

**Paused**:
A Round on hold after the mouse leaves pointer lock (Esc or a tab switch) or a phone turns to portrait: the Timer, Emergence and Travel stop until the player presses again (ADR 0008, 0009). Before the first press, a Round waits as "ready", which isn't Paused.
_Avoid_: Stopped, frozen

**Timer**:
The countdown of a Round, from the Level's time limit (plus 10 s on touch devices, ADR 0009) to zero. The Round ends when it reaches zero.
_Avoid_: Clock, temporizador, time left (that's the Timer's current value)

**Time penalty**:
Seconds taken off the Timer as punishment, e.g. for hitting a No-shoot Target.

**Time bonus**:
Points added to the Score for the time left on the Timer when every Section is Cleared before it runs out (ADR 0010). A Round that runs out of time gets none.
_Avoid_: Speed bonus, time points

**Results**:
The summary shown when a Round ends: score, time left on the Timer, accuracy and best score.
_Avoid_: Game over, end screen

**Camera rail**:
The fixed path the camera travels along during a Round, from Section to Section. The camera only moves when the current Section is Cleared; it never moves continuously while Targets are up. The player never moves the camera. With a mouse they turn the view freely at a Section, up to 45° to either side of its Look (ADR 0008); on touch a drag turns it the same way (ADR 0009).
_Avoid_: Track, spline (implementation term), roller coaster

**Hallway**:
The walls and ceiling around the Camera rail that enclose a Level's world: a model built from the Level's blockout (if the model is missing, plain walls on the blockout's outer shell stand in). Shots land on them and leave Impact marks, but Targets never emerge from them (those are a Section's walls). Each Level sets its layout, and no Difficulty changes it.
_Avoid_: Blockout (only the #debug boxes it is built from), room, boundary

**Hallway end**:
A flat plane across one of the Hallway model's open ends that shows a fake stretch of corridor behind it, ending in a closed door (interior mapping: nothing is built behind the plane). It is scenery only: Shots pass through it and leave no Impact mark (a Shot there is still a Miss). Each Level lists its own in the Level JSON.
_Avoid_: Door (only the painted one at its back), portal, cap

**Travel**:
The camera's glide along the Camera rail from a Cleared Section to the next one, at the Level's travel speed and easing. The Timer keeps running during Travel; the Machine gun doesn't fire. With a mouse, the player can still look around.
_Avoid_: Transition, cutscene

**Section**:
One stop on the Camera rail with its own fixed set of Targets and one fixed, authored camera view that shows all of them. The camera waits there until every Target in it is Cleared, then moves to the next Section. A Level is a sequence of Sections.
_Avoid_: Station, wave, room, checkpoint, stop (say Section; where it sits on the rail is its `at`)

**Look**:
Where a Section's view points: turned left or right from the Camera rail's direction of travel (yaw) and tilted up or down (pitch). The yaw turns the Section's walls and Targets with the view. It is authored per Section (`lookAt`), and the camera arrives at a Section facing it. With a mouse the player can look around, during Travel too, on top of the Look (ADR 0008). During Travel the view turns to follow the Camera rail, then turns to the next Section's Look just before arriving.
_Avoid_: Camera angle, rotation, lookAt point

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
The kind of a Target, which sets how it scores and behaves. Every type differs by shape and colour, never colour alone. The v1 types are Standard, Moving, Bonus, Armored and No-shoot. In the Level JSON each type is built on a behavior (static, moving or No-shoot), so a new type on an existing behavior is config only.
_Avoid_: Enemy type, variant

**Standard Target**:
A static Target worth base points, with the base Resistance.

**Moving Target**:
A Target that emerges from a wall like the others, then flies around its Section's view between random points, at a random speed for each leg.

**Bonus Target**:
A small Target worth many points.

**Armored Target**:
A Target with 3× the Resistance of a Standard Target. It shows a Damage step for each Standard Target's worth of Hits.

**Damage step**:
How worn a Target looks as Hits land: one step per Standard Target's worth of its Resistance, each darker than the last. An Armored Target goes through 3 (undamaged, then two darker) before it is Cleared; a Standard Target shows none.
_Avoid_: Health bar, wounds (violent framing)

**No-shoot Target**:
A Target the player must not shoot. The first Shot that lands on it is a Miss, gives a Time penalty and makes it leave, so a burst costs one penalty. It is never Cleared and doesn't block its Section or its Emergence: when the next Target is due and every Spawn point is taken, the oldest No-shoot Target up gives way (it leaves, with no Miss and no penalty). It is an abstract shape, never a person.
_Avoid_: Civilian, hostage, friendly

**Spawn point**:
A place behind the top edge of a wall where a Target emerges. Each wall has Spawn points spaced one Target apart, and each emergence takes a random free one; a Spawn point holds one Target at a time (ADR 0006). Only Targets still to Clear make the next one wait; a No-shoot Target gives its Spawn point way.
_Avoid_: Spawn area (the prototype's random region), Lifetime (Targets don't expire)

**Emergence**:
How a Section's Targets come out, set per Section: staggered (one every stagger interval) or all at once. The order of the Targets is random.
_Avoid_: Wave, spawn burst

### Shooting and scoring

**Machine gun**:
The game's only weapon: a futuristic, fully automatic gun. Holding fire shoots continuously at its fire rate.
_Avoid_: Weapon types, loadout, rifle

**Shot**:
One round fired by the Machine gun, whether it lands or not. Holding fire produces many Shots.

**Tracer**:
The yellow streak a Shot draws from the Machine gun's muzzle to where the Shot lands. It disappears on reaching a wall or Target. It is only visual: the Shot's Hit or Miss is decided the moment it fires.
_Avoid_: Bullet, projectile (nothing flies in the rules)

**Impact mark**:
The mark a Shot leaves where it lands, on a wall, the floor or a Target, placed when its Tracer arrives. Marks stay for the whole Round; those on a Target leave with it. Only visual.
_Avoid_: Bullet hole (violent framing), decal (implementation term)

**Hit**:
A Shot that lands on any Target except a No-shoot Target.

**Miss**:
A Shot that lands on no Target, or on a No-shoot Target.

**Magazine**:
The number of Shots available before a Reload. Easy has no Magazine (unlimited Shots).
_Avoid_: Clip, ammo count

**Reload**:
Refilling the Magazine. Automatic after a short delay on Medium, where the player can also start one early with R or right-click; a deliberate player action on Hard. Easy has nothing to reload. It keeps going during Travel.

**Dry fire**:
Trying to fire while the Magazine is empty or reloading. Nothing fires and it is not a Shot.

**Accuracy**:
Hits divided by Shots in a Round.

**Score**:
Points earned in a Round: Targets' points, plus the Time bonus when every Section is Cleared. It never goes down.
_Avoid_: Points total

**Best score**:
The highest Score the player has reached on one Level at one Difficulty.
_Avoid_: High score, record
