# Trampoline Battle

A ragdoll brawl on trampolines, designed with my kids. Every fighter is Orange the cat, in a silly hat. Touch the ground and you're out.

**Play:** https://jwildfire.github.io/trampoline-battle/

Made by Jeremy and the kids. Part of the [GameOn arcade](https://jwildfire.github.io/gameon/).

It works on desktop, iPad and phones (turn the phone sideways). The game is one file, so you can also open `index.html` straight from this folder.

## What kind of game

- **Bounce:** on trampolines.
- **Race:** funny car races, in bathtubs, couches and hot dogs.
- **Climb:** up the tower, with wall jumps, ladders and lava.
- **Whatever:** a random one of the three every round.

**Just Bounce** starts a game with a random level and random items every round, in the look you have on (Orange until you pick another). **More stuff** is for picking them yourself.

## Modes

- **Battle:** on trampolines only. Both teams drop a fighter from the crane at the same time, then fight. Knock enemies off to score. 10 arenas.
- **Party Levels:** 140 mini-games: 100 on trampolines, 20 races and 20 climbs. Rounds to win: 1, 2 or 3, or "You tell me".
- **Survival:** no fighting, just stay on. Something new joins every 10 seconds: cows, cannons, sweepers, lava, wind. Solo keeps your best time.
- **Pile-Up:** start with nothing. Every round adds one chaos card and they all stay, so the last rounds are absurd.
- **Endless:** random party level after random party level. Solo gets 3 lives; how many can you clear?
- **Pure Chaos:** only the wildest levels, every hazard at full speed, with extra chaos on top.

Who's playing: **Solo**, **2 Players** (one keyboard, two sets of on-screen buttons or two controllers), **vs Computer** or **4 Players** (two a side, one controller each; car and tower levels stay one a side and teammates share).

## The top 20 trampoline levels

| # | Level | Rules |
|---|---|---|
| 1 | It's Raining Everything | Survive falling cows, anvils, pianos and bombs |
| 2 | Mosh Pit | Everyone vs everyone, random weapons |
| 3 | Sweeper | Jump the spinning arm |
| 4 | Volley Bonkers | Beach volleyball over a net |
| 5 | Hot Potato | Pass the ticking bomb by touching |
| 6 | Weapon Frenzy | Weapon crates nonstop, 5 knockouts wins |
| 7 | Lava Rising | Climb floating trampolines away from lava |
| 8 | Musical Trampolines | When the music stops, trampolines vanish |
| 9 | Meteor Shower | Meteors punch holes in the trampoline |
| 10 | King of the Cloud | Hold the gold trampoline |
| 11 | Shark Bait | Sharks leap over the trampoline |
| 12 | Wrecking Balls | Dodge swinging wrecking balls |
| 13 | Coin Fountain | Grab the most coins |
| 14 | Sumo Shrink | Huge fighters, shrinking trampoline |
| 15 | Simon Bounce | Stand on the called color or get zapped |
| 16 | Whack-a-Mole | Slam moles popping out of the trampoline |
| 17 | Gravity Roulette | Gravity changes every 6 seconds |
| 18 | Sky Tower | Race up a tower of trampolines |
| 19 | Cannon Alley | Jump low shots, stay low for high ones |
| 20 | Balloon Pop | Pop all the balloons in your color |

The ranked ideas behind the levels, with mockups, are in `design/`: [trampolines](design/level-ideas.html), [races](design/race-ideas.html) and [climbs](design/climb-ideas.html). How to add one is in [`levels/HOW-TO-ADD-LEVELS.md`](levels/HOW-TO-ADD-LEVELS.md), and for races and climbs [`levels/ENGINES.md`](levels/ENGINES.md).

In the party modes, jumping just as you land on a trampoline bounces you higher each time.

## Controls

- **Red:** A / D move, W jump, S slam, F punch, E use item
- **Blue:** ← / → move, ↑ jump, ↓ slam, Enter punch, Shift use item
- Solo or vs Computer: either set of keys controls Red.
- **Controllers** (Xbox layout): stick or d-pad move, A jump, X punch, B slam, Y or RB use item. On the crane the stick slides the hook, up swaps the fighter, A drops. Start pauses, View skips the level. In menus the d-pad moves a highlight, A picks, B goes back. The first controller to press a button is Red, the second Blue, then Red 2 and Blue 2. Rumble can be switched off in More stuff.
- **Party Battle:** once two or more controllers have joined on the title screen, a pink Party Battle button shows; press Y (or A on it) and everyone goes straight into a Battle, 2 against 2 with four controllers.
- With a controller, buttons show A and B badges (A picks, B goes back); on the results box A is Rematch and B is Menu.
- The on-screen touch buttons hide while a controller or the keyboard is in use, and come back with a touch.
- **Screen shake** can be switched off in More stuff (next to controller rumble).
- Check controller support with fake controllers: `node tools/check-gamepad.mjs` (needs Playwright already on disk; see the top of the file). Play every level for a few seconds with 2 and 4 players: `node tools/sweep-levels.mjs` (the looks take turns). `LOOK=comics`, or any other look, runs either one in that look.

## Looks

- **Skins:** Orange (what you see until you pick another), Sunday Comics, 8-Bit Arcade and Fridge Crayon, or Shuffle for a surprise every round. Orange is storybook pixel art, with painted scenes from backyard to outer space and other cats watching.
- **Items:** pixel art or inked stickers.
- **Fighters:** Orange the cat, or the classic stick fighters. Pick them under More stuff; they work in every skin.

Skins and items also switch from the buttons in the header. In the Orange skin those hide while you play: pause to bring them back.

## Fighters, costumes and weapons

Every fighter is Orange the orange tabby, in pixel art, unless you pick the classic stick fighters. He hangs from the crane by the scruff, struts, pounces, swipes, tumbles and dances. A punch that lands leaves big claw marks; a miss is just a swish. Red and Blue are told apart by their outline and bandana (Red's is plain, Blue's has spots). Body types: normal, big, baby, fat and monkey.

Every fighter gets a random hat, face gear and back piece (capes, wings, jetpacks, tutus…). Weapon crates hand out random weird weapons: fish, frying pan, baseball bat, pool noodle, giant hammer, rubber chicken, plunger, baguette, foam sword, spring glove, giant lollipop, broom, tuba, magic wand, umbrella, leaf blower and pie launcher.

## How it was made

Built with Claude (Opus 5.5) over a few evening sessions starting 2026-10-21. Designed with the kids.

## The Orange art, and how to rebuild it

Orange the cat comes from Hex Machine (https://github.com/jwildfire/hexmachine), MIT. Eight of his poses here were drawn for this game in the same style and are not from there: knocked out, hang, startled, dive, swipe, recoil, climb and wheel.

The finished art is already inside `index.html`. Two scripts put it there; both need only Node, and run from this folder:

- **The fighters:** `node tools/orange/build-cats.mjs`. The sheets are in `tools/orange/src`. To change a pose or add a sheet: drop it in there, add a row in `tools/orange/poses.mjs`, and run it with `--check` (`tmp/orange-check.png` then shows every frame with its points marked).
- **The lettering and the cats who watch:** `node tools/orange/build.mjs path/to/hexmachine`, with the folder of a Hex Machine checkout. The letters are in `tools/orange/glyphs.txt`.

With nothing changed, both leave `index.html` exactly as it was. The scenes behind the levels, the hats, the gear and the weapons are drawn by code in `index.html`.
