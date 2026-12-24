// Plays every level for a few seconds with 2 and with 4 players and reports errors and broken physics (NaN).
// The looks take turns; LOOK=orange (or comics, arcade, crayon) plays every level in that one.
// Run from the repo folder:  node tools/sweep-levels.mjs [chromium firefox webkit]
// Needs Playwright somewhere on disk; set PLAYWRIGHT_DIR to a folder whose node_modules has it
// (default: ~/Documents/games/gameon). Nothing is installed.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PW_DIR = process.env.PLAYWRIGHT_DIR || path.join(os.homedir(), 'Documents/games/gameon');
const require = createRequire(path.join(PW_DIR, 'package.json'));
const pw = require('playwright');
const ENGINES = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium'];

function freePort() {
  return new Promise((res, rej) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); s.on('error', rej); });
}
async function waitHttp(url) {
  for (let i = 0; i < 50; i++) { try { const r = await fetch(url); if (r.ok) return; } catch (e) {} await new Promise(r => setTimeout(r, 100)); }
  throw new Error('server did not start');
}

async function sweep(engine, base) {
  const browser = await pw[engine].launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(base + '/index.html');
  await page.waitForFunction(() => window.__tb && window.__tb.G);
  const out = await page.evaluate(async only => {
    const T = window.__tb, res = [], SK = ['orange', 'comics', 'arcade', 'crayon'];
    document.querySelector('#menu').hidden = true;
    const real = console.error; let last = null;
    console.error = (...a) => { last = String(a[0] && a[0].stack || a[0]); real(...a); };
    let n = 0;
    const run = async (label, setup) => {
      last = null; let err = null;
      T.settings.skin = only || SK[n++ % SK.length];
      try {
        setup();
        // about 12 seconds of play, drawn every half second, with the computer at the controls
        T.G.autoplay = true;
        for (let k = 0; k < 24; k++) { T.frame(30); if (T.G.phase === 'over') break; }
        T.G.autoplay = false;
      } catch (e) { err = String(e.stack || e).split('\n').slice(0, 2).join(' '); }
      const rs = T.getRags().filter(r => r.team < 2);
      const nan = rs.some(r => r.list.some(q => !isFinite(q.x) || !isFinite(q.y)));
      res.push({ label, err: err || last || '', nan, four: !!T.G.four, phase: T.G.phase });
      await new Promise(r => setTimeout(r)); // a breath between levels, so the browser can give memory back
    };
    for (const four of [false, true]) {
      Object.assign(T.settings, { mode: '2p', four, more: true, rounds: 0, pileRounds: 0, target: 0 });
      const tag = four ? '4P' : '2P';
      for (const [i, m] of T.MINIS.entries()) await run(`${tag} party ${i + 1} ${m.id}`, () => { T.settings.engine = m.engine || 'bounce'; T.settings.game = 'party'; T.settings.mini = i; T.startGame(); });
      for (const g of ['battle', 'survival', 'pileup', 'endless', 'chaos']) await run(`${tag} ${g}`, () => { T.settings.engine = 'bounce'; T.settings.game = g; T.startGame(); });
    }
    console.error = real;
    return res;
  }, process.env.LOOK || '');
  await browser.close();
  return { out, errs };
}

const port = await freePort();
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
let bad = 0;
try {
  await waitHttp(`http://127.0.0.1:${port}/index.html`);
  for (const e of ENGINES) {
    const { out, errs } = await sweep(e, `http://127.0.0.1:${port}`);
    const probs = out.filter(r => r.err || r.nan);
    for (const r of probs) console.log(`  PROBLEM  ${r.label}: ${r.nan ? 'NaN ' : ''}${r.err}`);
    const uniq = [...new Set(errs)];
    for (const m of uniq.slice(0, 10)) console.log('  console: ' + m.split('\n')[0]);
    console.log(`${e}: ${out.length} runs (${out.filter(r => r.label.startsWith('2P')).length} with 2 players, ${out.filter(r => r.label.startsWith('4P')).length} with 4), ${probs.length} with problems, ${errs.length} console errors`);
    bad += probs.length + errs.length;
  }
} finally {
  process.kill(srv.pid);
}
process.exit(bad ? 1 : 0);
