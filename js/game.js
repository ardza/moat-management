/* Moat Management - core game */
(function () {
  'use strict';
  const D = window.DATA, CARDS = D.CARDS, ENEMIES = D.ENEMIES, Art = window.Art, Snd = window.Snd;
  const COLS = 5, ROWS = 6, HAND = 4;

  // ---------- save ----------
  const SAVE_KEY = 'moat-management-v1';
  function defSave() { return { best: 0, bestWave: 0, runs: 0, kills: 0, merges: 0, bosses: 0, muted: false, unlocked: {}, seenHow: false }; }
  function loadSave() {
    let s = defSave();
    try { const j = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (j) s = Object.assign(s, j); } catch (e) { }
    D.START_UNLOCKED.forEach(k => s.unlocked[k] = true);
    return s;
  }
  let save = loadSave();
  function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { } }
  function isUnlocked(id) { return !!save.unlocked[id]; }
  function checkUnlocks() {
    const out = [];
    for (const id in D.UNLOCKS) if (!save.unlocked[id] && D.UNLOCKS[id](save)) { save.unlocked[id] = true; out.push(id); }
    if (out.length) writeSave();
    return out;
  }
  Snd.muted = !!save.muted;

  // ---------- canvas / layout ----------
  const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
  let L = {}, bgCanvas = null, dpr = 1;
  function layout() {
    const W = window.innerWidth, H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    const probe = document.getElementById('safe');
    const safeB = probe ? (parseFloat(getComputedStyle(probe).paddingBottom) || 0) : 0;
    const safeT = probe ? (parseFloat(getComputedStyle(probe).paddingTop) || 0) : 0;
    const hudH = 54 + safeT;
    const handH = Math.max(124, Math.min(172, H * 0.21)) + safeB;
    const keepH = 30;
    const avail = H - hudH - handH - keepH - 6;
    const cell = Math.floor(Math.min(W / COLS, avail / ROWS));
    const bw = cell * COLS, bh = cell * ROWS;
    const bx = Math.round((W - bw) / 2);
    const by = Math.round(hudH + Math.max(0, (avail - bh) / 2));
    const handY = H - handH, energyH = 24, gap = 8;
    const cw = Math.floor((W - gap * (HAND + 1)) / HAND), ch = handH - safeB - energyH - 22;
    L = { W, H, cell, bw, bh, bx, by, hudH, keepY: by + bh, keepH, handY, handH, energyY: handY + 4, energyH, cw, ch, gap, safeT, safeB, cards: [], btn: {} };
    for (let i = 0; i < HAND; i++) L.cards.push({ x: gap + i * (cw + gap), y: handY + energyH + 16, w: cw, h: ch });
    const bs = 44, bpad = 8;
    L.btn.pause = { x: W - bs - bpad, y: safeT + 5, w: bs, h: bs };
    L.btn.speed = { x: W - 2 * bs - bpad - 6, y: safeT + 5, w: bs, h: bs };
    L.btn.mute = { x: W - 3 * bs - bpad - 12, y: safeT + 5, w: bs, h: bs };
    buildBg();
  }
  function buildBg() {
    bgCanvas = document.createElement('canvas'); bgCanvas.width = canvas.width; bgCanvas.height = canvas.height;
    const c = bgCanvas.getContext('2d'); c.scale(dpr, dpr);
    const g = c.createLinearGradient(0, 0, 0, L.H); g.addColorStop(0, '#171a38'); g.addColorStop(1, '#0c0e20');
    c.fillStyle = g; c.fillRect(0, 0, L.W, L.H);
    // board
    for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
      c.fillStyle = (r + q) % 2 ? '#222c52' : '#1c2547';
      c.fillRect(L.bx + q * L.cell, L.by + r * L.cell, L.cell, L.cell);
    }
    // speckle
    let sd = 7; const sr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 260; i++) { c.fillStyle = sr() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.10)'; const w = 2 + sr() * 5; c.fillRect(L.bx + sr() * L.bw, L.by + sr() * L.bh, w, w * (0.5 + sr())); }
    // lane hints
    c.strokeStyle = 'rgba(120,150,255,0.13)'; c.lineWidth = 1;
    for (let q = 0; q <= COLS; q++) { c.beginPath(); c.moveTo(L.bx + q * L.cell + 0.5, L.by); c.lineTo(L.bx + q * L.cell + 0.5, L.by + L.bh); c.stroke(); }
    for (let r = 0; r <= ROWS; r++) { c.beginPath(); c.moveTo(L.bx, L.by + r * L.cell + 0.5); c.lineTo(L.bx + L.bw, L.by + r * L.cell + 0.5); c.stroke(); }
    c.strokeStyle = '#3a4a8a'; c.lineWidth = 3; c.strokeRect(L.bx - 1.5, L.by - 1.5, L.bw + 3, L.bh + 3);
    // spawn gate at top
    const gy = L.by - 14;
    c.fillStyle = '#2a1830'; c.fillRect(L.bx - 4, gy, L.bw + 8, 14);
    c.fillStyle = '#6a2a55';
    for (let q = 0; q < COLS; q++) { c.beginPath(); c.moveTo(L.bx + q * L.cell + L.cell * 0.2, gy + 14); c.lineTo(L.bx + q * L.cell + L.cell * 0.5, gy + 2); c.lineTo(L.bx + q * L.cell + L.cell * 0.8, gy + 14); c.fill(); }
    // keep wall
    const ky = L.keepY;
    c.fillStyle = '#4a4f66'; c.fillRect(L.bx - 4, ky, L.bw + 8, L.keepH);
    c.fillStyle = '#5d637c';
    for (let q = 0; q < COLS * 2; q++) c.fillRect(L.bx - 4 + q * (L.bw + 8) / (COLS * 2) + 2, ky - 5, (L.bw + 8) / (COLS * 2) - 4, 7);
    // hand backdrop
    c.fillStyle = 'rgba(8,10,24,0.85)'; c.fillRect(0, L.handY - 2, L.W, L.handH + 2);
    c.fillStyle = '#2b3566'; c.fillRect(0, L.handY - 2, L.W, 2);
  }

  // ---------- util ----------
  const rnd = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function vib(p) { try { if (navigator.vibrate && !save.muted) navigator.vibrate(p); } catch (e) { } }
  const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  // ---------- run state ----------
  let R = null, screen = 'title', paused = false, speed = 1, drag = null, selected = -1, idleT = 0;
  const FX = { parts: [], pops: [], bolts: [], flames: [], rings: [], shake: 0, flashRed: 0, flashWhite: 0 };

  function newRun() {
    R = {
      wave: 0, score: 0, shownScore: 0, keep: 20, keepMax: 20, energy: 4, energyMax: 6, energyFlash: 0,
      grid: [], enemies: [], projs: [], deck: D.START_DECK.slice(), draw: [], discard: [], hand: [],
      relics: {}, phase: 'prep', phaseT: 0, spawn: [], spawnI: 0, waveT: 0, uid: 1, kills: 0, merges: 0, savedKills: 0, savedMerges: 0,
      banner: null, tipT: 0, played: 0, dmgMul: 1, regen: 0.46, dead: false, waveName: '', toast: null, bossKilled: 0, over: false, placedAny: false
    };
    for (let r = 0; r < ROWS; r++) { R.grid.push(new Array(COLS).fill(null)); }
    R.draw = shuffle(R.deck.slice());
    for (let i = 0; i < HAND; i++) R.hand.push({ id: null, refill: 0.15 + i * 0.12, born: 0 });
    FX.parts.length = FX.pops.length = FX.bolts.length = FX.flames.length = FX.rings.length = 0; FX.shake = 0; FX.flashRed = 0;
    selected = -1; drag = null; paused = false;
    startWave();
  }

  function recomputeRegen() { R.regen = 0.46 * (R.relics.espresso ? 1.25 : 1); }
  function drawOne() {
    if (!R.draw.length) { if (!R.discard.length) return null; R.draw = shuffle(R.discard); R.discard = []; }
    return R.draw.pop();
  }

  // ---------- waves ----------
  function genWave(n) {
    const boss = n % 5 === 0, tier = n / 5;
    const scale = 1 + 0.32 * (n - 1) + 0.04 * (n - 1) * (n - 1);
    const types = Object.keys(D.ENEMY_FROM).filter(k => D.ENEMY_FROM[k] <= n);
    let budget = 3 + n * 3.8 + 0.2 * n * n; if (boss) budget *= 0.55;
    const dur = Math.min(98, 40 + n * 5.5);
    const list = [];
    if (boss) list.push({ t: 2.5, type: tier % 2 === 1 ? 'boss1' : 'boss2', lane: 2, scale: 1 + 0.5 * Math.floor((tier - 1) / 2) });
    let guard = 0;
    while (budget > 0.5 && guard++ < 200) {
      // weights favour cheaper units, newest unit gets a bump
      const w = types.map(k => (1 / ENEMIES[k].cost) * (k === types[types.length - 1] && types.length > 1 ? 1.6 : 1) * (ENEMIES[k].cost <= budget ? 1 : 0));
      const sum = w.reduce((a, b) => a + b, 0); if (sum <= 0) break;
      let x = rnd() * sum, ti = 0; for (; ti < w.length; ti++) { x -= w[ti]; if (x <= 0) break; }
      ti = Math.min(ti, types.length - 1);
      const type = types[ti], cluster = rnd() < 0.35 ? 2 + Math.floor(rnd() * 2) : 1;
      const lane0 = Math.floor(rnd() * COLS), t0 = 1 + rnd() * (dur - 6);
      for (let k = 0; k < cluster && budget >= ENEMIES[type].cost; k++) {
        budget -= ENEMIES[type].cost;
        list.push({ t: t0 + k * 0.7, type, lane: clamp(lane0 + (cluster > 1 ? Math.floor(rnd() * 3) - 1 : 0), 0, COLS - 1), scale });
      }
    }
    list.sort((a, b) => a.t - b.t);
    return list;
  }
  function startWave() {
    R.wave++;
    R.spawn = genWave(R.wave); R.spawnI = 0; R.waveT = 0;
    R.phase = 'prep'; R.phaseT = R.wave === 1 ? 7 : 4.5;
    R.energy = Math.min(R.energyMax, R.energy + 2);
    R.waveName = D.WAVE_NAMES[(R.wave - 1) % D.WAVE_NAMES.length];
    const boss = R.wave % 5 === 0;
    if (boss) {
      const b = D.BOSS_INTRO[R.spawn.find(x => ENEMIES[x.type].boss).type];
      R.banner = { title: b[0], sub: b[1], t: 0, dur: 3.4, color: '#ff5a5a' }; Snd.play('boss'); FX.shake = Math.max(FX.shake, 0.6);
    } else {
      R.banner = { title: 'WAVE ' + R.wave, sub: R.waveName, t: 0, dur: 2.4, color: '#ffd24a' }; Snd.play('wave');
    }
    if (R.relics.intern) {
      const empt = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!R.grid[r][c]) empt.push([r, c]);
      if (empt.length) { const [r, c] = pick(empt); placeUnit('archer', r, c, true); }
    }
  }
  function spawnEnemy(type, lane, scale, y) {
    const def = ENEMIES[type];
    const hp = def.hp * (def.boss ? scale : scale) * (type === 'slimelet' ? 1 : 1);
    const e = { id: R.uid++, type, def, col: lane, y: y == null ? -0.9 : y, hp, maxhp: hp, slow: 0, slowT: 0, freeze: 0, flash: 0, t: rnd() * 5, jit: (rnd() - 0.5) * 0.3, spd: 1 + (R.wave * 0.008), lastTrap: 0, cd: def.summon || def.breath || 2.5, dead: false, scale };
    if (def.boss) e.jit = 0;
    R.enemies.push(e); return e;
  }

  // ---------- fx helpers (board cell units) ----------
  function burst(x, y, color, n, spd, life, size, g) {
    for (let i = 0; i < n; i++) {
      if (FX.parts.length > 420) FX.parts.shift();
      const a = rnd() * 6.283, s = spd * (0.3 + rnd() * 0.9);
      FX.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.6 + rnd() * 0.6), max: life, color, size: size * (0.6 + rnd() * 0.8), g: g == null ? 2 : g });
    }
  }
  function ring(x, y, color, r, life) { FX.rings.push({ x, y, color, r, t: 0, life: life || 0.4 }); }
  function popText(x, y, text, color, size) {
    if (FX.pops.length > 40) FX.pops.shift();
    FX.pops.push({ x: x + (rnd() - 0.5) * 0.25, y, text: String(text), color: color || '#fff', size: size || 1, t: 0, life: 0.8 });
  }
  function shake(a) { FX.shake = Math.min(1.2, Math.max(FX.shake, a)); }

  // ---------- combat ----------
  function dmgMul(u) { return R.dmgMul * (1 + (u ? u.buff : 0)); }
  function hurt(e, dmg, color) {
    if (e.dead) return;
    let d = dmg; if (e.def.armor) d = Math.max(1, d - e.def.armor);
    e.hp -= d; e.flash = 1;
    if (d >= 3 || rnd() < 0.3) popText(e.col + 0.5 + e.jit, e.y - 0.2, Math.round(d), color || '#fff', d >= 20 ? 1.5 : d >= 9 ? 1.2 : 0.9);
    Snd.play('hit');
    if (e.hp <= 0) killEnemy(e);
  }
  function killEnemy(e) {
    if (e.dead) return; e.dead = true;
    R.kills++; R.score += e.def.boss ? 0 : 10;
    const x = e.col + 0.5 + e.jit, y = e.y;
    burst(x, y, '#ffe9a0', e.def.boss ? 40 : 10, e.def.boss ? 6 : 3.2, 0.6, 0.12, 4);
    burst(x, y, e.type === 'slime' || e.type === 'slimelet' ? '#4aa8e0' : e.type === 'bat' ? '#7a4fd0' : '#5fbf4a', e.def.boss ? 40 : 8, 3, 0.7, 0.1, 5);
    ring(x, y, '#fff', e.def.boss ? 2.6 : 0.8, 0.35);
    Snd.play('kill'); vib(e.def.boss ? [60, 40, 90] : 8);
    if (e.def.boss) { shake(1); R.bossKilled++; FX.flashWhite = 0.6; popText(x, y, 'BOSS DOWN', '#ffd24a', 2); }
    else if (e.def.split) { for (let i = 0; i < 2; i++) { const s = spawnEnemy('slimelet', e.col, e.scale, e.y - 0.1 + i * 0.1); s.jit = (i ? 1 : -1) * 0.2; } }
  }
  function unitKill(u) {
    R.grid[u.r][u.c] = null; u.dead = true;
    burst(u.c + 0.5, u.r + 0.5, '#9aa4c4', 12, 3, 0.6, 0.1, 5); ring(u.c + 0.5, u.r + 0.5, '#ccd', 0.7, 0.3); shake(0.25); Snd.play('trap');
    recomputeBuffs();
  }
  function reachKeep(e) {
    e.dead = true; const dmg = e.def.boss ? R.keep : e.def.keep;
    R.keep -= dmg; FX.flashRed = 0.6; shake(e.def.boss ? 1 : 0.55); Snd.play('keepHit'); vib([40, 30, 60]);
    const x = e.col + 0.5, y = ROWS - 0.1;
    burst(x, y, '#ff5a5a', 14, 3.5, 0.6, 0.12, 3); popText(x, y - 0.4, '-' + dmg, '#ff6a6a', 1.6);
    if (R.keep <= 0 && !R.over) { R.keep = 0; gameOver(); }
  }
  function bestTarget(u, range) {
    let best = null, ux = u.c + 0.5, uy = u.r + 0.5;
    for (const e of R.enemies) {
      if (e.dead || e.y < -0.35) continue;
      const dx = e.col + 0.5 + e.jit - ux, dy = e.y - uy;
      if (dx * dx + dy * dy <= range * range && (!best || e.y > best.y)) best = e;
    }
    return best;
  }
  function addProj(x, y, target, dmg, kind, splash, speed) {
    R.projs.push({ x, y, target, dmg, kind, splash: splash || 0, speed: speed || 13, tx: target.col + 0.5 + target.jit, ty: target.y });
  }
  function updateUnit(u, dt) {
    u.flash = Math.max(0, u.flash - dt * 5); u.born = Math.min(1, u.born + dt * 4);
    const card = CARDS[u.type], i = u.lvl - 1;
    if (u.kind === 'trap') return;
    if (u.type === 'archer' || u.type === 'cannon') {
      u.cd -= dt;
      if (u.cd <= 0) {
        const tg = bestTarget(u, card.range[i]);
        if (tg) {
          u.cd = card.rate[i] / (1 + u.buff);
          if (u.type === 'archer') { addProj(u.c + 0.5, u.r + 0.4, tg, card.dmg[i] * dmgMul(u), 'arrow', 0, 14); Snd.play('shoot'); }
          else { addProj(u.c + 0.5, u.r + 0.4, tg, card.dmg[i] * dmgMul(u), 'ball', card.splash[i], 9); Snd.play('cannon'); shake(0.08); }
          u.recoil = 1;
        } else u.cd = 0.08;
      }
    } else if (u.type === 'frost') {
      u.cd -= dt;
      if (u.cd <= 0) {
        let any = false;
        for (const e of R.enemies) {
          if (e.dead || e.y < -0.3) continue;
          const dx = e.col + 0.5 + e.jit - (u.c + 0.5), dy = e.y - (u.r + 0.5);
          if (dx * dx + dy * dy <= card.range[i] * card.range[i]) {
            any = true; const sl = e.def.boss ? card.slow[i] * 0.6 : card.slow[i];
            e.slow = Math.max(e.slow, sl); e.slowT = 1.4; hurt(e, card.dmg[i] * dmgMul(u), '#9fe0ff');
          }
        }
        u.cd = card.rate[i] / (1 + u.buff);
        if (any) { ring(u.c + 0.5, u.r + 0.5, '#7fd6ff', card.range[i], 0.5); Snd.play('frost'); }
      }
    } else if (u.type === 'ballista') {
      u.cd -= dt;
      if (u.cd <= 0) {
        const hit = R.enemies.filter(e => !e.dead && e.col === u.c && e.y > -0.3 && e.y <= u.r + 0.65);
        if (hit.length) {
          u.cd = card.rate[i] / (1 + u.buff);
          FX.bolts.push({ pts: [[u.c + 0.5, u.r + 0.2], [u.c + 0.5, -0.5]], t: 0, life: 0.22, color: '#ffe9a0', w: 5, straight: true });
          for (const e of hit) hurt(e, card.dmg[i] * dmgMul(u), '#ffe9a0');
          Snd.play('ballista'); shake(0.12); u.recoil = 1;
        } else u.cd = 0.1;
      }
    }
    if (u.recoil) u.recoil = Math.max(0, u.recoil - dt * 6);
  }
  function updateProjs(dt) {
    for (const p of R.projs) {
      if (p.target && !p.target.dead) { p.tx = p.target.col + 0.5 + p.target.jit; p.ty = p.target.y; }
      const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), step = p.speed * dt;
      p.a = Math.atan2(dy, dx);
      if (d <= step + 0.12) {
        p.done = true;
        if (p.kind === 'ball') {
          for (const e of R.enemies) { if (e.dead) continue; const ex = e.col + 0.5 + e.jit - p.tx, ey = e.y - p.ty; if (ex * ex + ey * ey <= p.splash * p.splash) hurt(e, p.dmg, '#ffb36a'); }
          burst(p.tx, p.ty, '#ffb36a', 10, 3.5, 0.45, 0.12, 2); ring(p.tx, p.ty, '#ffb36a', p.splash, 0.3); Snd.play('boom');
        } else if (p.target && !p.target.dead) { hurt(p.target, p.dmg); burst(p.tx, p.ty, '#fff', 3, 2, 0.3, 0.07, 0); }
      } else { p.x += dx / d * step; p.y += dy / d * step; }
    }
    R.projs = R.projs.filter(p => !p.done);
  }
  function updateEnemy(e, dt) {
    e.t += dt; e.flash = Math.max(0, e.flash - dt * 6);
    if (e.freeze > 0) { e.freeze -= dt; return; }
    if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slow = 0; }
    const def = e.def;
    if (def.healer) {
      e.cd -= dt;
      if (e.cd <= 0) {
        e.cd = 2.6; let n = 0;
        for (const o of R.enemies) { if (o.dead || o === e || o.hp >= o.maxhp) continue; const dx = o.col - e.col, dy = o.y - e.y; if (dx * dx + dy * dy <= 2.6) { o.hp = Math.min(o.maxhp, o.hp + 9 + o.maxhp * 0.06); n++; popText(o.col + 0.5, o.y - 0.3, '+', '#7dffb3', 1); } }
        if (n) ring(e.col + 0.5 + e.jit, e.y, '#7dffb3', 1.5, 0.4);
      }
    }
    if (def.summon && e.y > -0.2) {
      e.cd -= dt;
      if (e.cd <= 0) { e.cd = def.summon; const l = Math.floor(rnd() * COLS); spawnEnemy('intern', l, e.scale * 1.0 + R.wave * 0.04, Math.max(-0.9, e.y - 0.4)); ring(e.col + 0.5, e.y, '#ff5a5a', 1.4, 0.4); Snd.play('zap'); popText(e.col + 0.5, e.y - 0.8, 'Circling back!', '#ffb0b0', 1); }
    }
    if (def.breath && e.y > 0) {
      e.cd -= dt;
      if (e.cd <= 0) {
        e.cd = def.breath; const col = e.col, r0 = Math.max(0, Math.floor(e.y) + 1);
        FX.flames.push({ col, r0, t: 0, life: 0.7 }); Snd.play('boom'); shake(0.6);
        for (let r = r0; r < ROWS; r++) { const u = R.grid[r][col]; if (u) { u.hp -= 28; u.flash = 1; burst(col + 0.5, r + 0.5, '#ff8a3a', 8, 3, 0.5, 0.12, -1); if (u.hp <= 0) unitKill(u); } }
      }
    }
    let blocked = null;
    const fr = Math.floor(e.y + 0.45);
    if (!def.fly && fr >= 0 && fr < ROWS) { const u = R.grid[fr][e.col]; if (u && u.kind !== 'trap') blocked = u; }
    if (blocked) {
      blocked.hp -= def.dps * dt; blocked.flash = 1;
      e.atk = (e.atk || 0) + dt; if (e.atk > 0.45) { e.atk = 0; burst(blocked.c + 0.5, blocked.r + 0.3, '#ffcf8a', 2, 2, 0.3, 0.07, 3); Snd.play('hit'); }
      if (blocked.hp <= 0) unitKill(blocked);
    } else {
      let spd = def.speed * 1.2 * e.spd * (1 - e.slow) * (R.relics.directions ? 0.88 : 1);
      e.y += spd * dt;
      const row = Math.floor(e.y);
      if (!def.fly && row >= 0 && row < ROWS) {
        const u = R.grid[row][e.col];
        if (u && u.kind === 'trap' && e.lastTrap !== u.id) {
          e.lastTrap = u.id; const card = CARDS.trap, i = u.lvl - 1;
          hurt(e, card.dmg[i] * R.dmgMul, '#ffd24a'); u.charges--; u.flash = 1; Snd.play('trap'); burst(e.col + 0.5, row + 0.5, '#d8dce4', 6, 3, 0.35, 0.09, 4);
          if (u.charges <= 0) unitKill(u);
        }
      }
      if (e.y + 0.45 >= ROWS) reachKeep(e);
    }
  }

  // ---------- units / board ----------
  function recomputeBuffs() {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const u = R.grid[r][c]; if (u) u.buff = 0; }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const b = R.grid[r][c]; if (!b || b.type !== 'banner') continue;
      const v = CARDS.banner.buff[b.lvl - 1];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue; const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= ROWS || cc >= COLS) continue;
        const u = R.grid[rr][cc]; if (u) u.buff = Math.min(1.2, u.buff + v);
      }
    }
  }
  function makeUnit(type, r, c) {
    const card = CARDS[type];
    return { id: R.uid++, type, kind: card.kind === 'trap' ? 'trap' : 'unit', lvl: 1, r, c, hp: card.hp ? card.hp[0] : 1, maxhp: card.hp ? card.hp[0] : 1, cd: 0.3, buff: 0, flash: 0, born: 0, charges: card.charges ? card.charges[0] : 0, recoil: 0, dead: false };
  }
  function levelUp(u) {
    u.lvl++; const card = CARDS[u.type], i = u.lvl - 1;
    if (card.hp) { u.maxhp = card.hp[i]; u.hp = u.maxhp; }
    if (card.charges) u.charges = card.charges[i];
    u.born = 0.3; u.flash = 1;
  }
  function placeUnit(type, r, c, free) {
    const ex = R.grid[r][c], x = c + 0.5, y = r + 0.5;
    if (ex && ex.type === type && ex.lvl < 3) {
      levelUp(ex); R.merges++; Snd.play('merge'); vib([15, 20, 25]);
      burst(x, y, '#ffe27a', 16, 4, 0.6, 0.11, 1); ring(x, y, '#ffe27a', 1.0, 0.4); popText(x, y - 0.4, 'LV ' + ex.lvl, '#ffe27a', 1.4); shake(0.25);
      recomputeBuffs(); tryFuse(r, c); return ex;
    }
    const u = makeUnit(type, r, c); R.grid[r][c] = u;
    burst(x, y + 0.2, '#b9c6ff', 8, 2.5, 0.4, 0.1, 3); ring(x, y, '#b9c6ff', 0.7, 0.3);
    Snd.play('place'); vib(12); shake(0.1);
    recomputeBuffs(); tryFuse(r, c); return u;
  }
  function tryFuse(r, c) {
    for (let guard = 0; guard < 4; guard++) {
      const u = R.grid[r][c]; if (!u || u.lvl >= 3) return;
      const seen = new Set([r * 10 + c]), q = [[r, c]], grp = [];
      while (q.length) {
        const [a, b] = q.shift(); grp.push([a, b]);
        for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const na = a + da, nb = b + db; if (na < 0 || nb < 0 || na >= ROWS || nb >= COLS || seen.has(na * 10 + nb)) continue;
          const o = R.grid[na][nb]; if (o && o.type === u.type && o.lvl === u.lvl) { seen.add(na * 10 + nb); q.push([na, nb]); }
        }
      }
      if (grp.length < 3) return;
      const take = grp.slice(0, 3);
      for (const [a, b] of take) {
        if (a === r && b === c) continue;
        R.grid[a][b] = null; burst(b + 0.5, a + 0.5, '#ffe27a', 6, 2, 0.4, 0.09, 0);
        FX.bolts.push({ pts: [[b + 0.5, a + 0.5], [c + 0.5, r + 0.5]], t: 0, life: 0.3, color: '#ffe27a', w: 4, straight: true });
      }
      levelUp(u); R.merges++; R.energy = Math.min(R.energyMax, R.energy + 1);
      Snd.play('fuse'); vib([20, 30, 20, 30, 40]); shake(0.45);
      burst(c + 0.5, r + 0.5, '#fff6a8', 26, 5, 0.8, 0.13, 0); ring(c + 0.5, r + 0.5, '#fff6a8', 1.8, 0.5);
      popText(c + 0.5, r + 0.1, 'FUSE! LV ' + u.lvl, '#fff6a8', 1.7); popText(c + 0.5, r + 0.7, '+1 energy', '#ffe27a', 0.9);
      recomputeBuffs();
    }
  }

  // ---------- cards ----------
  function cardCost(c) { return c.cost; }
  function validTarget(card, r, c) {
    if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return false;
    if (card.kind === 'spell') return true;
    const u = R.grid[r][c];
    if (!u) return true;
    return u.type === card.id && u.lvl < 3;
  }
  function needsTarget(card) { return card.kind !== 'spell' || !!card.target; }
  function playCard(slot, r, c) {
    if (!R || R.over || paused || (R.phase !== 'prep' && R.phase !== 'fight')) return false;
    const s = R.hand[slot]; if (!s || !s.id) return false;
    const card = CARDS[s.id];
    if (R.energy + 1e-6 < cardCost(card)) { R.energyFlash = 1; Snd.play('err'); vib(30); popText(3, ROWS - 0.3, 'Need ' + cardCost(card) + ' energy', '#ff8a8a', 1.1); return false; }
    if (needsTarget(card) && !validTarget(card, r, c)) { Snd.play('err'); vib(20); return false; }
    R.energy -= cardCost(card); R.played++;
    const x = c + 0.5, y = r + 0.5;
    if (card.kind !== 'spell') { placeUnit(card.id, r, c); R.placedAny = true; }
    else castSpell(card, r, c);
    R.discard.push(s.id); s.id = null; s.refill = 0.32; s.born = 0;
    return true;
  }
  function castSpell(card, r, c) {
    switch (card.id) {
      case 'bomb': {
        const x = c + 0.5, y = r + 0.5;
        for (const e of R.enemies) { if (e.dead) continue; const dx = e.col + 0.5 + e.jit - x, dy = e.y - y; if (dx * dx + dy * dy <= card.radius * card.radius) hurt(e, card.dmg * R.dmgMul, '#ffb36a'); }
        burst(x, y, '#ff9a3a', 30, 5.5, 0.7, 0.16, 1); burst(x, y, '#ffe9a0', 16, 3, 0.5, 0.12, 0); ring(x, y, '#ffb36a', card.radius, 0.45); ring(x, y, '#fff', card.radius * 0.6, 0.3);
        shake(0.8); FX.flashWhite = 0.25; Snd.play('boom'); vib([40, 20, 70]);
        // bombs also hurt your own stuff slightly? no. Mercy.
        break;
      }
      case 'zap': {
        const t = R.enemies.filter(e => !e.dead && e.y > -0.3).sort((a, b) => b.y - a.y).slice(0, card.chain);
        let prev = [2.5, ROWS + 0.2];
        for (const e of t) { const p = [e.col + 0.5 + e.jit, e.y]; FX.bolts.push({ pts: jag(prev, p), t: 0, life: 0.3, color: '#fff8a0', w: 4 }); prev = p; hurt(e, card.dmg * R.dmgMul, '#fff8a0'); burst(p[0], p[1], '#fff8a0', 8, 3, 0.4, 0.08, 0); }
        if (!t.length) popText(2.5, ROWS / 2, 'Nobody to zap', '#fff8a0', 1);
        Snd.play('zap'); shake(0.3); vib(25);
        break;
      }
      case 'mend': {
        for (let rr = 0; rr < ROWS; rr++) for (let cc = 0; cc < COLS; cc++) { const u = R.grid[rr][cc]; if (u && u.maxhp > 1) { u.hp = Math.min(u.maxhp, u.hp + u.maxhp * card.heal); burst(cc + 0.5, rr + 0.5, '#7dffb3', 5, 1.5, 0.7, 0.09, -2); } }
        R.keep = Math.min(R.keepMax, R.keep + 2); popText(2.5, ROWS - 0.3, '+2 keep', '#7dffb3', 1.3);
        Snd.play('heal'); vib(20);
        break;
      }
      case 'coffee': R.energy = Math.min(R.energyMax, R.energy + card.gain); popText(2.5, ROWS - 0.2, '+2 energy. Jitters.', '#ffd24a', 1.2); Snd.play('coffee'); vib(15); burst(2.5, ROWS - 0.2, '#ffd24a', 14, 3, 0.6, 0.1, -1); break;
      case 'stall': for (const e of R.enemies) if (!e.dead) e.freeze = e.def.boss ? card.secs * 0.5 : card.secs; FX.flashWhite = 0.2; popText(2.5, ROWS / 2, 'Meeting in progress…', '#cfe0ff', 1.3); Snd.play('stall'); vib(25); break;
      case 'brain': {
        for (const s of R.hand) if (s.id) { R.discard.push(s.id); s.id = null; }
        R.hand.forEach((s, i) => { s.refill = 0.15 + i * 0.1; s.born = 0; });
        popText(2.5, ROWS - 0.3, 'Synergy!', '#ff9ec6', 1.3); Snd.play('coffee'); break;
      }
    }
  }
  function jag(a, b) {
    const pts = [a], n = 7;
    for (let i = 1; i < n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t + (rnd() - 0.5) * 0.5, a[1] + (b[1] - a[1]) * t + (rnd() - 0.5) * 0.3]); }
    pts.push(b); return pts;
  }

  // ---------- main update ----------
  function update(dt) {
    if (!R || R.over) return;
    if (R.banner) { R.banner.t += dt; if (R.banner.t > R.banner.dur) R.banner = null; }
    R.shownScore += (R.score - R.shownScore) * Math.min(1, dt * 8);
    R.energyFlash = Math.max(0, R.energyFlash - dt * 3);
    if (R.phase === 'prep' || R.phase === 'fight') {
      R.energy = Math.min(R.energyMax, R.energy + R.regen * dt);
      for (const s of R.hand) {
        if (s.id == null) { s.refill -= dt; if (s.refill <= 0) { const id = drawOne(); if (id) { s.id = id; s.born = 0; Snd.play('draw'); } else s.refill = 0.5; } }
        else s.born = Math.min(1, s.born + dt * 4);
      }
    }
    if (R.phase === 'prep') {
      R.phaseT -= dt;
      if (R.phaseT <= 0) { R.phase = 'fight'; }
    } else if (R.phase === 'fight') {
      R.waveT += dt;
      while (R.spawnI < R.spawn.length && R.spawn[R.spawnI].t <= R.waveT) { const s = R.spawn[R.spawnI++]; spawnEnemy(s.type, s.lane, s.scale); if (ENEMIES[s.type].boss) shake(0.5); }
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const u = R.grid[r][c]; if (u) updateUnit(u, dt); }
      for (const e of R.enemies) if (!e.dead) updateEnemy(e, dt);
      updateProjs(dt);
      R.enemies = R.enemies.filter(e => !e.dead);
      if (!R.over && R.spawnI >= R.spawn.length && R.enemies.length === 0) waveClear();
    } else if (R.phase === 'clear') {
      R.phaseT -= dt; if (R.phaseT <= 0) openReward();
    }
    // idle unit anim even in prep
    if (R.phase === 'prep') for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const u = R.grid[r][c]; if (u) { u.born = Math.min(1, u.born + dt * 4); u.flash = Math.max(0, u.flash - dt * 5); } }
  }
  function updateFx(dt) {
    for (const p of FX.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
    FX.parts = FX.parts.filter(p => p.life > 0);
    for (const p of FX.pops) { p.t += dt; p.y -= dt * 0.9; }
    FX.pops = FX.pops.filter(p => p.t < p.life);
    for (const b of FX.bolts) b.t += dt; FX.bolts = FX.bolts.filter(b => b.t < b.life);
    for (const b of FX.flames) b.t += dt; FX.flames = FX.flames.filter(b => b.t < b.life);
    for (const b of FX.rings) b.t += dt; FX.rings = FX.rings.filter(b => b.t < b.life);
    FX.shake = Math.max(0, FX.shake - dt * 2.6); FX.flashRed = Math.max(0, FX.flashRed - dt * 1.6); FX.flashWhite = Math.max(0, FX.flashWhite - dt * 2.4);
  }

  function waveClear() {
    R.phase = 'clear'; R.phaseT = 1.7;
    const boss = R.wave % 5 === 0;
    R.score += 100 * R.wave + (boss ? 500 : 0);
    if (boss) save.bosses++;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const u = R.grid[r][c]; if (u) { u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.5); if (u.kind === 'trap') u.charges = CARDS.trap.charges[u.lvl - 1]; } }
    R.banner = { title: boss ? 'BOSS CLEARED' : 'WAVE CLEARED', sub: boss && R.wave === 10 ? 'Quarterly target met. Overtime begins.' : pick(D.WIN_LINES), t: 0, dur: 1.7, color: '#7dffb3' };
    Snd.play('clear'); vib([30, 30, 60]); FX.flashWhite = 0.15;
    commitStats(false);
    const nu = checkUnlocks();
    if (nu.length) { R.toast = { text: 'UNLOCKED: ' + nu.map(i => CARDS[i].name).join(', '), t: 0 }; Snd.play('unlock'); }
  }
  function commitStats(final) {
    save.kills += R.kills - R.savedKills; R.savedKills = R.kills;
    save.merges += R.merges - R.savedMerges; R.savedMerges = R.merges;
    save.bestWave = Math.max(save.bestWave, R.wave);
    if (R.score > save.best) save.best = R.score;
    writeSave();
  }
  function gameOver() {
    if (R.over) return; R.over = true; R.phase = 'over';
    const reached = R.wave;
    save.runs++; save.bestWave = Math.max(save.bestWave, reached);
    const wasBest = R.score > save.best;
    save.kills += R.kills - R.savedKills; R.savedKills = R.kills; save.merges += R.merges - R.savedMerges; R.savedMerges = R.merges;
    if (wasBest) save.best = R.score; writeSave();
    const nu = checkUnlocks();
    Snd.play('lose'); vib([80, 40, 80, 40, 160]); shake(1);
    setTimeout(() => showOver(wasBest, nu), 900);
  }
  function quitRun() {
    if (R && !R.over) { save.kills += R.kills - R.savedKills; save.merges += R.merges - R.savedMerges; if (R.score > save.best) save.best = R.score; save.bestWave = Math.max(save.bestWave, R.wave); save.runs++; writeSave(); checkUnlocks(); R.over = true; }
  }

  // ---------- rewards ----------
  function weightedPick(n, exclude) {
    const pool = D.REWARD_ORDER.filter(id => isUnlocked(id) && !exclude.includes(id));
    const out = [];
    while (out.length < n && pool.length) {
      const w = pool.map(id => [6, 3, 1.4][CARDS[id].rarity] * (1 + R.wave * 0.03 * CARDS[id].rarity));
      let x = rnd() * w.reduce((a, b) => a + b, 0), i = 0; for (; i < w.length; i++) { x -= w[i]; if (x <= 0) break; }
      i = Math.min(i, pool.length - 1); out.push(pool.splice(i, 1)[0]);
    }
    return out;
  }
  function openReward() {
    const boss = R.wave % 5 === 0;
    if (boss) {
      const have = Object.keys(R.relics), pool = Object.keys(D.RELICS).filter(k => !have.includes(k));
      if (pool.length) { R.phase = 'relic'; showRelicPick(shuffle(pool).slice(0, 3)); return; }
    }
    openCardPick();
  }
  function openCardPick() {
    R.phase = 'reward'; Snd.play('reward');
    showCardPick(weightedPick(R.relics.headhunter ? 4 : 3, []));
  }
  function takeRelic(id) {
    R.relics[id] = true;
    if (id === 'hardhat') { R.keepMax += 6; R.keep = Math.min(R.keepMax, R.keep + 6); }
    if (id === 'whetstone') R.dmgMul = 1.2;
    recomputeRegen();
  }
  function takeCard(id) { if (id) { R.deck.push(id); R.discard.push(id); } startWave(); }

  // ---------- rendering ----------
  function txt(s, x, y, size, color, align, weight, stroke) {
    ctx.font = (weight || 800) + ' ' + size + 'px system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    if (stroke !== false) { ctx.lineWidth = Math.max(2, size * 0.18); ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
    ctx.fillStyle = color || '#fff'; ctx.fillText(s, x, y);
  }
  function px(x) { return L.bx + x * L.cell; }
  function py(y) { return L.by + y * L.cell; }
  function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function btnDraw(r, draw, active) {
    ctx.fillStyle = active ? 'rgba(255,210,74,0.25)' : 'rgba(255,255,255,0.1)'; Art.rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.5; Art.rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
    ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); draw(); ctx.restore();
  }

  function render(ts) {
    const t = ts / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(bgCanvas, 0, 0, L.W, L.H);
    ctx.save();
    if (FX.shake > 0.01) { const m = FX.shake * 9; ctx.translate((rnd() - 0.5) * m, (rnd() - 0.5) * m); }
    if (R && screen === 'play') { ctx.save(); ctx.beginPath(); ctx.rect(L.bx - 12, L.by - 12, L.bw + 24, L.bh + L.keepH + 12); ctx.clip(); }
    if (R && screen === 'play') renderBoard(t);
    else renderIdle(t);
    renderFx(t);
    if (R && screen === 'play') ctx.restore();
    ctx.restore();
    if (R && screen === 'play') renderHud(t);
    if (FX.flashRed > 0) { ctx.fillStyle = 'rgba(255,40,40,' + FX.flashRed * 0.35 + ')'; ctx.fillRect(0, 0, L.W, L.H); }
    if (FX.flashWhite > 0) { ctx.fillStyle = 'rgba(255,255,255,' + FX.flashWhite * 0.45 + ')'; ctx.fillRect(0, 0, L.W, L.H); }
  }
  function renderIdle(t) {
    // title backdrop: a few drifting sprites
    const ids = ['intern', 'archer', 'bat', 'wall', 'auditor'];
    ids.forEach((id, i) => {
      const x = px(i + 0.5), y = py(1.5 + Math.sin(t * 0.8 + i) * 0.25 + (i % 2) * 2.6);
      ctx.globalAlpha = 0.25; Art.drawSprite(ctx, id, x, y, L.cell * 1.1, t + i); ctx.globalAlpha = 1;
    });
  }

  function renderBoard(t) {
    const cell = L.cell;
    // valid-cell hints while holding a card
    const hold = drag && drag.moved ? drag.slot : selected;
    const hc = hold >= 0 && R.hand[hold] && R.hand[hold].id ? CARDS[R.hand[hold].id] : null;
    if (hc && needsTarget(hc)) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (!validTarget(hc, r, c)) continue;
        const u = R.grid[r][c];
        ctx.fillStyle = u ? 'rgba(255,210,74,' + (0.18 + pulse * 0.2) + ')' : 'rgba(120,255,200,' + (0.05 + pulse * 0.06) + ')';
        ctx.fillRect(px(c) + 2, py(r) + 2, cell - 4, cell - 4);
        if (u) { ctx.strokeStyle = 'rgba(255,210,74,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(px(c) + 3, py(r) + 3, cell - 6, cell - 6); }
      }
    }
    // traps first, then units
    for (let pass = 0; pass < 2; pass++) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const u = R.grid[r][c]; if (!u || (pass === 0) !== (u.kind === 'trap')) continue;
      drawUnit(u, t);
    }
    // enemies
    const es = R.enemies.slice().sort((a, b) => a.y - b.y);
    for (const e of es) drawEnemy(e, t);
    // projectiles
    for (const p of R.projs) {
      const x = px(p.x), y = py(p.y);
      if (p.kind === 'arrow') { ctx.save(); ctx.translate(x, y); ctx.rotate(p.a); ctx.fillStyle = '#fff'; ctx.fillRect(-cell * 0.12, -1.5, cell * 0.24, 3); ctx.fillStyle = '#ffd24a'; ctx.fillRect(cell * 0.08, -2, cell * 0.06, 4); ctx.restore(); }
      else { ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y, cell * 0.11, 0, 7); ctx.fill(); ctx.fillStyle = '#ff8a3a'; ctx.beginPath(); ctx.arc(x - 2, y - 2, cell * 0.04, 0, 7); ctx.fill(); }
    }
    // drag target preview
    if (drag && drag.moved && hc) {
      const tp = dragTarget();
      if (needsTarget(hc)) {
        if (tp) {
          const ok = validTarget(hc, tp.r, tp.c) && R.energy + 1e-6 >= cardCost(hc);
          ctx.fillStyle = ok ? 'rgba(160,255,200,0.3)' : 'rgba(255,90,90,0.3)'; ctx.fillRect(px(tp.c), py(tp.r), cell, cell);
          ctx.strokeStyle = ok ? '#a0ffc8' : '#ff6a6a'; ctx.lineWidth = 3; ctx.strokeRect(px(tp.c) + 1.5, py(tp.r) + 1.5, cell - 3, cell - 3);
          if (hc.kind !== 'spell') { ctx.globalAlpha = 0.65; Art.drawSprite(ctx, hc.art, px(tp.c) + cell / 2, py(tp.r) + cell / 2, cell * 0.9, t); ctx.globalAlpha = 1; }
          else if (hc.radius) { ctx.strokeStyle = '#ffb36a'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(px(tp.c + 0.5), py(tp.r + 0.5), hc.radius * cell, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
        }
      } else if (tp) { ctx.fillStyle = 'rgba(190,150,255,0.12)'; ctx.fillRect(L.bx, L.by, L.bw, L.bh); }
    }
    // keep bar
    const ky = L.keepY, frac = clamp(R.keep / R.keepMax, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; Art.rr(ctx, L.bx + 28, ky + 8, L.bw - 40, 14, 7); ctx.fill();
    ctx.fillStyle = frac > 0.5 ? '#4fd67a' : frac > 0.25 ? '#e8b830' : '#ff4a4a'; if (frac > 0) { Art.rr(ctx, L.bx + 28, ky + 8, Math.max(10, (L.bw - 40) * frac), 14, 7); ctx.fill(); }
    heart(L.bx + 14, ky + 15, 10);
    txt(Math.ceil(R.keep) + '/' + R.keepMax, L.bx + L.bw / 2 + 8, ky + 15, 12, '#fff', 'center');
  }
  function heart(x, y, s) { ctx.fillStyle = '#ff4a6a'; ctx.beginPath(); ctx.moveTo(x, y + s * 0.8); ctx.bezierCurveTo(x - s * 1.4, y - s * 0.2, x - s * 0.5, y - s * 1.1, x, y - s * 0.3); ctx.bezierCurveTo(x + s * 0.5, y - s * 1.1, x + s * 1.4, y - s * 0.2, x, y + s * 0.8); ctx.fill(); }

  function drawUnit(u, t) {
    const cell = L.cell, x = px(u.c + 0.5), y = py(u.r + 0.5);
    const born = u.born >= 1 ? 1 : easeOutBack(Math.max(0, u.born));
    let sz = cell * 0.88 * (u.kind === 'trap' ? 0.9 : 1) * (1 + (u.lvl - 1) * 0.08) * born;
    if (u.lvl >= 2) {
      const col = u.lvl === 3 ? 'rgba(255,210,74,' : 'rgba(190,220,255,';
      const g = ctx.createRadialGradient(x, y, cell * 0.1, x, y, cell * 0.5); g.addColorStop(0, col + '0.45)'); g.addColorStop(1, col + '0)');
      ctx.fillStyle = g; ctx.fillRect(x - cell / 2, y - cell / 2, cell, cell);
    }
    if (u.buff > 0 && u.type !== 'banner') { ctx.strokeStyle = 'rgba(226,79,155,0.7)'; ctx.lineWidth = 2; Art.rr(ctx, x - cell * 0.46, y - cell * 0.46, cell * 0.92, cell * 0.92, 10); ctx.stroke(); }
    const rec = u.recoil ? u.recoil * cell * 0.06 : 0;
    ctx.save(); if (u.kind === 'trap') ctx.globalAlpha = 0.92;
    Art.drawSprite(ctx, u.type, x, y + rec, sz, t + u.id);
    if (u.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = u.flash * 0.6; Art.drawSprite(ctx, u.type, x, y + rec, sz, t + u.id); }
    ctx.restore();
    // level pips
    for (let i = 0; i < u.lvl; i++) { ctx.fillStyle = u.lvl === 3 ? '#ffd24a' : '#e8f0ff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x - (u.lvl - 1) * 5 + i * 10, y + cell * 0.4, 3.4, 0, 7); ctx.fill(); ctx.stroke(); }
    if (u.kind === 'trap') { txt('x' + u.charges, x + cell * 0.32, y - cell * 0.34, 11, '#ffe9a0', 'center'); }
    else if (u.hp < u.maxhp) hpBar(x, y - cell * 0.46, cell * 0.6, u.hp / u.maxhp, '#4fd67a');
  }
  function hpBar(x, y, w, f, col) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
    ctx.fillStyle = col; ctx.fillRect(x - w / 2, y, w * clamp(f, 0, 1), 4);
  }
  function drawEnemy(e, t) {
    const cell = L.cell, def = e.def, x = px(e.col + 0.5 + e.jit + Math.sin(e.t * 2 + e.id) * 0.03), yb = def.fly ? Math.sin(e.t * 6) * 0.08 : 0, y = py(e.y + yb);
    const sz = cell * def.size * 1.08;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, py(e.y) + sz * 0.35 + (def.fly ? cell * 0.2 : 0), sz * 0.3, sz * 0.1, 0, 0, 7); ctx.fill();
    if (e.slow > 0 || e.freeze > 0) { ctx.fillStyle = 'rgba(127,214,255,0.28)'; ctx.beginPath(); ctx.arc(x, y, sz * 0.5, 0, 7); ctx.fill(); }
    const stretch = e.def.boss ? 1 : 1;
    ctx.save();
    if (e.freeze > 0) ctx.globalAlpha = 0.9;
    Art.drawSprite(ctx, e.type, x, y, sz * stretch, e.freeze > 0 ? 0 : e.t);
    if (e.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = e.flash * 0.7; Art.drawSprite(ctx, e.type, x, y, sz, e.t); }
    ctx.restore();
    if (e.freeze > 0) { ctx.fillStyle = 'rgba(170,230,255,0.4)'; Art.rr(ctx, x - sz * 0.36, y - sz * 0.4, sz * 0.72, sz * 0.8, 8); ctx.fill(); }
    if (e.hp < e.maxhp || def.boss) hpBar(x, y - sz * 0.55, def.boss ? sz * 0.9 : sz * 0.6, e.hp / e.maxhp, def.boss ? '#ff5a5a' : '#e8506a');
  }

  function renderFx(t) {
    const cell = L.cell;
    for (const f of FX.flames) { const k = 1 - f.t / f.life; const g = ctx.createLinearGradient(0, py(f.r0), 0, py(ROWS)); g.addColorStop(0, 'rgba(255,200,80,' + k * 0.9 + ')'); g.addColorStop(1, 'rgba(255,60,20,' + k * 0.7 + ')'); ctx.fillStyle = g; ctx.fillRect(px(f.col) + cell * 0.1, py(f.r0), cell * 0.8, (ROWS - f.r0) * cell); }
    for (const r of FX.rings) { const k = r.t / r.life; ctx.strokeStyle = r.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3 * (1 - k) + 1; ctx.beginPath(); ctx.arc(px(r.x), py(r.y), r.r * cell * (0.25 + 0.75 * k), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    for (const b of FX.bolts) {
      const k = 1 - b.t / b.life; ctx.strokeStyle = b.color; ctx.globalAlpha = k; ctx.lineWidth = b.w * k + 1; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); b.pts.forEach((p, i) => i ? ctx.lineTo(px(p[0]), py(p[1])) : ctx.moveTo(px(p[0]), py(p[1]))); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, b.w * k * 0.4); ctx.stroke(); ctx.globalAlpha = 1;
    }
    for (const p of FX.parts) { const k = clamp(p.life / p.max, 0, 1); ctx.globalAlpha = k; ctx.fillStyle = p.color; const s = p.size * cell * (0.4 + k * 0.6); ctx.fillRect(px(p.x) - s / 2, py(p.y) - s / 2, s, s); }
    ctx.globalAlpha = 1;
    for (const p of FX.pops) {
      const k = p.t / p.life, sc = k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - (k - 0.15) * 0.25;
      ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      txt(p.text, px(p.x), py(p.y), Math.round(15 * p.size * sc), p.color, 'center', 900);
    }
    ctx.globalAlpha = 1;
  }

  function renderHud(t) {
    const W = L.W;
    // top HUD
    txt('WAVE ' + R.wave, 14, L.safeT + 18, 20, '#ffd24a');
    const rem = R.enemies.length + (R.spawn.length - R.spawnI);
    txt(R.phase === 'prep' ? 'Get ready…' : R.phase === 'clear' ? 'Cleared' : rem + ' left', 14, L.safeT + 40, 13, '#c8d0f0', 'left', 700);
    txt(String(Math.round(R.shownScore)), L.btn.mute.x - 12, L.safeT + 18, 20, '#fff', 'right');
    txt('BEST ' + Math.max(save.best, Math.round(R.shownScore)), L.btn.mute.x - 12, L.safeT + 40, 12, '#8fa0d8', 'right', 700);
    btnDraw(L.btn.pause, () => { ctx.fillStyle = '#fff'; ctx.fillRect(-8, -9, 5.5, 18); ctx.fillRect(3, -9, 5.5, 18); });
    btnDraw(L.btn.speed, () => { txt(speed + 'x', 0, 1, 17, speed > 1 ? '#ffd24a' : '#fff', 'center', 900, false); }, speed > 1);
    btnDraw(L.btn.mute, () => { speaker(Snd.muted); });
    // relic chips
    let rx = 14; for (const id in R.relics) { ctx.fillStyle = 'rgba(255,210,74,0.2)'; Art.rr(ctx, rx, L.safeT + 50, 22, 4, 2); ctx.fill(); rx += 26; }

    // tip
    const tip = tipText();
    if (tip) {
      ctx.font = '700 13px system-ui,sans-serif'; const w = Math.min(W - 24, ctx.measureText(tip).width + 28);
      ctx.fillStyle = 'rgba(8,10,28,0.82)'; Art.rr(ctx, W / 2 - w / 2, L.by + L.bh - 44, w, 30, 15); ctx.fill();
      ctx.fillStyle = '#e6ebff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tip, W / 2, L.by + L.bh - 29, w - 14);
    }
    // energy
    const ex = 10, ew = W - 20, ey = L.energyY, eh = L.energyH, segs = R.energyMax, sw = (ew - 46) / segs;
    ctx.fillStyle = R.energyFlash > 0 ? '#ff6a6a' : '#ffd24a'; bolt(ex + 12, ey + eh / 2, 12);
    txt(String(Math.floor(R.energy + 1e-6)), ex + 32, ey + eh / 2 + 1, 18, R.energyFlash > 0 ? '#ff8a8a' : '#fff');
    for (let i = 0; i < segs; i++) {
      const x = ex + 46 + i * sw, f = clamp(R.energy - i, 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; Art.rr(ctx, x + 2, ey + 4, sw - 4, eh - 8, 5); ctx.fill();
      if (f > 0) { ctx.fillStyle = f >= 1 ? '#ffd24a' : '#b8913a'; Art.rr(ctx, x + 2, ey + 4, Math.max(6, (sw - 4) * f), eh - 8, 5); ctx.fill(); }
      if (R.energyFlash > 0) { ctx.strokeStyle = 'rgba(255,90,90,' + R.energyFlash + ')'; ctx.lineWidth = 2; Art.rr(ctx, x + 2, ey + 4, sw - 4, eh - 8, 5); ctx.stroke(); }
    }
    // deck counts
    txt('Draw ' + R.draw.length + '  •  Discard ' + R.discard.length, W / 2, L.cards[0].y - 7, 10, '#6f7db0', 'center', 700, false);
    // hand
    for (let i = 0; i < HAND; i++) {
      const rc = L.cards[i], s = R.hand[i];
      if (!s.id) { ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 2; Art.rr(ctx, rc.x, rc.y, rc.w, rc.h, rc.w * 0.12); ctx.stroke(); ctx.setLineDash([]); continue; }
      if (drag && drag.moved && drag.slot === i) { ctx.globalAlpha = 0.25; }
      const card = CARDS[s.id], afford = R.energy + 1e-6 >= cardCost(card), sel = selected === i;
      const bsc = s.born >= 1 ? 1 : easeOutBack(clamp(s.born, 0, 1));
      Art.drawCard(ctx, card, rc.x, rc.y - (sel ? 10 : 0), rc.w, rc.h, { selected: sel, afford, dim: !afford, scale: bsc, t });
      ctx.globalAlpha = 1;
    }
    // drag ghost + description
    const hold = drag && drag.moved ? drag.slot : selected;
    if (hold >= 0 && R.hand[hold] && R.hand[hold].id) {
      const card = CARDS[R.hand[hold].id];
      const lines = wrap(card.desc + (!needsTarget(card) && !(drag && drag.moved) ? ' Tap it again to cast.' : ''), 36);
      ctx.fillStyle = 'rgba(8,10,28,0.88)'; const hh = 14 + lines.length * 16;
      Art.rr(ctx, 10, L.handY - hh - 10, W - 20, hh, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; Art.rr(ctx, 10, L.handY - hh - 10, W - 20, hh, 12); ctx.stroke();
      lines.forEach((ln, i) => { ctx.fillStyle = i === 0 && false ? '#fff' : '#e6ebff'; ctx.font = '700 13px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ln, W / 2, L.handY - hh - 10 + 14 + i * 16); });
    }
    if (drag && drag.moved && R.hand[drag.slot] && R.hand[drag.slot].id) {
      const card = CARDS[R.hand[drag.slot].id], gw = L.cw * 0.85, gh = L.ch * 0.85;
      Art.drawCard(ctx, card, drag.x - gw / 2, drag.y - gh * 0.55, gw, gh, { scale: 1.08, rot: (drag.x - drag.sx) * 0.0008, alpha: 0.92, afford: true, t });
    }
    // banner
    if (R.banner) {
      const b = R.banner, k = b.t / b.dur, a = k < 0.12 ? k / 0.12 : k > 0.82 ? (1 - k) / 0.18 : 1, off = (1 - Math.min(1, k / 0.15)) * 60;
      ctx.globalAlpha = clamp(a, 0, 1);
      const cy = L.by + L.bh * 0.36 + off * 0;
      ctx.fillStyle = 'rgba(6,8,22,0.75)'; ctx.fillRect(0, cy - 44, W, 88);
      ctx.fillStyle = b.color; ctx.fillRect(0, cy - 44, W, 3); ctx.fillRect(0, cy + 41, W, 3);
      txt(b.title, W / 2 + off, cy - 12, b.title.length > 14 ? 24 : 34, b.color, 'center', 900);
      txt(b.sub, W / 2 - off, cy + 22, 14, '#e6ebff', 'center', 700, false);
      ctx.globalAlpha = 1;
    }
    if (R.toast) {
      R.toast.t += 0.016; const k = R.toast.t / 3.2; if (k >= 1) R.toast = null;
      else { ctx.globalAlpha = k < 0.1 ? k / 0.1 : k > 0.8 ? (1 - k) / 0.2 : 1; ctx.fillStyle = 'rgba(255,210,74,0.95)'; Art.rr(ctx, W / 2 - 150, L.by + 8, 300, 36, 18); ctx.fill(); txt(R.toast.text, W / 2, L.by + 26, 14, '#2a1c00', 'center', 900, false); ctx.globalAlpha = 1; }
    }
  }
  function tipText() {
    if (R.wave !== 1 || R.phase === 'clear') return null;
    if (!R.placedAny) return D.TIPS[0];
    if (R.phase === 'prep' && R.phaseT > 0) return D.TIPS[1];
    const k = Math.floor(R.waveT / 9);
    return k < 3 ? D.TIPS[[2, 3, 4][k]] : null;
  }
  function wrap(s, n) {
    const words = s.split(' '), out = []; let cur = '';
    for (const w of words) { if ((cur + ' ' + w).trim().length > n) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
    if (cur) out.push(cur); return out;
  }
  function bolt(x, y, s) { ctx.beginPath(); ctx.moveTo(x + s * 0.2, y - s); ctx.lineTo(x - s * 0.6, y + s * 0.1); ctx.lineTo(x - s * 0.05, y + s * 0.1); ctx.lineTo(x - s * 0.25, y + s); ctx.lineTo(x + s * 0.6, y - s * 0.2); ctx.lineTo(x + s * 0.05, y - s * 0.2); ctx.closePath(); ctx.fill(); }
  function speaker(muted) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-5, -4); ctx.lineTo(1, -9); ctx.lineTo(1, 9); ctx.lineTo(-5, 4); ctx.lineTo(-10, 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = muted ? '#ff6a6a' : '#fff'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath();
    if (muted) { ctx.moveTo(5, -5); ctx.lineTo(13, 5); ctx.moveTo(13, -5); ctx.lineTo(5, 5); } else { ctx.arc(1, 0, 6, -0.9, 0.9); ctx.moveTo(1 + Math.cos(-0.9) * 11, Math.sin(-0.9) * 11); ctx.arc(1, 0, 11, -0.9, 0.9); }
    ctx.stroke();
  }

  // ---------- input ----------
  function cellAt(x, y) {
    const c = Math.floor((x - L.bx) / L.cell), r = Math.floor((y - L.by) / L.cell);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return null; return { r, c };
  }
  function dragTarget() { return drag ? cellAt(drag.x, drag.y - Math.max(46, L.cell * 0.75)) : null; }
  function pdown(e) {
    Snd.init(); if (!Snd.musicOn && !Snd.muted) Snd.startMusic();
    if (screen !== 'play' || !R || paused) return;
    e.preventDefault();
    const x = e.clientX, y = e.clientY;
    if (inRect(x, y, L.btn.pause)) { Snd.play('click'); showPause(); return; }
    if (inRect(x, y, L.btn.speed)) { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; Snd.play('click'); return; }
    if (inRect(x, y, L.btn.mute)) { toggleMute(); return; }
    if (R.over) return;
    for (let i = 0; i < HAND; i++) {
      const rc = L.cards[i];
      if (R.hand[i].id && x >= rc.x - 3 && x <= rc.x + rc.w + 3 && y >= rc.y - 14 && y <= rc.y + rc.h + 20) {
        drag = { slot: i, x, y, sx: x, sy: y, moved: false, id: e.pointerId };
        try { canvas.setPointerCapture(e.pointerId); } catch (er) { }
        Snd.play('pick'); return;
      }
    }
    // tap on board with a selected card
    if (selected >= 0) {
      const tp = cellAt(x, y);
      if (tp) { const ok = playCard(selected, tp.r, tp.c); if (ok) selected = -1; }
      else selected = -1;
    }
  }
  function pmove(e) {
    if (!drag || (drag.id != null && e.pointerId !== drag.id)) return; e.preventDefault();
    drag.x = e.clientX; drag.y = e.clientY;
    if (!drag.moved && Math.hypot(drag.x - drag.sx, drag.y - drag.sy) > 12) drag.moved = true;
  }
  function pup(e) {
    if (!drag || (drag.id != null && e.pointerId !== drag.id)) return;
    const d = drag; drag = null;
    if (e.type === 'pointercancel') return;
    if (!d.moved) {
      // tap: select / deselect / cast no-target spell
      const card = R.hand[d.slot].id && CARDS[R.hand[d.slot].id];
      if (!card) return;
      if (selected === d.slot) { if (!needsTarget(card)) { if (playCard(d.slot, 0, 0)) selected = -1; } else selected = -1; }
      else if (!needsTarget(card) && false) { /* never auto-cast */ }
      else selected = d.slot;
      return;
    }
    d.x = e.clientX; d.y = e.clientY;
    const card = R.hand[d.slot].id && CARDS[R.hand[d.slot].id]; if (!card) return;
    const tp = cellAt(d.x, d.y - Math.max(46, L.cell * 0.75));
    if (tp) { if (playCard(d.slot, tp.r, tp.c)) selected = -1; }
    else if (d.y < L.handY - 20) { /* dropped off-board above: cancel */ }
  }
  canvas.addEventListener('pointerdown', pdown, { passive: false });
  canvas.addEventListener('pointermove', pmove, { passive: false });
  canvas.addEventListener('pointerup', pup, { passive: false });
  canvas.addEventListener('pointercancel', pup, { passive: false });
  ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu'].forEach(ev => document.addEventListener(ev, e => e.preventDefault()));
  document.addEventListener('touchmove', e => { if (e.target.closest && e.target.closest('.scroll') && e.touches.length === 1) return; if (e.touches.length > 1 || screen === 'play') e.preventDefault(); }, { passive: false });

  function toggleMute() {
    Snd.init(); Snd.setMuted(!Snd.muted); save.muted = Snd.muted; writeSave();
    if (!Snd.muted) { Snd.startMusic(); Snd.play('click'); }
    const mb = document.querySelector('[data-mute]'); if (mb) mb.textContent = Snd.muted ? 'Sound: OFF' : 'Sound: ON';
  }

  // ---------- DOM panels ----------
  const ui = document.getElementById('ui');
  function el(tag, cls, text, on) {
    const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text;
    if (on) e.addEventListener('click', ev => { Snd.init(); Snd.play('click'); on(ev); }); return e;
  }
  function openPanel(cls) { drag = null; ui.innerHTML = ''; ui.className = 'on'; const p = el('div', 'panel ' + (cls || '')); ui.appendChild(p); return p; }
  function closePanel() { ui.className = ''; ui.innerHTML = ''; }
  function cardCanvas(card, w, h) {
    const c = document.createElement('canvas'); const d = Math.min(window.devicePixelRatio || 1, 2.5);
    c.width = w * d; c.height = h * d; c.style.width = w + 'px'; c.style.height = h + 'px';
    const x = c.getContext('2d'); x.scale(d, d); Art.drawCard(x, card, 2, 2, w - 6, h - 8, { afford: true, t: 0 }); return c;
  }
  function relicCanvas(id) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; c.style.width = '64px'; c.style.height = '64px';
    const x = c.getContext('2d'); x.scale(2, 2);
    x.fillStyle = '#ffd24a'; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); x.fillStyle = '#7a5410'; x.beginPath(); x.arc(32, 32, 23, 0, 7); x.fill();
    x.fillStyle = '#ffd24a'; x.font = '900 28px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText({ espresso: 'E', hardhat: 'H', whetstone: '+', intern: 'I', directions: '?', headhunter: '4' }[id] || '*', 32, 34);
    return c;
  }

  function showTitle() {
    screen = 'title'; R = null; paused = false; selected = -1; drag = null;
    const p = openPanel('title');
    p.appendChild(el('div', 'logo', 'MOAT\nMANAGEMENT'));
    p.appendChild(el('div', 'tag', 'A card-based tower defense for people who should be doing something else.'));
    p.appendChild(el('button', 'btn big', 'PLAY', startGame));
    const row = el('div', 'row');
    row.appendChild(el('button', 'btn small', 'How to play', showHow));
    row.appendChild(el('button', 'btn small', 'Cards', showUnlocks));
    row.appendChild(el('button', 'btn small', 'Credits', showCredits));
    p.appendChild(row);
    const mb = el('button', 'btn small ghost', Snd.muted ? 'Sound: OFF' : 'Sound: ON', toggleMute); mb.setAttribute('data-mute', '1'); p.appendChild(mb);
    p.appendChild(el('div', 'stats', 'Best score ' + save.best + '   •   Best wave ' + save.bestWave + '   •   Runs ' + save.runs));
    p.appendChild(el('div', 'stats dim', 'Add to Home Screen for full-screen play. Works offline.'));
  }
  function showHow() {
    const p = openPanel();
    p.appendChild(el('h2', null, 'How to play'));
    [['1', 'Drag a card from your hand onto the grid. (Or tap a card, then tap a square.) Energy refills by itself.'],
     ['2', 'Same type on same type levels it up. Three touching of the same level fuse into one stronger one.'],
     ['3', 'Enemies march down. Survive the wave, pick 1 of 3 new cards, repeat. Bosses show up on waves 5 and 10.']].forEach(a => {
      const r = el('div', 'how'); r.appendChild(el('div', 'num', a[0])); r.appendChild(el('div', null, a[1])); p.appendChild(r);
    });
    p.appendChild(el('button', 'btn big', 'Got it', () => { save.seenHow = true; writeSave(); showTitle(); }));
  }
  function showUnlocks() {
    const p = openPanel('scroll');
    p.appendChild(el('h2', null, 'Cards'));
    D.REWARD_ORDER.forEach(id => {
      const c = CARDS[id], un = isUnlocked(id), r = el('div', 'urow' + (un ? '' : ' locked'));
      r.appendChild(cardCanvas(c, 56, 78));
      const t = el('div', 'utext'); t.appendChild(el('b', null, c.name + '  ·  cost ' + c.cost));
      t.appendChild(el('div', null, un ? c.desc : 'LOCKED: ' + c.lock + ' (' + D.unlockProgress(id, save) + ')'));
      r.appendChild(t); p.appendChild(r);
    });
    p.appendChild(el('button', 'btn big', 'Back', showTitle));
  }
  function showCredits() {
    const p = openPanel('scroll');
    p.appendChild(el('h2', null, 'Credits'));
    ['Moat Management was built for Zach, the Commissioner.',
     'All graphics are drawn in code on a canvas. No images, no AI art.',
     'All sound effects and the music loop are synthesized live with the Web Audio API.',
     'Fonts: your device\'s built-in system font. Nothing downloaded.',
     'No third-party assets or libraries. Zero trackers, zero ads, zero cost.',
     'Any resemblance to your actual workplace is a coincidence and probably a warning.'].forEach(s => p.appendChild(el('p', null, s)));
    p.appendChild(el('button', 'btn big', 'Back', showTitle));
  }
  function startGame() {
    Snd.init(); if (!Snd.muted) Snd.startMusic();
    closePanel(); screen = 'play'; speed = 1; newRun();
  }
  function showPause() {
    paused = true; drag = null;
    const p = openPanel();
    p.appendChild(el('h2', null, 'Paused'));
    p.appendChild(el('div', 'stats', 'Wave ' + R.wave + '  •  Score ' + R.score));
    p.appendChild(el('button', 'btn big', 'Resume', () => { paused = false; closePanel(); }));
    p.appendChild(el('button', 'btn small', 'Restart run', () => { quitRun(); closePanel(); newRun(); }));
    const mb = el('button', 'btn small', Snd.muted ? 'Sound: OFF' : 'Sound: ON', toggleMute); mb.setAttribute('data-mute', '1'); p.appendChild(mb);
    p.appendChild(el('button', 'btn small ghost', 'Quit to title', () => { quitRun(); showTitle(); }));
  }
  function showCardPick(ids) {
    const p = openPanel('scroll');
    p.appendChild(el('h2', null, 'Wave ' + R.wave + ' cleared'));
    p.appendChild(el('div', 'stats', 'Pick a card for your deck (' + R.deck.length + ' cards).'));
    ids.forEach(id => {
      const c = CARDS[id], row = el('button', 'opt'); row.appendChild(cardCanvas(c, 76, 106));
      const t = el('div', 'otext'); t.appendChild(el('b', null, c.name)); t.appendChild(el('div', 'small', 'Cost ' + c.cost + ' · ' + (c.kind === 'unit' ? 'Defender' : c.kind === 'trap' ? 'Trap' : 'Spell') + ' · ' + ['Common', 'Uncommon', 'Rare'][c.rarity])); t.appendChild(el('div', null, c.desc));
      row.appendChild(t); row.addEventListener('click', () => { Snd.init(); Snd.play('click'); closePanel(); takeCard(id); }); p.appendChild(row);
    });
    p.appendChild(el('button', 'btn small ghost', pick(D.SKIP_LINES), () => { R.keep = Math.min(R.keepMax, R.keep + 2); closePanel(); takeCard(null); }));
  }
  function showRelicPick(ids) {
    const p = openPanel('scroll');
    p.appendChild(el('h2', null, 'Boss defeated'));
    p.appendChild(el('div', 'stats', 'Take a relic. It lasts the whole run.'));
    ids.forEach(id => {
      const rl = D.RELICS[id], row = el('button', 'opt'); row.appendChild(relicCanvas(id));
      const t = el('div', 'otext'); t.appendChild(el('b', null, rl.name)); t.appendChild(el('div', null, rl.desc));
      row.appendChild(t); row.addEventListener('click', () => { Snd.init(); Snd.play('click'); takeRelic(id); closePanel(); openCardPick(); }); p.appendChild(row);
    });
  }
  function showOver(wasBest, unlocked) {
    const p = openPanel();
    p.appendChild(el('h2', 'red', 'GAME OVER'));
    p.appendChild(el('div', 'tag', pick(D.LOSE_LINES)));
    p.appendChild(el('div', 'bigscore', String(R.score)));
    if (wasBest) p.appendChild(el('div', 'newbest', 'NEW BEST SCORE'));
    p.appendChild(el('div', 'stats', 'Reached wave ' + R.wave + '  •  ' + R.kills + ' enemies  •  ' + R.merges + ' merges'));
    if (unlocked && unlocked.length) { Snd.play('unlock'); p.appendChild(el('div', 'newbest', 'UNLOCKED: ' + unlocked.map(i => CARDS[i].name).join(', '))); }
    p.appendChild(el('button', 'btn big', 'AGAIN', () => { closePanel(); newRun(); }));
    p.appendChild(el('button', 'btn small ghost', 'Title', showTitle));
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && R && !R.over && !paused && ui.className !== 'on') showPause(); });

  // ---------- loop ----------
  let last = 0, accTest = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    if (screen === 'play' && R && !paused && ui.className !== 'on') { const d = dt * speed; update(d); updateFx(d); }
    else updateFx(dt);
    render(ts);
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', layout); window.addEventListener('orientationchange', () => setTimeout(layout, 100));
  layout(); showTitle(); requestAnimationFrame(frame);

  // ---------- test hooks ----------
  window.__moat = {
    get R() { return R; }, get save() { return save; }, get L() { return L; }, get screen() { return screen; }, CARDS,
    step(dt) { if (R && !R.over) { update(dt); updateFx(dt); } },
    playCard, startGame, cardCost, selectSlot(i) { selected = i; }, resetSave() { localStorage.removeItem(SAVE_KEY); save = loadSave(); },
    errors: []
  };

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => { }); });
  }
})();
