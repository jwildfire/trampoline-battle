// Orange's heads, polished by hand from the sheets. One pixel here is one pixel in the game.
// Letters: . see-through  k darkest  o outline  d s t browns to stripe  b coat  l light  c cream  u v tan  p r pink  w white
// `c` is the point the head turns on; the other points are where gear sits. All in this grid's pixels.
const base = {
  c: [11, 12], top: [12, 5], eye: [15, 11], eye2: null, nose: [22, 13], mouth: [19, 17], chin: [15, 21], earN: [8, 2], earF: [18, 2],
};
const CALM = `
........oo..............
.......obto......ooo....
......obpsto....osto....
.....obpppso...ostuo....
.....otpppuooooottuo....
....obtppubbtttsttso....
...obbttubbbbttbttbo....
..obbbbbbbbbbbtbtbbbo...
.obbbbbbbbbbbbbbbbbbbo..
.bbbbbbbbbbbbbbbbbbllo..
bbbbbbbbbbbbbookkobllco.
bbbttttttbbbokkwwoblcco.
bbbbttttbbbbokkkwoblcco.
bbbbbbbbbbbbbokkobllccpo
bbttttbbbbbbbbbbblccccro
bbbbtttbbbbbblccccccdco.
.bbbbbbbbbbllccdcccdcuo.
.ttbbbbbbbblccccdddccuo.
..ttbbbbbbucccccddddco..
...ttbbbuuucccccccccuo..
....bbuuuuuuccccccuoo...
.....uuuuuuuuoooooo.....
......uuuuuuo...........`;
const edit = (src, rows) => { const a = src.trim().split('\n'); for (const k in rows) a[k] = rows[k]; return '\n' + a.join('\n'); };
export const HEADS = {
  calm: { ...base, art: CALM },
  blink: { ...base, art: edit(CALM, {
    10: 'bbbbbbbbbbbbbbbbbbbllco.',
    11: 'bbbttttttbbbbbbbbbblcco.',
    12: 'bbbbttttbbbbokkkkoblcco.',
    13: 'bbbbbbbbbbbbbbbbbbllccpo' }) },
  // ears flat, brow down, teeth: the swipe and the dive
  grr: { ...base, earN: [3, 5], earF: [19, 4], art: `
........................
........................
........................
..oooo..................
.obssbbooooooo....ooo...
.odpppsbtttttsoooosso...
..odpppbbttbttsttsso....
...osssbbbbbbtttttbo....
..obbbbbbbbbbbbbbbbbo...
.bbbbbbbbbbooobbbbbllo..
bbbbbbbbbbbbbooobblldo..
bbbttttttbbboowkoobdco..
bbbbttttbbbbokkwkoblcco.
bbbbbbbbbbbbbokkoblcccpo
bbttttbbbbbbbbbblcccccro
bbbbtttbbbbbblcccccccco.
.bbbbbbbbbbllccccdddddo.
.ttbbbbbbbblccccdwrrwdo.
..ttbbbbbbucccccdrrrdo..
...ttbbbuuucccccdwwwdo..
....bbuuuuuucccccdddo...
.....uuuuuuuuoooooo.....
......uuuuuuo...........` },
  // mouth wide open and happy
  happy: { ...base, art: edit(CALM, {
    15: 'bbbbtttbbbbbblccccccvvo.',
    16: '.bbbbbbbbbbllccccccccuo.',
    17: '.ttbbbbbbbblcccokkkkkoo.',
    18: '..ttbbbbbbuccccokrrrko..',
    19: '...ttbbbuuuccccckrrkco..',
    20: '....bbuuuuuuccccokkoo...' }) },
  laugh: { ...base, art: edit(CALM, {
    10: 'bbbbbbbbbbbbbbbbbbbllco.',
    11: 'bbbttttttbbbbbkkkbblcco.',
    12: 'bbbbttttbbbbbkbbbkblcco.',
    13: 'bbbbbbbbbbbbkbbbbkllccpo',
    15: 'bbbbtttbbbbbblccccccvvo.',
    16: '.bbbbbbbbbbllcccccccuuo.',
    17: '.ttbbbbbbbblccokkkkkkko.',
    18: '..ttbbbbbbucccokrrrrkoo.',
    19: '...ttbbbuuucccckrrrrko..',
    20: '....bbuuuuuuccccokkko...' }) },
  // wide eyes, little round mouth
  shock: { ...base, eye: [14, 11], eye2: [20, 11], art: edit(CALM, {
    8: '.obbbbbbbbbbowwwobbooo..',
    9: '.bbbbbbbbbbowwwwwoowwwo.',
    10: 'bbbbbbbbbbbowwkkwoowkwo.',
    11: 'bbbttttttbbowwkkwoowkwo.',
    12: 'bbbbttttbbbowwwwwocwwwo.',
    13: 'bbbbbbbbbbbbowwwoccccopo',
    14: 'bbttttbbbbbbbooolccccpo.',
    16: '.bbbbbbbbbbllccccckkkuo.',
    17: '.ttbbbbbbbblcccccokrrko.',
    18: '..ttbbbbbbucccccckrrko..',
    19: '...ttbbbuuuccccccckkuo..' }) },
  // knocked silly: X for an eye, tongue out
  dizzy: { ...base, art: edit(CALM, {
    9: '.bbbbbbbbbbbkbbbkbbllo..',
    10: 'bbbbbbbbbbbbbkbkbbbllco.',
    11: 'bbbttttttbbbbbkbbbblcco.',
    12: 'bbbbttttbbbbbkbkbbblcco.',
    13: 'bbbbbbbbbbbbkbbbkbllccpo',
    16: '.bbbbbbbbbbllccccccccuo.',
    17: '.ttbbbbbbbblccccdddddoo.',
    18: '..ttbbbbbbucccccccrrro..',
    19: '...ttbbbuuuccccccccrrro.',
    20: '....bbuuuuuuccccccuorro.',
    21: '.....uuuuuuuuoooooo.oo..' }) },
  sleepy: { ...base, art: edit(CALM, {
    10: 'bbbbbbbbbbbbbbbbbbbllco.',
    11: 'bbbttttttbbbbbbbbbblcco.',
    12: 'bbbbttttbbbbkbbbkbblcco.',
    13: 'bbbbbbbbbbbbbkkkbbllccpo' }) },
  // turned to the camera
  front: { ...base, c: [12, 12], top: [13, 5], eye: [8, 12], eye2: [18, 12], nose: [13, 15], mouth: [13, 18], chin: [13, 21], earN: [4, 2], earF: [21, 2], art: `
...oo...............oo..
..obto.............otbo.
..obpto...........otpbo.
..obppto.........otppbo.
.obtppubooooooooobuppto.
.obbtubbttbttbttbbbutbo.
.obbbbbbbttbtbttbbbbbbo.
.obbbbbbbbtbbbtbbbbbbbo.
obbbbbbbbbbbbbbbbbbbbbbo
obbbbbbbbbbbbbbbbbbbbbbo
obbbbbokkobbbbbokkobbbbo
obttbokkwwobbbokkwwobtto
obbbbokkkwoblbokkkwobbbo
ottbbbokkobllcbokkobbtto
obbbbbbbbbccccbbbbbbbbbo
obttbbbbbccpppccbbbbbtto
.obbbbbbccccrccccbbbbbo.
.obbbbbccdccdccdccbbbbo.
..obbblcccddcddcccbbbo..
...obbuccccccccccuboo...
....ouuuuccccccccuuo....
.....oouuuuuuuuuoo......
.......ooooooooo........` },
};
