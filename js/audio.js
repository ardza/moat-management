/* Moat Management - WebAudio synth. All sound is generated at runtime. */
(function () {
  'use strict';
  const S = { ctx: null, master: null, sfx: null, music: null, muted: false, noiseBuf: null, musicOn: false, nextT: 0, step: 0, timer: null, last: {} };

  S.init = function () {
    if (S.ctx) { if (S.ctx.state === 'suspended') S.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      S.ctx = new AC();
      S.master = S.ctx.createGain(); S.master.gain.value = S.muted ? 0 : 0.8; S.master.connect(S.ctx.destination);
      S.sfx = S.ctx.createGain(); S.sfx.gain.value = 0.7; S.sfx.connect(S.master);
      S.music = S.ctx.createGain(); S.music.gain.value = 0.16; S.music.connect(S.master);
      const len = S.ctx.sampleRate * 1;
      S.noiseBuf = S.ctx.createBuffer(1, len, S.ctx.sampleRate);
      const d = S.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      if (S.ctx.state === 'suspended') S.ctx.resume();
    } catch (e) { S.ctx = null; }
  };
  S.setMuted = function (m) {
    S.muted = !!m;
    if (S.master) S.master.gain.setTargetAtTime(S.muted ? 0 : 0.8, S.ctx.currentTime, 0.02);
  };

  function tone(type, f0, f1, dur, vol, delay, dest) {
    const c = S.ctx; if (!c) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || S.sfx); o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(dur, vol, f0, f1, delay, type) {
    const c = S.ctx; if (!c) return;
    const t = c.currentTime + (delay || 0);
    const src = c.createBufferSource(); src.buffer = S.noiseBuf;
    const fl = c.createBiquadFilter(); fl.type = type || 'lowpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(S.sfx); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  const FX = {
    click() { tone('square', 520, 780, 0.07, 0.15); },
    pick() { tone('triangle', 300, 520, 0.09, 0.3); },
    place() { tone('sine', 180, 70, 0.14, 0.5); noise(0.06, 0.25, 1800, 400); },
    err() { tone('sawtooth', 150, 110, 0.16, 0.22); },
    draw() { noise(0.05, 0.12, 4000, 1500, 0, 'bandpass'); },
    shoot() { tone('square', 900, 400, 0.06, 0.07); },
    hit() { tone('triangle', 240, 110, 0.05, 0.12); },
    kill() { tone('square', 420, 140, 0.1, 0.14); noise(0.09, 0.14, 2600, 500); },
    boom() { noise(0.5, 0.9, 1400, 70); tone('sine', 120, 38, 0.45, 0.8); },
    cannon() { noise(0.2, 0.5, 900, 120); tone('sine', 140, 60, 0.18, 0.4); },
    zap() { noise(0.25, 0.4, 7000, 600, 0, 'bandpass'); tone('sawtooth', 1200, 200, 0.2, 0.18); },
    frost() { tone('sine', 1400, 1800, 0.12, 0.08); tone('sine', 1900, 1300, 0.12, 0.06, 0.04); },
    ballista() { tone('sawtooth', 700, 120, 0.2, 0.2); noise(0.08, 0.2, 5000, 800); },
    trap() { tone('square', 220, 90, 0.12, 0.3); noise(0.1, 0.3, 3500, 900); },
    merge() { [440, 554, 659, 880].forEach((f, i) => tone('triangle', f, f, 0.18, 0.28, i * 0.06)); },
    fuse() { [330, 440, 554, 659, 880, 1108].forEach((f, i) => tone('triangle', f, f, 0.22, 0.3, i * 0.055)); noise(0.3, 0.15, 6000, 1000, 0.2, 'highpass'); },
    heal() { [523, 659, 784].forEach((f, i) => tone('sine', f, f, 0.25, 0.22, i * 0.07)); },
    coffee() { [392, 523, 659].forEach((f, i) => tone('square', f, f, 0.1, 0.1, i * 0.05)); },
    stall() { tone('sine', 800, 200, 0.5, 0.3); },
    keepHit() { tone('sawtooth', 110, 55, 0.3, 0.5); noise(0.25, 0.5, 600, 80); },
    wave() { tone('square', 262, 262, 0.12, 0.2); tone('square', 392, 392, 0.2, 0.2, 0.12); },
    boss() { tone('sawtooth', 98, 98, 0.6, 0.4); tone('sawtooth', 92, 92, 0.6, 0.4, 0.0); tone('sawtooth', 73, 73, 0.9, 0.4, 0.5); noise(0.8, 0.3, 300, 60); },
    clear() { [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.18, 0.18, i * 0.1)); },
    reward() { [659, 784, 988, 1319].forEach((f, i) => tone('triangle', f, f, 0.25, 0.3, i * 0.07)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone('sawtooth', f, f * 0.97, 0.4, 0.3, i * 0.25)); },
    unlock() { [784, 988, 1175, 1568].forEach((f, i) => tone('square', f, f, 0.14, 0.15, i * 0.08)); }
  };

  S.play = function (name) {
    if (!S.ctx || S.muted) return;
    const now = S.ctx.currentTime;
    if (S.last[name] && now - S.last[name] < 0.04) return; // rate-limit spammy sounds
    S.last[name] = now;
    try { FX[name] && FX[name](); } catch (e) { }
  };

  // very quiet procedural loop: A minor, bass + soft arp + hat
  const BASS = [110, 110, 87.3, 87.3, 130.8, 130.8, 98, 98];
  const ARP = [[220, 261.6, 329.6, 261.6], [174.6, 220, 261.6, 220], [261.6, 329.6, 392, 329.6], [196, 246.9, 293.7, 246.9]];
  function sched() {
    const c = S.ctx; if (!c || !S.musicOn) return;
    const spb = 60 / 104 / 2; // eighth notes
    while (S.nextT < c.currentTime + 0.25) {
      const st = S.step, t0 = S.nextT - c.currentTime;
      const bar = Math.floor(st / 8) % 4;
      if (st % 2 === 0) tone('triangle', BASS[(st / 2) % 8 | 0] || 110, 0, spb * 1.8, 0.7, t0, S.music);
      tone('square', ARP[bar][st % 4], 0, spb * 0.9, 0.12, t0, S.music);
      if (st % 2 === 1) {
        const src = c.createBufferSource(); src.buffer = S.noiseBuf;
        const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
        const g = c.createGain(); const t = c.currentTime + t0; g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
        src.connect(f); f.connect(g); g.connect(S.music); src.start(t); src.stop(t + 0.05);
      }
      S.nextT += spb; S.step++;
    }
  }
  S.startMusic = function () {
    if (!S.ctx || S.musicOn) return;
    S.musicOn = true; S.nextT = S.ctx.currentTime + 0.1; S.step = 0;
    S.timer = setInterval(sched, 60);
  };
  S.stopMusic = function () { S.musicOn = false; clearInterval(S.timer); };
  document.addEventListener('visibilitychange', function () {
    if (!S.ctx) return;
    if (document.hidden) { S.ctx.suspend(); } else { S.ctx.resume(); S.nextT = S.ctx.currentTime + 0.1; }
  });
  window.Snd = S;
})();
