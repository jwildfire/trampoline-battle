// Every body frame the game uses, in one table. To add a pose: drop orange-<sheet>.png and .frames.json into src/, add a
// row here, run `node tools/orange/build-cats.mjs --check` and look at the picture it makes. All points are in half-size pixels
// of that sheet's own frame (one of these pixels is one pixel in the game).
//   s      sheet:frame
//   head   where the head turns (heads are separate pictures, see heads.mjs); `own: 1` keeps the head that is in the sheet
//   own    the head in the drawing stays (ha: the way its ears point, 0 = up; eyes: crisp eyes stamped on top)
//   nk     which side of the head the neck is on, as two angles.  keep: a patch the head must not wipe (a raised paw)
//   zoom   for a sheet drawn a little large or small.  rub: another patch to wipe
//   neck   middle of the bandana, and its slope in degrees
//   tail   outline to cut the drawn tail out, then `tb` = where the game's own tail starts and the way it points (degrees)
//          leave both out when the tail is part of the pose (curled round the feet)
//   up     an upright pose (the round belly of the chunky cat sits lower)
//   c      middle of the body: it sits on the fighter's middle. feet: the line the paws stand on
//   paw    the paw that swings or holds things.  back: where wings and packs sit, and the slope there
const Q = [-9, 6, 50], U = [-3, 11, 20];   // neck, measured from the head: on all fours, and upright
const walkTail = [[0, 5], [26, 5], [28, 6], [20, 22], [18, 26], [17, 32], [0, 33]];
const W = i => ({ s: 'walk:' + i, head: [74, 11], neck: Q, tail: walkTail, tb: [23, 14, 150], c: [48, 27], feet: 47, paw: [78, 43], back: [42, 7, 2] });
const R = (i, tail, tb, back) => ({ s: 'run:' + i, head: [79, 11], neck: Q, tail, tb, c: [53, 25], feet: 47, paw: [84, 38], back: back || [44, 8, 0] });
const swTail = [[0, 48], [22, 48], [24, 52], [25, 58], [25, 62], [22, 67], [0, 67]];
const S = (i, head, paw, x) => ({ s: 'swipe:' + i, head, neck: U, up: 1, tail: swTail, tb: [27, 56, 165], c: [40, 40], feet: 67, paw, back: [27, 31, -62], ...x });
const D = (i, head, tail, tb, paw, rub) => ({ s: 'dive:' + i, head, neck: [-12, -1, 78], nk: [85, 215], tail, tb, c: [46, 41], feet: 86, paw, back: [47, 29, 40], rub });
const climbTail = [[0, 62], [10, 61], [14, 65], [17, 70], [20, 74], [20, 90], [0, 90]];
const C = (i, head, paw) => ({ s: 'climb:' + i, own: 1, head, ha: -28, neck: [0, 12, 12], up: 1, tail: climbTail, tb: [14, 62, 105], c: [33, 46], feet: 84, paw, back: [15, 44, -58] });
const H = i => ({ s: 'wheel:' + i, head: [43, 11], neck: U, up: 1, c: [30, 36], feet: 60, paw: [48, 35], back: [14, 26, -50] });
const Z = (i, head, ha, eyes) => ({ s: 'recoil:' + i, own: 1, head, ha, eyes, neck: [2, 9, -62], c: [44, 40], feet: 58, paw: [60, 12], back: [40, 57, 180] });
export const POSES = {
  stand: { s: 'stand:0', head: [77, 19], neck: Q, tail: [[0, 12], [31, 12], [31, 14], [23, 30], [21, 36], [18, 42], [0, 42]], tb: [26, 21, 150], c: [51, 35], feet: 57, paw: [66, 54], back: [44, 16, 0] },
  walk0: W(0), walk1: W(1), walk2: W(2), walk3: W(3), walk4: W(4), walk5: W(5), walk6: W(6), walk7: W(7),
  run0: R(0, [[0, 8], [24, 9], [29, 9], [24, 19], [18, 21], [16, 26], [0, 26]], [26, 14, 165]),
  run1: R(1, [[0, 8], [22, 9], [28, 9], [25, 19], [21, 26], [17, 28], [0, 28]], [26, 14, 165]),
  run2: R(2, [[0, 6], [24, 7], [30, 7], [28, 17], [25, 27], [20, 31], [0, 31]], [28, 14, 160]),
  run3: R(3, [[0, 8], [24, 10], [31, 9], [27, 16], [26, 22], [18, 29], [0, 29]], [28, 15, 165]),
  run4: R(4, [[0, 8], [24, 10], [31, 9], [27, 17], [26, 22], [18, 29], [0, 29]], [28, 15, 165]),
  run5: R(5, [[0, 6], [24, 8], [30, 8], [27, 17], [25, 26], [18, 30], [0, 30]], [27, 14, 160]),
  run6: R(6, [[0, 8], [24, 9], [30, 9], [25, 18], [18, 22], [16, 27], [0, 27]], [27, 14, 165]),
  run7: R(7, [[0, 8], [22, 9], [28, 9], [24, 18], [18, 21], [16, 27], [0, 27]], [26, 14, 165]),
  crouch: { s: 'pounce:0', head: [77, 39], neck: Q, tail: [[0, 28], [28, 28], [30, 32], [25, 42], [23, 47], [20, 58], [0, 60]], tb: [26, 40, 150], c: [51, 47], feet: 62, paw: [72, 59], back: [42, 28, 6] },
  wiggle: { s: 'pounce:2', head: [77, 36], neck: Q, tail: [[0, 0], [24, 0], [22, 20], [31, 23], [25, 30], [18, 31], [0, 30]], tb: [27, 28, 235], c: [48, 43], feet: 62, paw: [68, 59], back: [42, 23, 12] },
  spring: { s: 'pounce:5', head: [77, 21], neck: Q, tail: [[0, 5], [20, 10], [29, 24], [25, 31], [15, 32], [0, 25]], tb: [27, 29, 215], c: [51, 36], feet: 61, paw: [73, 53], back: [44, 21, -4] },
  leap: { s: 'pounce:6', head: [77, 15], neck: Q, tail: [[0, 8], [20, 14], [28, 19], [24, 25], [22, 29], [14, 30], [0, 22]], tb: [27, 25, 195], c: [49, 32], feet: 57, paw: [77, 44], back: [44, 16, -8] },
  leap2: { s: 'pounce:7', head: [77, 11], neck: Q, tail: [[0, 14], [24, 17], [30, 13], [25, 22], [23, 28], [18, 31], [0, 31]], tb: [27, 21, 170], c: [50, 28], feet: 53, paw: [74, 41], back: [44, 10, -10] },
  reach: { s: 'pounce:8', head: [77, 27], neck: Q, tail: [[0, 0], [24, 10], [31, 11], [25, 20], [18, 21], [0, 21]], tb: [28, 16, 195], c: [50, 31], feet: 60, paw: [70, 58], back: [42, 12, 12] },
  land: { s: 'pounce:9', head: [77, 29], neck: Q, tail: [[0, 18], [26, 22], [30, 22], [24, 36], [22, 42], [18, 54], [0, 54]], tb: [26, 32, 140], c: [50, 41], feet: 61, paw: [62, 58], back: [42, 21, 2] },
  float: { s: 'lift:5', head: [63, 48], neck: Q, tail: [[0, 34], [12, 36], [22, 50], [28, 51], [21, 59], [0, 59]], rub: [[50, 28], [82, 28], [82, 50], [52, 50]], tb: [24, 56, 200], c: [41, 62], feet: 84, paw: [63, 80], back: [34, 49, 0] },
  curl: { s: 'lift:7', zoom: 1.22, head: [66, 47], neck: [-8, 8, 45], rub: [[54, 28], [84, 28], [84, 50], [56, 50]], c: [44, 65], feet: 85, paw: [60, 80], back: [38, 47, -20] },
  sit: { s: 'sit:0', head: [44, 14], neck: U, up: 1, c: [30, 37], feet: 62, paw: [40, 58], back: [15, 27, -50] },
  up: { s: 'dance-small:0', head: [59, 20], neck: U, up: 1, tail: [[5, 22], [21, 27], [23, 40], [21, 50], [27, 58], [26, 68], [5, 68]], tb: [29, 61, 200], c: [42, 50], feet: 79, paw: [65, 55], back: [30, 40, -55] },
  up2: { s: 'dance-small:1', head: [59, 23], neck: U, up: 1, tail: [[0, 60], [22, 60], [27, 58], [26, 74], [0, 74]], tb: [29, 66, 180], c: [42, 52], feet: 79, paw: [62, 60], back: [30, 42, -55] },
  wave: { s: 'dance-small:2', own: 1, head: [58, 19], neck: U, up: 1, tail: [[5, 20], [23, 22], [24, 45], [23, 50], [28, 56], [27, 66], [5, 66]], tb: [30, 60, 200], c: [42, 48], feet: 79, paw: [46, 6], back: [32, 40, -50] },
  cheer: { s: 'dance-small:6', own: 1, head: [52, 18], neck: U, up: 1, tail: [[5, 20], [24, 22], [25, 45], [24, 50], [29, 56], [27, 66], [5, 66]], tb: [30, 60, 200], c: [42, 48], feet: 79, paw: [71, 9], back: [32, 42, -50] },
  loaf: { s: 'sleep:0', own: 1, head: [51, 14], neck: [-6, 10, 32], c: [31, 20], feet: 36, paw: [50, 32], back: [26, 6, 0] },
  guard: S(0, [52, 12], [57, 30]),
  windup: S(1, [52, 12], [36, 10], { keep: [[26, 0], [41, 0], [40, 12], [42, 26], [26, 26]] }),
  swipe1: S(2, [51, 12], [71, 24]), swipe2: S(3, [54, 13], [78, 28]), swipe3: S(4, [53, 14], [71, 43]), swipe4: S(5, [52, 13], [55, 38]),
  dive0: D(2, [76, 55], [[0, 0], [34, 0], [38, 22], [31, 26], [26, 24], [0, 14]], [34, 25, 240], [79, 83], [[86, 60], [96, 60], [96, 72], [86, 72]]),
  dive1: D(3, [76, 54], [[0, 0], [30, 0], [36, 23], [30, 28], [27, 24], [0, 20]], [33, 26, 225], [78, 83]),
  dive2: D(5, [76, 54], [[0, 0], [30, 0], [36, 23], [30, 28], [27, 24], [0, 20]], [33, 26, 225], [76, 81], [[64, 36], [75, 36], [75, 46], [66, 47]]),
  dive3: D(6, [76, 55], [[0, 0], [30, 0], [33, 29], [27, 33], [0, 28]], [31, 31, 225], [70, 83]),
  splat: { s: 'dive:7', head: [77, 59], neck: Q, tail: [[0, 52], [16, 55], [22, 50], [24, 57], [24, 63], [20, 76], [0, 77]], tb: [25, 55, 140], c: [52, 62], feet: 84, paw: [63, 82], back: [42, 46, 5] },
  climb0: C(0, [44, 18], [63, 47]), climb1: C(1, [44, 14], [63, 28]), climb2: C(2, [44, 16], [62, 42]), climb3: C(3, [44, 16], [62, 31]),
  drive0: H(0), drive1: H(1), drive2: H(3),
  recoil0: { s: 'recoil:0', own: 1, head: [57, 14], ha: -18, eyes: [[55, 12, 'wide'], [62, 10, 'far']], neck: [0, 11, 22], up: 1, c: [38, 38], feet: 69, paw: [78, 38], back: [30, 27, -30] },
  recoil1: Z(1, [28, 17], -30, [[26, 14, 'wide'], [32, 11, 'far']]), recoil2: Z(2, [28, 19], -30, [[26, 16, 'wide'], [32, 13, 'far']]), recoil3: Z(4, [28, 20], -30, [[26, 17, 'wide'], [32, 14, 'far']]),
  hang0: { s: 'hang:0', zoom: .96, own: 1, head: [54, 15], neck: [-4, 12, 22], up: 1, c: [40, 36], feet: 68, paw: [48, 52], back: [24, 28, -60], grab: [42, 1] },
  hang1: { s: 'hang:1', zoom: .96, own: 1, head: [54, 15], neck: [-4, 12, 22], up: 1, c: [40, 36], feet: 68, paw: [48, 52], back: [24, 28, -60], grab: [42, 1] },
  hang2: { s: 'hang:5', zoom: .96, own: 1, head: [54, 15], neck: [-4, 12, 22], up: 1, c: [40, 36], feet: 68, paw: [48, 52], back: [24, 28, -60], grab: [42, 1] },
  hang3: { s: 'hang:6', zoom: .96, own: 1, head: [54, 15], neck: [-4, 12, 22], up: 1, c: [40, 36], feet: 68, paw: [48, 52], back: [24, 28, -60], grab: [42, 1] },
  ko0: { s: 'knockout:0', own: 1, head: [73, 16], ha: 34, eyes: [[66, 12, 'dizzy'], [74, 17, 'dizzy']], neck: [-16, 14, 45], c: [46, 38], feet: 66, paw: [62, 20], back: [40, 50, 180] },
  ko1: { s: 'knockout:1', own: 1, head: [77, 47], ha: 167, eyes: [[72, 47, 'dizzy'], [81, 42, 'dizzy']], neck: [-11, -13, 110], c: [46, 34], feet: 66, paw: [60, 14], back: [40, 50, 180] },
  ko2: { s: 'knockout:2', own: 1, head: [75, 45], ha: 42, eyes: [[71, 45, 'dizzy'], [78, 50, 'dizzy']], neck: [-14, -4, 92], c: [46, 36], feet: 66, paw: [48, 60], back: [40, 50, 180] },
  ko3: { s: 'knockout:3', own: 1, head: [75, 30], ha: 58, eyes: [[71, 27, 'dizzy'], [78, 34, 'dizzy']], neck: [-17, 7, 68], c: [44, 42], feet: 66, paw: [51, 20], back: [40, 50, 180] },
  down0: { s: 'knockout:4', own: 1, head: [78, 45], ha: 92, eyes: [[78, 40, 'dizzy'], [78, 50, 'dizzy']], neck: [-15, 1, 85], c: [44, 44], feet: 60, paw: [58, 28], back: [40, 58, 180] },
  down1: { s: 'knockout:5', own: 1, head: [78, 45], ha: 92, eyes: [[78, 40, 'dizzy'], [78, 50, 'dizzy']], neck: [-15, 1, 85], c: [44, 44], feet: 60, paw: [58, 28], back: [40, 58, 180] },
  down2: { s: 'knockout:6', own: 1, head: [78, 45], ha: 92, eyes: [[78, 40, 'dizzy'], [78, 50, 'dizzy']], neck: [-15, 1, 85], c: [44, 44], feet: 60, paw: [58, 28], back: [40, 58, 180] },
  down3: { s: 'knockout:7', own: 1, head: [78, 45], ha: 92, eyes: [[78, 40, 'dizzy'], [78, 50, 'dizzy']], neck: [-15, 1, 85], c: [44, 44], feet: 60, paw: [58, 28], back: [40, 58, 180] },
  fright0: { s: 'startled:1', zoom: .95, own: 1, head: [70, 22], eyes: [[74, 20, 'wide']], neck: [-8, 9, 50], c: [44, 32], feet: 56, paw: [73, 54], back: [42, 16, 4] },
  fright2: { s: 'startled:3', zoom: .95, own: 1, head: [70, 22], eyes: [[74, 20, 'wide']], neck: [-8, 9, 50], c: [44, 32], feet: 56, paw: [73, 54], back: [42, 16, 4] },
};
