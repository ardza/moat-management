/* Moat Management - all art is drawn in code. No external assets. */
(function () {
  'use strict';
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
  function eyes(c, x, y, gap, r, look) {
    c.fillStyle = '#fff'; circ(c, x - gap, y, r); c.fill(); circ(c, x + gap, y, r); c.fill();
    c.fillStyle = '#111'; circ(c, x - gap + (look || 0), y + 1, r * 0.5); c.fill(); circ(c, x + gap + (look || 0), y + 1, r * 0.5); c.fill();
  }

  // All sprites are drawn in a 100x100 box centred on (0,0).
  const SPR = {
    archer(c, t) {
      c.fillStyle = '#2b3656'; rr(c, -32, 24, 64, 16, 7); c.fill();
      c.fillStyle = '#2f9e62'; c.beginPath(); c.moveTo(-24, 28); c.quadraticCurveTo(0, -34, 24, 28); c.closePath(); c.fill();
      c.fillStyle = '#f2c9a0'; circ(c, 0, -6, 14); c.fill();
      c.fillStyle = '#1d7048'; c.beginPath(); c.arc(0, -8, 16, Math.PI, 0); c.lineTo(10, -2); c.quadraticCurveTo(0, -10, -10, -2); c.closePath(); c.fill();
      eyes(c, 0, -4, 5.5, 3.2, 0);
      c.strokeStyle = '#8a5a2b'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.arc(20, 8, 30, -1.15, 1.15); c.stroke();
      c.strokeStyle = '#eee'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(20 + 30 * Math.cos(-1.15), 8 + 30 * Math.sin(-1.15)); c.lineTo(20 + 30 * Math.cos(1.15), 8 + 30 * Math.sin(1.15)); c.stroke();
    },
    wall(c) {
      c.fillStyle = '#2b3656'; rr(c, -34, 30, 68, 10, 5); c.fill();
      c.fillStyle = '#8c98a8'; rr(c, -28, -40, 56, 74, 6); c.fill();
      c.fillStyle = '#a9b4c2'; rr(c, -28, -40, 56, 12, 6); c.fill();
      c.strokeStyle = '#5e6a7a'; c.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const y = -26 + i * 21;
        rr(c, -22, y, 44, 18, 3); c.stroke();
        c.fillStyle = '#e9d36a'; rr(c, -8, y + 6, 16, 5, 2); c.fill();
        c.fillStyle = '#fff'; rr(c, -14, y + 1.5, 28, 3, 1); c.fill();
      }
    },
    trap(c) {
      c.fillStyle = '#3a2f2a'; rr(c, -40, 14, 80, 24, 8); c.fill();
      c.fillStyle = '#c8ccd2';
      for (let i = 0; i < 5; i++) {
        const x = -32 + i * 16;
        c.beginPath(); c.moveTo(x - 7, 20); c.lineTo(x, -22 + (i % 2) * 8); c.lineTo(x + 7, 20); c.closePath(); c.fill();
      }
      c.fillStyle = '#e8b830'; rr(c, -40, 22, 80, 8, 3); c.fill();
      c.fillStyle = '#222';
      for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-40 + i * 16, 22); c.lineTo(-32 + i * 16, 22); c.lineTo(-40 + i * 16 + 12, 30); c.lineTo(-40 + i * 16 + 4, 30); c.closePath(); c.fill(); }
    },
    frost(c, t) {
      c.fillStyle = '#2b3656'; rr(c, -32, 26, 64, 14, 6); c.fill();
      c.fillStyle = '#d6e6f2'; circ(c, 0, 0, 34); c.fill();
      c.fillStyle = '#7fd6ff'; circ(c, 0, 0, 27); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = i * Math.PI / 3 + (t || 0) * 0.4;
        c.beginPath(); c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); c.lineTo(-Math.cos(a) * 20, -Math.sin(a) * 20); c.stroke();
      }
      c.fillStyle = '#17324a'; circ(c, 0, 0, 5); c.fill();
    },
    cannon(c) { // trebuchet
      c.fillStyle = '#6a4a2a'; c.beginPath(); c.moveTo(-34, 36); c.lineTo(0, -8); c.lineTo(34, 36); c.lineTo(22, 36); c.lineTo(0, 8); c.lineTo(-22, 36); c.closePath(); c.fill();
      c.strokeStyle = '#a77a45'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-26, 18); c.lineTo(28, -34); c.stroke();
      c.fillStyle = '#555c66'; rr(c, -40, 10, 22, 22, 4); c.fill();
      c.fillStyle = '#222'; circ(c, 30, -36, 9); c.fill();
      c.fillStyle = '#e85d3a'; circ(c, 28, -38, 3); c.fill();
    },
    ballista(c) {
      c.fillStyle = '#2b3656'; rr(c, -32, 28, 64, 12, 6); c.fill();
      c.fillStyle = '#7a5530'; rr(c, -6, -34, 12, 66, 4); c.fill();
      c.strokeStyle = '#a77a45'; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-38, -8); c.quadraticCurveTo(0, -42, 38, -8); c.stroke();
      c.strokeStyle = '#eee'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-38, -8); c.lineTo(0, 12); c.lineTo(38, -8); c.stroke();
      c.fillStyle = '#d9dde3'; c.beginPath(); c.moveTo(0, -46); c.lineTo(7, -28); c.lineTo(-7, -28); c.closePath(); c.fill();
      c.fillStyle = '#e8b830'; c.fillRect(-2, -30, 4, 30);
    },
    banner(c, t) {
      c.fillStyle = '#2b3656'; rr(c, -26, 30, 52, 10, 5); c.fill();
      c.fillStyle = '#c9ced6'; rr(c, -30, -42, 5, 78, 2); c.fill();
      const w = Math.sin((t || 0) * 3) * 2;
      c.fillStyle = '#e24f9b'; c.beginPath(); c.moveTo(-25, -38); c.lineTo(36, -38 + w); c.lineTo(36, 14 + w); c.lineTo(-25, 14); c.closePath(); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); // little cat-ish "hang in there" star
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 13; c.lineTo(6 + Math.cos(a) * r, -12 + Math.sin(a) * r); }
      c.closePath(); c.fill();
      c.fillRect(-16, 2, 42, 3);
    },
    // spells
    bomb(c, t) {
      c.fillStyle = '#20232b'; circ(c, -4, 8, 30); c.fill();
      c.fillStyle = '#3a3f4b'; circ(c, -14, -2, 9); c.fill();
      c.strokeStyle = '#b08a4a'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(12, -16); c.quadraticCurveTo(26, -34, 34, -26); c.stroke();
      c.fillStyle = '#ffd35a'; circ(c, 36, -26 + Math.sin((t || 0) * 12) * 2, 8); c.fill();
      c.fillStyle = '#ff6a3a'; circ(c, 36, -26, 4); c.fill();
    },
    zap(c) {
      c.fillStyle = '#ffe14a'; c.strokeStyle = '#a77a10'; c.lineWidth = 3; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(10, -44); c.lineTo(-24, 6); c.lineTo(-2, 6); c.lineTo(-12, 44); c.lineTo(26, -10); c.lineTo(4, -10); c.lineTo(20, -44); c.closePath(); c.fill(); c.stroke();
    },
    mend(c) {
      c.fillStyle = '#e8f7ee'; circ(c, 0, 0, 34); c.fill();
      c.fillStyle = '#2fbf71'; rr(c, -9, -24, 18, 48, 5); c.fill(); rr(c, -24, -9, 48, 18, 5); c.fill();
    },
    coffee(c, t) {
      c.fillStyle = '#f2efe6'; rr(c, -26, -6, 44, 38, 9); c.fill();
      c.strokeStyle = '#f2efe6'; c.lineWidth = 7; c.beginPath(); c.arc(20, 12, 11, -1.4, 1.4); c.stroke();
      c.fillStyle = '#5a3416'; rr(c, -22, -4, 36, 10, 5); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 4; c.lineCap = 'round';
      for (let i = 0; i < 2; i++) { const x = -12 + i * 16, o = Math.sin((t || 0) * 3 + i) * 3; c.beginPath(); c.moveTo(x, -14); c.quadraticCurveTo(x + 8 + o, -26, x, -38); c.stroke(); }
    },
    stall(c, t) {
      c.fillStyle = '#e9edf5'; circ(c, 0, 2, 34); c.fill();
      c.strokeStyle = '#3a4a78'; c.lineWidth = 5; circ(c, 0, 2, 34); c.stroke();
      c.lineCap = 'round'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -20); c.moveTo(0, 2); c.lineTo(16, 10); c.stroke();
      c.fillStyle = '#e24f4f'; c.fillRect(-30, -42, 60, 8);
    },
    brain(c, t) {
      c.fillStyle = '#ff9ec6'; circ(c, -12, -4, 22); c.fill(); circ(c, 12, -4, 22); c.fill(); circ(c, 0, 12, 20); c.fill();
      c.strokeStyle = '#c4527f'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, -22); c.quadraticCurveTo(-6, 0, 0, 24); c.moveTo(-18, -4); c.quadraticCurveTo(-8, 4, -2, -2); c.moveTo(18, 4); c.quadraticCurveTo(8, 10, 2, 6); c.stroke();
    },
    // enemies
    intern(c, t) {
      const b = Math.sin((t || 0) * 8) * 2;
      c.fillStyle = '#5fbf4a'; c.beginPath(); c.ellipse(0, 6 + b, 28, 30, 0, 0, 7); c.fill();
      c.fillStyle = '#4aa338'; c.beginPath(); c.moveTo(-26, -14 + b); c.lineTo(-44, -26 + b); c.lineTo(-22, -4 + b); c.fill(); c.beginPath(); c.moveTo(26, -14 + b); c.lineTo(44, -26 + b); c.lineTo(22, -4 + b); c.fill();
      c.translate(0, b); eyes(c, 0, -2, 10, 7, 0); c.translate(0, -b);
      c.fillStyle = '#d33'; c.beginPath(); c.moveTo(-4, 14 + b); c.lineTo(4, 14 + b); c.lineTo(7, 38 + b); c.lineTo(0, 44 + b); c.lineTo(-7, 38 + b); c.closePath(); c.fill();
      c.strokeStyle = '#1b3a54'; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, 12 + b); c.lineTo(0, 22 + b); c.lineTo(10, 12 + b); c.stroke();
    },
    bat(c, t) {
      const f = Math.sin((t || 0) * 18) * 14;
      c.fillStyle = '#7a4fd0';
      c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(-30, -26 - f, -48, -2 - f); c.quadraticCurveTo(-34, 4, -28, 14); c.quadraticCurveTo(-18, 6, -6, 12); c.fill();
      c.beginPath(); c.moveTo(6, 0); c.quadraticCurveTo(30, -26 - f, 48, -2 - f); c.quadraticCurveTo(34, 4, 28, 14); c.quadraticCurveTo(18, 6, 6, 12); c.fill();
      c.fillStyle = '#5a35a8'; c.beginPath(); c.ellipse(0, 6, 15, 20, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-12, -10); c.lineTo(-8, -26); c.lineTo(-2, -12); c.fill(); c.beginPath(); c.moveTo(12, -10); c.lineTo(8, -26); c.lineTo(2, -12); c.fill();
      eyes(c, 0, 0, 6, 4, 0);
      c.fillStyle = '#fff'; c.fillRect(-4, 10, 3, 5); c.fillRect(1, 10, 3, 5);
    },
    auditor(c, t) {
      const b = Math.sin((t || 0) * 6) * 2;
      c.fillStyle = '#e8e4d6'; rr(c, -22, -34 + b, 44, 40, 16); c.fill();
      c.fillStyle = '#e8e4d6'; rr(c, -14, 2 + b, 28, 14, 4); c.fill();
      c.fillStyle = '#222'; circ(c, -9, -14 + b, 8); c.fill(); circ(c, 9, -14 + b, 8); c.fill();
      c.strokeStyle = '#222'; c.lineWidth = 3; rr(c, -16, -22 + b, 14, 14, 3); c.stroke(); rr(c, 2, -22 + b, 14, 14, 3); c.stroke();
      c.fillStyle = '#fff'; circ(c, -9, -14 + b, 3); c.fill(); circ(c, 9, -14 + b, 3); c.fill();
      c.fillStyle = '#222'; for (let i = -2; i <= 2; i++) c.fillRect(i * 6 - 1.5, -2 + b, 3, 7);
      c.fillStyle = '#4a5a7a'; rr(c, -24, 16 + b, 48, 26, 6); c.fill();
      c.fillStyle = '#f6e9b0'; rr(c, 4, 20 + b, 24, 24, 3); c.fill();
      c.fillStyle = '#888'; for (let i = 0; i < 3; i++) c.fillRect(8, 25 + i * 6 + b, 16, 2);
    },
    shaman(c, t) {
      const b = Math.sin((t || 0) * 5) * 2;
      c.fillStyle = '#3d8c72'; c.beginPath(); c.moveTo(-26, 40); c.quadraticCurveTo(0, -50 + b, 26, 40); c.closePath(); c.fill();
      c.fillStyle = '#e6d3a0'; circ(c, 0, -8 + b, 13); c.fill();
      c.fillStyle = '#2a6552'; c.beginPath(); c.arc(0, -10 + b, 16, Math.PI, 0); c.lineTo(0, -34 + b); c.closePath(); c.fill();
      eyes(c, 0, -6 + b, 5.5, 3.2, 0);
      c.strokeStyle = '#8a5a2b'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(30, 40); c.lineTo(30, -30); c.stroke();
      c.fillStyle = '#7dffb3'; circ(c, 30, -34 + Math.sin((t || 0) * 6) * 2, 9); c.fill();
      c.fillStyle = '#fff'; c.fillRect(27, -38, 6, 2.5); c.fillRect(30 - 1.25, -41, 2.5, 8);
    },
    slime(c, t) {
      const s = 1 + Math.sin((t || 0) * 5) * 0.06;
      c.save(); c.scale(1 / s, s);
      c.fillStyle = '#4aa8e0'; c.beginPath(); c.moveTo(-34, 30); c.quadraticCurveTo(-38, -34, 0, -34); c.quadraticCurveTo(38, -34, 34, 30); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)'; circ(c, -14, -16, 7); c.fill();
      c.restore();
      eyes(c, 0, -2, 9, 6, 0);
    },
    slimelet(c, t) { c.save(); c.scale(0.7, 0.7); c.translate(0, 14); SPR.slime(c, t); c.restore(); },
    orc(c, t) {
      const b = Math.sin((t || 0) * 4) * 2;
      c.fillStyle = '#9a4a32'; c.beginPath(); c.ellipse(0, 6 + b, 36, 34, 0, 0, 7); c.fill();
      c.fillStyle = '#b25a3c'; c.beginPath(); c.ellipse(0, -10 + b, 28, 24, 0, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-14, 0 + b); c.lineTo(-10, -12 + b); c.lineTo(-6, 0 + b); c.fill(); c.beginPath(); c.moveTo(14, 0 + b); c.lineTo(10, -12 + b); c.lineTo(6, 0 + b); c.fill();
      c.fillStyle = '#fff'; c.fillRect(-10, -26 + b, 8, 5); c.fillStyle = '#c11'; eyes(c, 0, -18 + b, 11, 5, 0);
      c.fillStyle = '#243b66'; c.beginPath(); c.moveTo(-6, 10 + b); c.lineTo(6, 10 + b); c.lineTo(10, 36 + b); c.lineTo(0, 44 + b); c.lineTo(-10, 36 + b); c.closePath(); c.fill();
      c.fillStyle = '#e8e8e8'; rr(c, 20, 12 + b, 22, 28, 3); c.fill(); c.fillStyle = '#999'; c.fillRect(24, 18 + b, 14, 2); c.fillRect(24, 24 + b, 14, 2);
    },
    boss1(c, t) { // The Regional Director
      const b = Math.sin((t || 0) * 3) * 2;
      c.fillStyle = '#3a3050'; c.beginPath(); c.ellipse(0, 12 + b, 42, 38, 0, 0, 7); c.fill();
      c.fillStyle = '#b8764e'; c.beginPath(); c.ellipse(0, -14 + b, 30, 28, 0, 0, 7); c.fill();
      c.fillStyle = '#eee'; c.fillRect(-26, -2 + b, 52, 5);
      c.fillStyle = '#ffd24a'; c.beginPath(); c.moveTo(-22, -36 + b); c.lineTo(-22, -52 + b); c.lineTo(-10, -42 + b); c.lineTo(0, -56 + b); c.lineTo(10, -42 + b); c.lineTo(22, -52 + b); c.lineTo(22, -36 + b); c.closePath(); c.fill();
      c.fillStyle = '#c22'; eyes(c, 0, -14 + b, 12, 6, 0);
      c.strokeStyle = '#111'; c.lineWidth = 4; c.beginPath(); c.moveTo(-18, -26 + b); c.lineTo(-6, -22 + b); c.moveTo(18, -26 + b); c.lineTo(6, -22 + b); c.stroke();
      c.fillStyle = '#c22'; c.beginPath(); c.moveTo(-6, 16 + b); c.lineTo(6, 16 + b); c.lineTo(10, 42 + b); c.lineTo(0, 50 + b); c.lineTo(-10, 42 + b); c.closePath(); c.fill();
      c.fillStyle = '#fff'; rr(c, -12, 4 + b, 24, 10, 3); c.fill();
    },
    boss2(c, t) { // Acquisitions Dragon
      const f = Math.sin((t || 0) * 5) * 10;
      c.fillStyle = '#8a1f2a';
      c.beginPath(); c.moveTo(-14, -6); c.quadraticCurveTo(-54, -44 - f, -60, 0); c.quadraticCurveTo(-44, -4, -38, 18); c.quadraticCurveTo(-26, 8, -14, 14); c.fill();
      c.beginPath(); c.moveTo(14, -6); c.quadraticCurveTo(54, -44 - f, 60, 0); c.quadraticCurveTo(44, -4, 38, 18); c.quadraticCurveTo(26, 8, 14, 14); c.fill();
      c.fillStyle = '#c0313f'; c.beginPath(); c.ellipse(0, 10, 28, 36, 0, 0, 7); c.fill();
      c.fillStyle = '#e8c36a'; c.beginPath(); c.ellipse(0, 18, 16, 26, 0, 0, 7); c.fill();
      c.fillStyle = '#c0313f'; c.beginPath(); c.ellipse(0, -22, 24, 20, 0, 0, 7); c.fill();
      c.fillStyle = '#e8d7a0'; c.beginPath(); c.moveTo(-18, -34); c.lineTo(-24, -52); c.lineTo(-8, -38); c.fill(); c.beginPath(); c.moveTo(18, -34); c.lineTo(24, -52); c.lineTo(8, -38); c.fill();
      c.fillStyle = '#ffd24a'; eyes(c, 0, -26, 10, 6, 0);
      c.fillStyle = '#7a1822'; circ(c, -5, -12, 2.5); c.fill(); circ(c, 5, -12, 2.5); c.fill();
      c.fillStyle = '#222'; rr(c, -9, -4, 18, 12, 3); c.fill();
      c.fillStyle = '#fff'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('M&A', 0, 5);
    }
  };

  const CARD_COLORS = { unit: ['#2f6fd0', '#173b7a'], trap: ['#d08a22', '#7a4d0e'], spell: ['#9a4fd8', '#51207f'] };

  function drawSprite(c, id, x, y, size, t, opts) {
    opts = opts || {};
    c.save(); c.translate(x, y); const k = size / 100; c.scale(k, k);
    if (opts.flip) c.scale(1, -1);
    (SPR[id] || SPR.intern)(c, t || 0);
    c.restore();
  }

  function costOrb(c, x, y, r, cost, affordable) {
    c.fillStyle = affordable === false ? '#555' : '#ffd24a'; circ(c, x, y, r); c.fill();
    c.strokeStyle = '#6a4a00'; c.lineWidth = Math.max(1.5, r * 0.18); circ(c, x, y, r); c.stroke();
    c.fillStyle = '#2a1c00'; c.font = '800 ' + Math.round(r * 1.35) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(String(cost), x, y + r * 0.06);
  }

  function drawCard(c, card, x, y, w, h, o) {
    o = o || {};
    const col = CARD_COLORS[card.kind] || CARD_COLORS.unit;
    c.save();
    if (o.alpha != null) c.globalAlpha = o.alpha;
    c.translate(x + w / 2, y + h / 2); if (o.scale) c.scale(o.scale, o.scale); if (o.rot) c.rotate(o.rot); c.translate(-w / 2, -h / 2);
    // shadow/outline
    c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, 2, 4, w, h, w * 0.12); c.fill();
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
    c.fillStyle = g; rr(c, 0, 0, w, h, w * 0.12); c.fill();
    c.lineWidth = o.selected ? 4 : 2.5; c.strokeStyle = o.selected ? '#fff6a8' : (o.dim ? '#444' : ['#aab4c8', '#7fd6ff', '#ffd24a'][card.rarity || 0]);
    rr(c, 0, 0, w, h, w * 0.12); c.stroke();
    // art window
    c.fillStyle = 'rgba(10,14,30,0.45)'; rr(c, w * 0.08, h * 0.12, w * 0.84, h * 0.58, w * 0.1); c.fill();
    c.save(); c.beginPath(); rr(c, w * 0.08, h * 0.12, w * 0.84, h * 0.58, w * 0.1); c.clip();
    drawSprite(c, card.art || card.id, w / 2, h * 0.41, Math.min(w * 0.82, h * 0.56), o.t || 0);
    c.restore();
    // name
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let fs = Math.round(w * 0.15); c.font = '800 ' + fs + 'px system-ui,-apple-system,sans-serif';
    while (c.measureText(card.name).width > w * 0.9 && fs > 8) { fs--; c.font = '800 ' + fs + 'px system-ui,-apple-system,sans-serif'; }
    c.fillText(card.name, w / 2, h * 0.82);
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.font = '700 ' + Math.round(w * 0.1) + 'px system-ui,sans-serif';
    c.fillText(card.kind === 'unit' ? 'DEFENDER' : card.kind === 'trap' ? 'TRAP' : 'SPELL', w / 2, h * 0.93);
    costOrb(c, w * 0.17, h * 0.1, w * 0.14, card.cost, o.afford);
    if (o.dim) { c.fillStyle = 'rgba(0,0,0,0.45)'; rr(c, 0, 0, w, h, w * 0.12); c.fill(); }
    c.restore();
  }

  window.Art = { rr, circ, SPR, drawSprite, drawCard, costOrb, CARD_COLORS };
})();
