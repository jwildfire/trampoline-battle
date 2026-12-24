// Checks controller support with fake controllers (no real pad needed).
// Run from the repo folder:  node tools/check-gamepad.mjs [chromium firefox webkit]
// It plays in the Orange look; LOOK=comics (or arcade, crayon) checks another one.
// Needs Playwright somewhere on disk; set PLAYWRIGHT_DIR to a folder whose node_modules has it
// (default: ~/Documents/games/gameon). Nothing is installed. Screenshots go to SHOTS_DIR if it is set.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW_DIR = process.env.PLAYWRIGHT_DIR || path.join(os.homedir(), 'Documents/games/gameon');
const require = createRequire(path.join(PW_DIR, 'package.json'));
const pw = require('playwright');
const SHOTS = process.env.SHOTS_DIR || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ENGINES = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit'];

// Standard-mapping button numbers (Xbox labels)
const A = 0, B = 1, X = 2, Y = 3, RB = 5, VIEW = 8, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;

// fake navigator.getGamepads before the game loads
const STUB = () => {
  window.__pads = [null, null, null, null];
  window.__rumbles = [];
  const mk = i => ({
    index: i, id: 'Fake Xbox controller ' + i, connected: true, mapping: 'standard', timestamp: 0,
    axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    vibrationActuator: { type: 'dual-rumble', playEffect(type, o) { window.__rumbles.push([i, type, o.strongMagnitude, o.weakMagnitude, o.duration]); return Promise.resolve('complete'); } },
  });
  window.__padPlug = i => { window.__pads[i] = mk(i); };
  window.__padUnplug = i => { window.__pads[i] = null; };
  window.__padBtn = (i, b, on) => { const p = window.__pads[i]; p.buttons[b].pressed = on; p.buttons[b].value = on ? 1 : 0; };
  window.__padAxis = (i, a, v) => { window.__pads[i].axes[a] = v; };
  const gg = function () { return window.__pads.slice(); };
  try { Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, writable: true, value: gg }); } catch (e) {}
  try { Object.defineProperty(navigator, 'getGamepads', { configurable: true, writable: true, value: gg }); } catch (e) {}
};

function freePort() {
  return new Promise((res, rej) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); s.on('error', rej); });
}
async function waitHttp(url) {
  for (let i = 0; i < 50; i++) { try { const r = await fetch(url); if (r.ok) return; } catch (e) {} await new Promise(r => setTimeout(r, 100)); }
  throw new Error('server did not start');
}

const results = {};
let cur = null;
function check(name, ok, detail = '') {
  results[cur].push({ name, ok: !!ok, detail });
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`);
}

async function run(engine, base) {
  cur = engine; results[engine] = [];
  console.log(`\n== ${engine}`);
  const browser = await pw[engine].launch();
  const errors = [];
  const watch = page => {
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  };
  const newPage = async (settings, opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...opts });
    await ctx.addInitScript(STUB);
    await ctx.addInitScript(s => { localStorage.setItem('tb3-settings', JSON.stringify(s)); }, process.env.LOOK ? { v4: true, ...settings, skin: process.env.LOOK } : settings);
    const page = await ctx.newPage(); watch(page);
    await page.goto(base + '/index.html');
    await page.waitForFunction(() => window.__tb && window.__tb.G);
    await page.waitForTimeout(300);
    return page;
  };
  const wait = (page, ms) => page.waitForTimeout(ms);
  const tap = async (page, i, b, ms = 90) => { await page.evaluate(([i, b]) => window.__padBtn(i, b, true), [i, b]); await wait(page, ms); await page.evaluate(([i, b]) => window.__padBtn(i, b, false), [i, b]); await wait(page, ms); };
  const hold = (page, i, b, on) => page.evaluate(([i, b, on]) => window.__padBtn(i, b, on), [i, b, on]);
  const axis = (page, i, a, v) => page.evaluate(([i, a, v]) => window.__padAxis(i, a, v), [i, a, v]);
  const plug = (page, i) => page.evaluate(i => window.__padPlug(i), i);
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${engine}-${name}.png`) }); };
  const toast = page => page.evaluate(() => { const t = document.querySelector('#padToast'); return t && !t.hidden ? t.textContent : ''; });
  const focusId = page => page.evaluate(() => { const f = document.querySelector('.gpf'); return f ? (f.id || f.dataset.v || f.textContent.trim()) : ''; });
  const fighters = page => page.evaluate(() => window.__tb.getRags().filter(r => r.team < 2 && r.active && !r.lost).map(r => ({ team: r.team, pl: r.pl ?? 0, x: r.p.pelvis.x, y: r.p.pelvis.y, punch: r.punchCD, jump: r.jumpCD, touch: r.touch, move: r.move })));
  const startRound = (page, s) => page.evaluate(s => {
    const T = window.__tb; Object.assign(T.settings, s);
    document.querySelector('#menu').hidden = true; T.startGame();
  }, s);
  const waitPhase = (page, ph, ms = 6000) => page.waitForFunction(ph => window.__tb.G.phase === ph, ph, { timeout: ms });
  // the touch pads are shown (they hide while a controller or the keyboard is in use, and on computers without touch)
  const padsShown = page => page.evaluate(() => { const c = getComputedStyle(document.querySelector('#pad0')); return c.display !== 'none' && c.visibility !== 'hidden'; });
  const badge = (page, sel, pseudo) => page.evaluate(([sel, pseudo]) => { const el = document.querySelector(sel); return el ? getComputedStyle(el, pseudo).content : ''; }, [sel, pseudo]);

  try {
    // ---------- 1. menus and starting by controller only
    {
      const page = await newPage({ mode: '2p', game: 'party', engine: 'bounce', more: false, rounds: 0 });
      await plug(page, 0);
      await tap(page, 0, DOWN);
      check('menu: a controller press shows the focus on Start', (await focusId(page)) === 'startBtn', await focusId(page));
      check('joining toast for the first controller', /Controller 1 is Red/.test(await toast(page)), await toast(page));
      check('touch pads hide once a controller is used', !(await padsShown(page)));
      await tap(page, 0, RIGHT);
      check('menu: right moves focus to More stuff', (await focusId(page)) === 'moreBtn', await focusId(page));
      await tap(page, 0, A);
      check('menu: A opens More stuff', await page.evaluate(() => !document.querySelector('#moreStuff').hidden));
      await shot(page, 'menu-more');
      await tap(page, 0, B);
      check('menu: B closes More stuff', await page.evaluate(() => document.querySelector('#moreStuff').hidden));
      // up into Who's playing, pick Solo, then back to 2 Players
      for (let k = 0; k < 6; k++) { await tap(page, 0, UP); if (await page.evaluate(() => !!document.querySelector('#modeSeg .gpf'))) break; }
      check('menu: up reaches Who\'s playing', await page.evaluate(() => !!document.querySelector('#modeSeg .gpf')), await focusId(page));
      for (let k = 0; k < 4; k++) await tap(page, 0, LEFT);
      await tap(page, 0, A);
      check('menu: A on Solo picks Solo', await page.evaluate(() => window.__tb.settings.mode === 'solo'));
      await tap(page, 0, RIGHT); await tap(page, 0, A);
      check('menu: A on 2 Players picks 2 Players', await page.evaluate(() => window.__tb.settings.mode === '2p'));
      await tap(page, 0, START);
      check('menu: Start starts the game', await page.evaluate(() => window.__tb.G.phase !== 'menu' && document.querySelector('#menu').hidden));
      await page.close();
    }

    // ---------- 2. a 2-controller round: both fighters move, jump and punch
    {
      const page = await newPage({ mode: '2p', game: 'party', engine: 'bounce', more: true, rounds: 0 });
      await plug(page, 0); await plug(page, 1);
      await tap(page, 0, LEFT); await tap(page, 1, LEFT);
      check('second controller joins as Blue', /Controller 2 is Blue/.test(await toast(page)), await toast(page));
      const mi = await page.evaluate(() => window.__tb.MINIS.findIndex(m => m.id === 'coins'));
      await startRound(page, { mini: mi, game: 'party', mode: '2p', more: true });
      await waitPhase(page, 'live');
      const f0 = await fighters(page);
      // send them away from each other so they don't just push against one another
      const redLeft = f0.find(f => f.team === 0).x < f0.find(f => f.team === 1).x;
      // the page itself watches every frame how far each one gets, and that is enough: a fixed time could run them over the edge
      const far = page.evaluate(([x0, dir]) => new Promise(done => {
        const got = [0, 0], t0 = performance.now(), look = () => {
          for (const t of [0, 1]) { const r = window.__tb.getRags().find(r => r.team === t && r.active && !r.lost); if (r) got[t] = Math.max(got[t], (r.p.pelvis.x - x0[t]) * dir[t]); }
          if (got.every(g => g > 32) || performance.now() - t0 > 3000) done(got); else requestAnimationFrame(look);
        };
        look();
      }), [[0, 1].map(t => f0.find(f => f.team === t).x), redLeft ? [-1, 1] : [1, -1]]);
      await axis(page, 0, 0, redLeft ? -1 : 1); await hold(page, 1, redLeft ? RIGHT : LEFT, true);
      const dx = await far;
      await axis(page, 0, 0, 0); await hold(page, 1, redLeft ? RIGHT : LEFT, false);
      check('2 pads: Red moves with the left stick', dx[0] > 25, dx[0].toFixed(0) + ' px');
      check('2 pads: Blue moves with the d-pad', dx[1] > 25, dx[1].toFixed(0) + ' px');
      await wait(page, 500);
      // wait until they stand still on the trampoline, then jump. One still bouncing when A went down can't jump, so there are three goes.
      // One who fell off is not in play until he is dropped back in: that go does not count. The trampoline alone can throw a fighter
      // up too, so it only counts when he really jumped
      const up = [0, 0], goes = [0, 0];
      for (let k = 0; k < 8; k++) {
        const todo = [0, 1].filter(t => up[t] >= -30 && goes[t] < 3);
        if (!todo.length) break;
        await page.waitForFunction(ts => ts.every(t => window.__tb.getRags().some(r => r.team === t && r.active && !r.lost && r.touch && Math.abs(r.p.pelvis.y - r.p.pelvis.py) < 2)), todo, { timeout: 4000 }).catch(() => {});
        const from = await fighters(page), top = [1e9, 1e9], here = new Set(todo), did = new Set();
        for (const t of todo) await hold(page, t, A, true);
        for (let j = 0; j < 8; j++) {
          await wait(page, 50);
          const now = await fighters(page);
          for (const t of todo) { const f = now.find(f => f.team === t); if (!f) here.delete(t); else { top[t] = Math.min(top[t], f.y); if (f.jump > 0) did.add(t); } }
        }
        for (const t of todo) await hold(page, t, A, false);
        for (const t of todo) { const f = from.find(f => f.team === t); if (f && here.has(t)) { up[t] = did.has(t) ? top[t] - f.y : 0; goes[t]++; } }
      }
      check('2 pads: A makes both fighters jump', up[0] < -30 && up[1] < -30, `${up[0].toFixed(0)}, ${up[1].toFixed(0)} px`);
      await wait(page, 600);
      await hold(page, 0, X, true); await hold(page, 1, X, true);
      await wait(page, 50);
      const f1 = await fighters(page);
      await hold(page, 0, X, false); await hold(page, 1, X, false);
      check('2 pads: X punches for both', f1.every(f => f.punch > 0), f1.map(f => f.punch.toFixed(2)).join(', '));
      await shot(page, 'two-pad-round');
      // Start pauses, the pause bar is steered by the pad, B resumes; View skips the level
      await tap(page, 0, START);
      check('Start pauses the round', await page.evaluate(() => window.__tb.G.paused));
      check('pause: focus ring on the play button', (await focusId(page)) === 'playBtn', await focusId(page));
      await shot(page, 'paused');
      await tap(page, 0, RIGHT);
      check('pause: right moves to the next-level button', (await focusId(page)) === 'nextBtn', await focusId(page));
      await tap(page, 0, B);
      check('pause: B resumes', await page.evaluate(() => !window.__tb.G.paused));
      const r0 = await page.evaluate(() => window.__tb.G.round);
      await tap(page, 1, VIEW);
      check('View skips to the next level', await page.evaluate(r0 => window.__tb.G.round === r0 + 1, r0));
      // a knockout rumbles the controller of the fighter who fell
      await waitPhase(page, 'live');
      await page.evaluate(() => { window.__rumbles.length = 0; const r = window.__tb.getRags().find(r => r.team === 1 && r.active && !r.lost); const dy = 585 - r.p.pelvis.y; for (const p of r.list) { p.y += dy; p.py += dy; } });
      await wait(page, 300);
      const rum = await page.evaluate(() => window.__rumbles.slice());
      check('knockout rumbles Blue\'s controller only', rum.length > 0 && rum.every(r => r[0] === 1), JSON.stringify(rum[0] || null));
      await page.evaluate(() => { window.__tb.settings.rumble = false; window.__rumbles.length = 0; const r = window.__tb.getRags().find(r => r.team === 0 && r.active && !r.lost); const dy = 585 - r.p.pelvis.y; for (const p of r.list) { p.y += dy; p.py += dy; } });
      await wait(page, 300);
      check('rumble off in settings: no rumble', await page.evaluate(() => window.__rumbles.length === 0));
      // unplugging mid-round pauses
      await page.evaluate(() => window.__padUnplug(1));
      await wait(page, 150);
      check('unplugging a controller mid-round pauses', await page.evaluate(() => window.__tb.G.paused));
      check('unplug toast', /Controller 2 unplugged: paused/.test(await toast(page)), await toast(page));
      await shot(page, 'unplugged');
      await tap(page, 0, START);
      check('Start resumes after the unplug', await page.evaluate(() => !window.__tb.G.paused));
      // the key card shows the controller
      await page.evaluate(() => { window.__tb.settings.more = true; window.__tb.openMenu(); });
      await wait(page, 150);
      check('key card shows the controller layout', await page.evaluate(() => getComputedStyle(document.querySelector('#padCard')).display !== 'none' && /A.*jump/.test(document.querySelector('#padCard').textContent)));
      check('rumble switch shows once a controller is seen', await page.evaluate(() => !document.querySelector('#rumbleField').hidden));
      await page.evaluate(() => document.querySelector('#padCard').scrollIntoView());
      await shot(page, 'key-card');
      // a key press brings the keyboard look back
      await page.keyboard.press('KeyM'); await page.keyboard.press('KeyM');
      check('a key press brings the key cards back (the touch pads stay hidden for the keyboard)', await page.evaluate(() => !document.body.classList.contains('gp') && getComputedStyle(document.querySelector('#padCard')).display === 'none') && !(await padsShown(page)));
      await page.close();
    }

    // ---------- 3. four players, one controller each
    {
      const page = await newPage({ mode: '2p', four: true, game: 'battle', engine: 'bounce', target: 0 });
      check('4 Players is picked in Who\'s playing', await page.evaluate(() => document.querySelector('#mode4p').getAttribute('aria-pressed') === 'true'));
      for (const i of [0, 1, 2, 3]) { await plug(page, i); await tap(page, i, LEFT); }
      check('fourth controller joins as Blue 2', /Controller 4 is Blue 2/.test(await toast(page)), await toast(page));
      await shot(page, 'four-menu');
      await tap(page, 0, START);
      await page.waitForFunction(() => window.__tb.G.phase === 'aim');
      check('4P Battle: each crane carries one fighter per player', await page.evaluate(() => window.__tb.teamsArr.every(tm => tm.hanging.filter(r => r.pl === 0).length === 1 && tm.hanging.filter(r => r.pl === 1).length === 1)));
      const ax0 = await page.evaluate(() => window.__tb.teamsArr[0].aimX);
      await axis(page, 2, 0, 1); await wait(page, 300); await axis(page, 2, 0, 0);
      check('4P Battle: Red 2 also slides the Red crane', (await page.evaluate(() => window.__tb.teamsArr[0].aimX)) > ax0 + 20);
      await tap(page, 0, A); await tap(page, 1, A);
      await page.waitForFunction(() => window.__tb.G.phase === 'play', null, { timeout: 3000 }).catch(() => {});
      check('4P Battle: A drops both cranes and the fight starts', await page.evaluate(() => window.__tb.G.phase === 'play'));
      await wait(page, 900);
      await shot(page, 'four-battle');
      // each pad steers only its own fighter
      const want = [[0, 0, 1], [1, 0, -1], [0, 1, -1], [1, 1, 1]]; // [team, player, direction] for pads 0..3
      for (let i = 0; i < 4; i++) await axis(page, i, 0, want[i][2]);
      await wait(page, 120);
      const fs = await fighters(page);
      for (let i = 0; i < 4; i++) await axis(page, i, 0, 0);
      const names = ['Red 1', 'Blue 1', 'Red 2', 'Blue 2'];
      for (let i = 0; i < 4; i++) {
        const [t, pl, d] = want[i], f = fs.find(f => f.team === t && f.pl === pl);
        check(`4P Battle: pad ${i + 1} steers ${names[i]}`, !f || f.move === d, f ? 'move ' + f.move : 'knocked out before the check, not checked');
      }
      await wait(page, 400);
      await tap(page, 2, X, 40);
      const fp = await fighters(page);
      const r1 = fp.find(f => f.team === 0 && f.pl === 0), r2 = fp.find(f => f.team === 0 && f.pl === 1);
      check('4P Battle: X on pad 3 punches with Red 2 only', (!r2 || r2.punch > 0) && (!r1 || r1.punch <= 0), `${r1 ? r1.punch.toFixed(2) : 'Red 1 knocked out, not checked'} / ${r2 ? r2.punch.toFixed(2) : 'Red 2 knocked out, not checked'}`);
      // a 4-player party level
      const mi = await page.evaluate(() => window.__tb.MINIS.findIndex(m => m.id === 'coins'));
      await startRound(page, { mini: mi, game: 'party', more: true });
      await waitPhase(page, 'live');
      // one who has already fallen off still counts
      const four = await page.evaluate(() => [...new Set(window.__tb.getRags().filter(r => r.team < 2 && r.active).map(r => r.team + ':' + (r.pl ?? 0)))].sort().join(' '));
      check('4P party level: four fighters, two a side', four === '0:0 0:1 1:0 1:1', four);
      for (let i = 0; i < 4; i++) await axis(page, i, 0, want[i][2]);
      await wait(page, 120);
      const fr = await fighters(page);
      for (let i = 0; i < 4; i++) await axis(page, i, 0, 0);
      // as in Battle, a fighter knocked out before the check is not checked
      const at = i => fr.find(f => f.team === want[i][0] && f.pl === want[i][1]), out = names.filter((_, i) => !at(i));
      check('4P party level: four pads steer four fighters', out.length < 4 && want.every(([, , d], i) => !at(i) || at(i).move === d), out.length ? out.join(', ') + ' knocked out, not checked' : '');
      await shot(page, 'four-party');
      // a car level falls back to one a side
      const ri = await page.evaluate(() => window.__tb.MINIS.findIndex(m => m.engine === 'race'));
      await startRound(page, { mini: ri, game: 'party', engine: 'race', more: true });
      await wait(page, 200);
      check('4P car level: one a side and says so', await page.evaluate(() => !window.__tb.G.four) && /teammates share/.test(await toast(page)), await toast(page));
      // pause bar -> Done? -> confirm box -> banner, all by pad
      await startRound(page, { mini: mi, game: 'party', engine: 'bounce', more: true });
      await waitPhase(page, 'live');
      await tap(page, 0, START);
      for (let k = 0; k < 6 && (await focusId(page)) !== 'doneBtn'; k++) await tap(page, 0, RIGHT);
      check('pause: the pad reaches Done?', (await focusId(page)) === 'doneBtn', await focusId(page));
      await tap(page, 0, A);
      check('confirm box opens with the ring on yes', await page.evaluate(() => !document.querySelector('#confirm').hidden) && (await focusId(page)) === 'cYes', await focusId(page));
      await shot(page, 'confirm');
      await tap(page, 0, B);
      check('confirm: B says no and the round goes on', await page.evaluate(() => document.querySelector('#confirm').hidden && !window.__tb.G.paused));
      await tap(page, 0, START);
      for (let k = 0; k < 6 && (await focusId(page)) !== 'doneBtn'; k++) await tap(page, 0, RIGHT);
      await tap(page, 0, A); await tap(page, 0, A);
      check('confirm: A on yes shows the final banner', await page.evaluate(() => !document.querySelector('#banner').hidden));
      await shot(page, 'banner');
      await tap(page, 0, RIGHT);
      check('banner: right moves to Menu', /Menu/.test(await focusId(page)), await focusId(page));
      await tap(page, 0, LEFT); await tap(page, 0, A);
      check('banner: A on Play again starts a new game', await page.evaluate(() => document.querySelector('#banner').hidden && window.__tb.G.phase !== 'menu'));
      await page.close();
    }

    // ---------- 4. keyboard only, no controller
    {
      const page = await newPage({ mode: '2p', game: 'party', engine: 'bounce' });
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => window.__tb.G.phase === 'live', null, { timeout: 6000 });
      check('keyboard: no focus ring and no touch pads', await page.evaluate(() => !document.querySelector('.gpf')) && !(await padsShown(page)));
      await page.keyboard.down('KeyD'); await wait(page, 100);
      const k1 = await fighters(page);
      await page.keyboard.up('KeyD');
      await page.keyboard.down('ArrowLeft'); await wait(page, 100);
      const k2 = await fighters(page);
      await page.keyboard.up('ArrowLeft');
      check('keyboard: D steers Red, left arrow steers Blue', (k1.find(f => f.team === 0) || {}).move === 1 && (k2.find(f => f.team === 1) || {}).move === -1);
      await page.keyboard.press('KeyP');
      check('keyboard: P still pauses', await page.evaluate(() => window.__tb.G.paused));
      await page.close();
    }

    // ---------- 5. touch
    {
      const page = await newPage({ mode: '2p', game: 'party', engine: 'bounce' }, { hasTouch: true });
      await plug(page, 0); await tap(page, 0, LEFT);
      const mi = await page.evaluate(() => window.__tb.MINIS.findIndex(m => m.id === 'coins'));
      await startRound(page, { mini: mi, game: 'party', more: true });
      await waitPhase(page, 'live');
      check('touch: pads hidden while the controller is in use', !(await padsShown(page)));
      await page.touchscreen.tap(640, 300);
      check('touch: a tap brings the touch pads back', await padsShown(page));
      await page.keyboard.press('KeyM'); await page.keyboard.press('KeyM');
      check('touch: a key press hides them again', !(await padsShown(page)));
      await page.touchscreen.tap(640, 300);
      await wait(page, 300);
      // every pad button fits inside the window
      const fit = await page.evaluate(() => [...document.querySelectorAll('.pad button')].every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.width >= 30; }));
      check('touch: every pad button fits in the window', fit);
      await wait(page, 400);
      const bb = await page.locator('#pad0 button[data-a="punch"]').boundingBox();
      await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
      await wait(page, 30);
      const ft = await fighters(page);
      check('touch: the punch button punches', (ft.find(f => f.team === 0) || {}).punch > 0);
      await page.close();
    }

    // ---------- 6. results screen by pad: A rematches, B goes back to the menu, with the buttons marked
    {
      const page = await newPage({ mode: '2p', game: 'battle', engine: 'bounce', more: true, target: 0, v4: true });
      await plug(page, 0); await plug(page, 1);
      await tap(page, 0, LEFT); await tap(page, 1, LEFT);
      const winBattle = async () => {
        await page.evaluate(() => { const T = window.__tb; T.settings.target = 1; document.querySelector('#menu').hidden = true; T.startGame(); });
        await waitPhase(page, 'aim');
        await tap(page, 0, A); await tap(page, 1, A);
        await waitPhase(page, 'play', 4000);
        await wait(page, 400);
        await page.evaluate(() => { const r = window.__tb.getRags().find(r => r.team === 1 && r.active && !r.lost); const dy = 585 - r.p.pelvis.y; for (const p of r.list) { p.y += dy; p.py += dy; } });
        await page.waitForFunction(() => !document.querySelector('#banner').hidden, null, { timeout: 6000 });
      };
      await winBattle();
      check('results: Battle win shows the results box', await page.evaluate(() => /Rematch/.test(document.querySelector('#bBtns').textContent)));
      await wait(page, 200);
      check('results: ring on Rematch with an A badge', (await focusId(page)) === 'Rematch' && (await badge(page, '#bBtns .gpf', '::before')) === '"A"', await focusId(page));
      check('results: Menu carries a B badge', (await badge(page, '#bBtns button:last-child', '::after')) === '"B"');
      await shot(page, 'results');
      await tap(page, 0, A);
      check('results: A rematches', await page.evaluate(() => document.querySelector('#banner').hidden && window.__tb.G.phase === 'aim'));
      await winBattle();
      await tap(page, 1, B);
      check('results: B goes back to the menu', await page.evaluate(() => document.querySelector('#banner').hidden && !document.querySelector('#menu').hidden && window.__tb.G.phase === 'menu'));
      check('menu: never without a focus ring after the results', !!(await focusId(page)), await focusId(page));
      await page.close();
    }

    // ---------- 7. Party: from the title, one press starts a Battle with every controller in
    {
      const page = await newPage({ mode: 'solo', game: 'party', engine: 'race', v4: true });
      await plug(page, 0);
      await tap(page, 0, DOWN);
      check('party: no Party button with one controller', await page.evaluate(() => document.querySelector('#partyBtn').hidden));
      await plug(page, 1); await tap(page, 1, DOWN);
      check('party: Party button shows once two controllers joined', await page.evaluate(() => !document.querySelector('#partyBtn').hidden));
      check('party: the button shows the Y hint', await page.evaluate(() => getComputedStyle(document.querySelector('#partyBtn .hint')).display !== 'none'));
      await shot(page, 'party-menu');
      await tap(page, 1, Y);
      await page.waitForFunction(() => window.__tb.G.phase === 'aim', null, { timeout: 3000 }).catch(() => {});
      check('party: Y starts a 2-player Battle', await page.evaluate(() => { const T = window.__tb; return T.G.phase === 'aim' && T.G.game === 'battle' && T.settings.mode === '2p' && !T.G.four; }));
      await page.evaluate(() => window.__tb.openMenu());
      await plug(page, 2); await plug(page, 3); await tap(page, 2, DOWN); await tap(page, 3, DOWN);
      await tap(page, 0, Y);
      await page.waitForFunction(() => window.__tb.G.phase === 'aim', null, { timeout: 3000 }).catch(() => {});
      check('party: with four controllers it is 2 against 2', await page.evaluate(() => { const T = window.__tb; return T.G.phase === 'aim' && T.G.four && T.teamsArr.every(tm => tm.hanging.length >= 2); }));
      await page.close();
    }

    // ---------- 8. settings by pad, hints, banners one at a time, juice
    {
      const page = await newPage({ mode: '2p', game: 'party', engine: 'bounce', more: true, v4: true });
      await plug(page, 0); await tap(page, 0, DOWN);
      await tap(page, 0, RIGHT); await tap(page, 0, A);
      check('settings: More stuff opens by pad', await page.evaluate(() => !document.querySelector('#moreStuff').hidden));
      // walk down row by row, looking left and right, to the Screen shake switch (the looks lay these rows out differently), and turn it off
      const onOff = () => page.evaluate(() => !!document.querySelector('#shakeSeg [data-v="off"].gpf'));
      for (let k = 0; k < 8 && !(await onOff()); k++) { await tap(page, 0, DOWN, 60); for (const d of [LEFT, RIGHT]) for (let j = 0; j < (d === LEFT ? 3 : 9) && !(await onOff()); j++) await tap(page, 0, d, 60); }
      check('settings: the pad reaches Screen shake: Off', await page.evaluate(() => !!document.querySelector('#shakeSeg [data-v="off"].gpf')), await focusId(page));
      await tap(page, 0, A);
      check('settings: A turns screen shake off', await page.evaluate(() => window.__tb.settings.shake === false && document.querySelector('#shakeSeg [data-v="off"]').getAttribute('aria-pressed') === 'true'));
      await shot(page, 'settings');
      // a level from the level picker, by pad
      for (let k = 0; k < 6 && !(await page.evaluate(() => !!document.querySelector('#levels .gpf'))); k++) await tap(page, 0, DOWN, 60);
      check('settings: the pad reaches the level picker', await page.evaluate(() => !!document.querySelector('#levels .gpf')), await focusId(page));
      await tap(page, 0, RIGHT, 60); await tap(page, 0, A);
      const lv = await page.evaluate(() => window.__tb.settings.mini);
      check('settings: A picks a level', typeof lv === 'number', String(lv));
      await tap(page, 0, B);
      check('settings: B closes More stuff with the ring on it', await page.evaluate(() => document.querySelector('#moreStuff').hidden) && (await focusId(page)) === 'moreBtn');
      await page.evaluate(() => window.__tb.settings.shake = true);
      // banners queue: the second waits for the first
      await tap(page, 0, START);
      await waitPhase(page, 'live', 8000);
      const q = await page.evaluate(() => { const G = window.__tb.G; G.toast = null; G.toast = { text: 'ONE', color: '#fff', t: 0 }; G.toast = { text: 'TWO', color: '#fff', t: 0 }; return G.toast.text; });
      check('banners: a second banner waits its turn', q === 'ONE', q);
      // (the level's own banners may come and go too, so watch for it rather than looking once)
      const two = await page.waitForFunction(() => (window.__tb.G.toast || {}).text === 'TWO', null, { timeout: 2500, polling: 50 }).then(() => true, () => false);
      check('banners: then shows on its own', two);
      // pop-ups follow the fighter who earned them
      const follow = await page.evaluate(() => {
        const T = window.__tb, r = T.getRags().find(r => r.team === 0 && r.active && !r.lost);
        T.pop('POW!', r.p.head.x, r.p.head.y - 30, '#fff', 24, r);
        const p = T.fx.pops[T.fx.pops.length - 1];
        for (const q of r.list) { q.x += 80; q.px += 80; }
        T.frame(1);
        return [p.who === r, Math.abs(p.x - r.p.head.x) < 45, p.y < r.p.head.y];
      });
      check('pop-ups float above the fighter who earned them', follow.every(Boolean), follow.join(','));
      // juice: a knockout flashes a burst and holds a few frames
      await page.evaluate(() => { const r = window.__tb.getRags().find(r => r.team === 1 && r.active && !r.lost); const dy = 585 - r.p.pelvis.y; for (const p of r.list) { p.y += dy; p.py += dy; } });
      await page.waitForFunction(() => window.__tb.G.hitStop > 0 || window.__tb.fx.bursts.length > 0, null, { timeout: 1500 }).catch(() => {});
      check('juice: a knockout bursts and briefly holds', await page.evaluate(() => window.__tb.fx.bursts.length > 0 || window.__tb.G.hitStop > 0));
      // pause text and crane text speak controller once a pad was used
      await tap(page, 0, START);
      check('pause by pad works with the Screen shake setting on', await page.evaluate(() => window.__tb.G.paused));
      await tap(page, 0, B);
      await page.close();
    }
  } catch (e) {
    check('no crash in the checks', false, e.message.split('\n')[0]);
  }
  check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
}

const port = await freePort();
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
try {
  await waitHttp(`http://127.0.0.1:${port}/index.html`);
  for (const e of ENGINES) await run(e, `http://127.0.0.1:${port}`);
} finally {
  process.kill(srv.pid);
}
console.log('\n== summary');
let bad = 0;
for (const [e, list] of Object.entries(results)) {
  const f = list.filter(r => !r.ok);
  bad += f.length;
  console.log(`${e}: ${list.length - f.length}/${list.length} passed${f.length ? ' — failed: ' + f.map(r => r.name).join('; ') : ''}`);
}
process.exit(bad ? 1 : 0);
