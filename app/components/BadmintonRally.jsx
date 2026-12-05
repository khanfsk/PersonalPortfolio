'use client';

import { useEffect, useRef } from 'react';

/* ---------- court geometry (logical px) ---------- */
const W = 800, H = 380;
const GROUND = 340, NET_X = 400, NET_TOP = 245, NET_BOTTOM = 292;
const LEFT_IN = 20, RIGHT_IN = 780;
const SHOULDER = 80;      // shoulder height above the floor
const REACH = 80;         // racket reach from the shoulder
const WIN = 7;

/* ---------- shuttle physics: gravity + quadratic drag ---------- */
const G = 1000, VT = 650, K = G / (VT * VT);

const COL = {
  ivory: '#f2e6cc', ink: '#1c1510', red: '#a3301c', ochre: '#d9982a',
  indigo: '#24386a', floor: '#e3cfa2', skin: '#c8834f', soft: '#4a3f33',
};

function step(s, dt) {
  const v = Math.hypot(s.vx, s.vy);
  s.vx += -K * v * s.vx * dt;
  s.vy += (G - K * v * s.vy) * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
}

function flight(x, y, vx, vy) {
  const s = { x, y, vx, vy };
  let netY = null, t = 0;
  const dt = 1 / 240;
  while (s.y < GROUND && t < 6) {
    const px = s.x;
    step(s, dt);
    t += dt;
    if (netY === null && (px - NET_X) * (s.x - NET_X) <= 0) netY = s.y;
  }
  return { landX: s.x, netY };
}

/* Find a launch that lands at targetX and clears the net, trying each angle in turn */
function aim(x, y, dir, targetX, angles) {
  for (const deg of angles) {
    const a = (deg * Math.PI) / 180;
    let lo = 80, hi = 3200;
    for (let i = 0; i < 28; i++) {
      const m = (lo + hi) / 2;
      const r = flight(x, y, dir * Math.cos(a) * m, -Math.sin(a) * m);
      if ((r.landX - targetX) * dir < 0) lo = m; else hi = m;
    }
    const vx = dir * Math.cos(a) * lo, vy = -Math.sin(a) * lo;
    const r = flight(x, y, vx, vy);
    if (r.netY !== null && r.netY < NET_TOP - 8) return { vx, vy };
  }
  const a = (70 * Math.PI) / 180;
  return { vx: dir * Math.cos(a) * 1300, vy: -Math.sin(a) * 1300 };
}

function smash(x, y, dir, speed) {
  const dx = Math.max((NET_X - x) * dir, 30);
  let a = Math.atan2(NET_TOP - 14 - y, dx);           // downward angle that just clears the tape
  a = Math.min(Math.max(a, 0.06), 0.5);
  return { vx: dir * Math.cos(a) * speed, vy: Math.sin(a) * speed };
}

const rand = (a, b) => a + Math.random() * (b - a);
const shoulder = (pl) => ({ x: pl.x + pl.dir * 8, y: GROUND - SHOULDER });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function newGame() {
  return {
    state: 'intro',               // intro | serve | play | point | over
    p: { x: 200, dir: 1, target: 200, swing: -1, shot: 'clear', hit: false, keys: { l: false, r: false } },
    a: { x: 600, dir: -1, swing: -1, plan: null, delay: 0 },
    s: { x: 222, y: GROUND - 72, vx: 0, vy: 0 },
    trail: [],
    server: 'p', last: null,
    score: { p: 0, a: 0 },
    rally: 0, best: 0,
    msg: '', sub: '', timer: 0,
    touch: false,
  };
}

export default function BadmintonRally({ fontFamily = 'Georgia, serif' }) {
  const canvasRef = useRef(null);
  const gameRef = useRef(newGame());

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0, last = 0, visible = true;
    if (process.env.NODE_ENV !== 'production') window.__rally = gameRef; // for automated play-testing

    /* ---------- game logic ---------- */
    const g = () => gameRef.current;

    function holdShuttle() {
      const G_ = g();
      const pl = G_.server === 'p' ? G_.p : G_.a;
      G_.s = { x: pl.x + pl.dir * 22, y: GROUND - 72, vx: 0, vy: 0 };
      G_.trail = [];
    }

    function startServe() {
      const G_ = g();
      G_.state = 'serve';
      G_.last = null;
      G_.rally = 0;
      G_.a.x = 600; G_.a.plan = null;
      if (G_.server === 'p') { G_.msg = ''; G_.sub = G_.touch ? 'Tap to serve' : 'Click or press Space to serve'; }
      else { G_.msg = ''; G_.sub = ''; G_.timer = 0.9; }
      holdShuttle();
    }

    function launch(by, v) {
      const G_ = g();
      G_.s.vx = v.vx; G_.s.vy = v.vy;
      G_.last = by;
      G_.rally += 1;
      G_.best = Math.max(G_.best, G_.rally);
      if (by === 'p') { G_.a.delay = 0.16; G_.a.plan = null; }
    }

    function serve(by) {
      const G_ = g();
      G_.state = 'play';
      G_.sub = '';
      const s = G_.s;
      const v = by === 'p'
        ? aim(s.x, s.y, 1, rand(620, 720), [45, 55, 65])
        : aim(s.x, s.y, -1, rand(80, 190), [45, 55, 65]);
      launch(by, v);
    }

    function playerHit() {
      const G_ = g(), s = G_.s, p = G_.p;
      let v;
      if (p.shot === 'drop') v = aim(s.x, s.y, 1, rand(440, 500), [8, 15, 25, 35, 45, 55]);
      else if (s.y < GROUND - 140) v = smash(s.x, s.y, 1, 1350);
      else v = aim(s.x, s.y, 1, rand(660, 750), [38, 45, 55, 65]);
      launch('p', v);
    }

    function aiHit() {
      const G_ = g(), s = G_.s, a = G_.a;
      a.swing = 0;
      let v;
      const r = Math.random();
      if (s.y < GROUND - 140 && a.x < 580 && r < 0.55) v = smash(s.x, s.y, -1, 1100);
      else if (r < 0.06) v = aim(s.x, s.y, -1, rand(2, 14), [40, 50]);            // the odd one sails long
      else if (r < 0.4) v = aim(s.x, s.y, -1, rand(300, 355), [8, 15, 25, 35, 45, 55]);
      else v = aim(s.x, s.y, -1, rand(50, 140), [38, 45, 55, 65]);
      launch('a', v);
    }

    function planAI() {
      const s = { ...g().s };
      let t = 0, inter = null;
      while (s.y < GROUND && t < 6) {
        step(s, 1 / 120); t += 1 / 120;
        if (inter === null && s.vy > 0 && s.x > NET_X + 10 && s.y >= GROUND - SHOULDER - 8) inter = s.x;
      }
      return { x: inter ?? s.x, leave: s.x > RIGHT_IN + 4 || s.x < NET_X };
    }

    function award(landX, netted) {
      const G_ = g();
      const inP = landX >= LEFT_IN && landX < NET_X;
      const inA = landX > NET_X && landX <= RIGHT_IN;
      let winner, why;
      if (netted) { winner = G_.last === 'p' ? 'a' : 'p'; why = 'Into the net'; }
      else if (inP) { winner = 'a'; why = G_.rally > 6 ? `Point Farhan · ${G_.rally}-shot rally` : 'Point Farhan'; }
      else if (inA) { winner = 'p'; why = G_.rally > 6 ? `Your point · ${G_.rally}-shot rally` : 'Your point'; }
      else { winner = G_.last === 'p' ? 'a' : 'p'; why = 'Out'; }
      G_.score[winner] += 1;
      G_.server = winner;
      if (G_.score[winner] >= WIN) {
        G_.state = 'over';
        if (winner === 'p') { G_.msg = 'You beat #87 in Alberta.'; G_.sub = "Impressive. Now let's talk: fkhan3@ualberta.ca"; }
        else { G_.msg = `Farhan wins ${G_.score.a}–${G_.score.p}`; G_.sub = 'Click for a rematch'; }
      } else {
        G_.state = 'point'; G_.msg = why; G_.sub = ''; G_.timer = 1.2;
      }
    }

    function tryPlayerSwing(shot) {
      const p = g().p;
      if (p.swing < 0) { p.swing = 0; p.hit = false; p.shot = shot; }
    }

    function update(dt) {
      const G_ = g(), p = G_.p, a = G_.a, s = G_.s;

      // player movement
      if (p.keys.l || p.keys.r) p.target = p.x + ((p.keys.r ? 1 : 0) - (p.keys.l ? 1 : 0)) * 80;
      const tgt = Math.min(Math.max(p.target, 40), NET_X - 28);
      const dp = tgt - p.x;
      p.x += Math.sign(dp) * Math.min(Math.abs(dp), 560 * dt);

      // swings
      if (p.swing >= 0) { p.swing += dt; if (p.swing > 0.24) p.swing = -1; }
      if (a.swing >= 0) { a.swing += dt; if (a.swing > 0.24) a.swing = -1; }

      if (G_.state === 'serve') {
        if (G_.server === 'a') { G_.timer -= dt; if (G_.timer <= 0) { a.swing = 0; serve('a'); } }
        holdShuttle();
        return;
      }
      if (G_.state === 'point') {
        G_.timer -= dt;
        if (G_.timer <= 0) startServe();
      }

      // AI movement
      if (G_.state === 'play' && G_.last === 'p') {
        if (a.delay > 0) a.delay -= dt;
        else if (!a.plan) a.plan = planAI();
      }
      const home = 600;
      const aTarget = a.plan && G_.last === 'p' ? (a.plan.leave ? home : a.plan.x + 8) : home;
      const da = Math.min(Math.max(aTarget, NET_X + 28), 765) - a.x;
      a.x += Math.sign(da) * Math.min(Math.abs(da), 370 * dt);

      if (G_.state !== 'play') return;

      // hits
      const touchAuto = G_.touch && p.swing < 0 && G_.last !== 'p' && s.x < NET_X && dist(s, shoulder(p)) < REACH - 4;
      if (touchAuto) tryPlayerSwing(p.x > 290 && s.y > NET_TOP - 40 ? 'drop' : 'clear');
      if (p.swing >= 0 && p.swing < 0.16 && !p.hit && G_.last !== 'p' && s.x < NET_X && dist(s, shoulder(p)) < REACH) {
        p.hit = true;
        playerHit();
      }
      if (G_.last !== 'a' && s.x > NET_X && a.plan && !a.plan.leave && dist(s, shoulder(a)) < REACH - 6) aiHit();

      // shuttle flight, sub-stepped so the net can't be tunnelled through
      const n = 4;
      for (let i = 0; i < n; i++) {
        const px = s.x;
        step(s, dt / n);
        if ((px - NET_X) * (s.x - NET_X) <= 0 && s.y > NET_TOP && px !== s.x && !s.netted) {
          s.netted = true;
          s.x = px + (px < NET_X ? -3 : 3);
          s.vx = -s.vx * 0.12;
          s.vy = Math.max(s.vy, 0) * 0.3;
        }
        if (s.y >= GROUND) {
          s.y = GROUND; s.vx = 0; s.vy = 0;
          award(s.x, s.netted);
          s.netted = false;
          break;
        }
      }
      G_.trail.push({ x: s.x, y: s.y });
      if (G_.trail.length > 10) G_.trail.shift();
    }

    /* ---------- drawing ---------- */
    function figure(pl, color, label) {
      const x = pl.x, feet = GROUND, d = pl.dir;
      ctx.fillStyle = 'rgba(28,21,16,0.15)';
      ctx.beginPath(); ctx.ellipse(x, feet + 4, 24, 4, 0, 0, Math.PI * 2); ctx.fill();

      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // legs
      ctx.strokeStyle = COL.ink; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 3, feet - 40); ctx.lineTo(x - 13, feet); ctx.moveTo(x + 3, feet - 40); ctx.lineTo(x + 13, feet); ctx.stroke();
      // torso
      ctx.fillStyle = color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x - 12, feet - 78); ctx.lineTo(x + 12, feet - 78); ctx.lineTo(x + 10, feet - 38); ctx.lineTo(x - 10, feet - 38); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = COL.ochre; ctx.fillRect(x - 10, feet - 46, 20, 5); ctx.strokeRect(x - 10, feet - 46, 20, 5);
      // head, hair, almond eye
      const hx = x + d * 2, hy = feet - 92;
      ctx.fillStyle = COL.skin;
      ctx.beginPath(); ctx.arc(hx, hy, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = COL.ink;
      ctx.beginPath(); ctx.arc(hx, hy, 12, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(hx - d * 10, hy - 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = COL.ivory; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(hx + d * 6, hy + 1, 3.4, 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(hx + d * 7, hy + 1, 1.3, 0, Math.PI * 2); ctx.fill();

      // racket arm: angle from vertical, positive toward the net
      let th = 0.35;
      if (pl.swing >= 0) { const k = Math.min(pl.swing / 0.2, 1); const e = 1 - Math.pow(1 - k, 3); th = -1.9 + e * 3.0; }
      const sh = shoulder(pl);
      const ux = d * Math.sin(th), uy = -Math.cos(th);
      const hand = { x: sh.x + ux * 24, y: sh.y + uy * 24 };
      ctx.strokeStyle = COL.ink; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
      ctx.strokeStyle = COL.skin; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
      const neck = { x: hand.x + ux * 20, y: hand.y + uy * 20 };
      ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.lineTo(neck.x, neck.y); ctx.stroke();
      ctx.save();
      ctx.translate(neck.x + ux * 12, neck.y + uy * 12);
      ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);
      ctx.fillStyle = 'rgba(242,230,204,0.55)';
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 0.7;
      ctx.beginPath(); for (let i = -5; i <= 5; i += 2.5) { ctx.moveTo(i, -10); ctx.lineTo(i, 10); ctx.moveTo(-7, i * 1.6); ctx.lineTo(7, i * 1.6); } ctx.stroke();
      ctx.restore();

      ctx.fillStyle = COL.soft; ctx.font = '12px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(label, x, feet + 30);
    }

    function shuttle(s) {
      let ux = s.vx, uy = s.vy;
      const m = Math.hypot(ux, uy);
      if (m < 30) { ux = 0; uy = 1; } else { ux /= m; uy /= m; }
      // skirt trails behind the cork
      const bx = s.x - ux * 17, by = s.y - uy * 17;
      const px = -uy, py = ux;
      ctx.lineJoin = 'round';
      ctx.fillStyle = '#fbf6ea'; ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(s.x - ux * 3 + px * 3, s.y - uy * 3 + py * 3); ctx.lineTo(bx + px * 7, by + py * 7); ctx.lineTo(bx - px * 7, by - py * 7); ctx.lineTo(s.x - ux * 3 - px * 3, s.y - uy * 3 - py * 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = COL.red; ctx.lineWidth = 2;
      const rx = s.x - ux * 9, ry = s.y - uy * 9;
      ctx.beginPath(); ctx.moveTo(rx + px * 4.6, ry + py * 4.6); ctx.lineTo(rx - px * 4.6, ry - py * 4.6); ctx.stroke();
      ctx.fillStyle = COL.ochre; ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    function draw() {
      const G_ = g();
      ctx.fillStyle = COL.ivory; ctx.fillRect(0, 0, W, H);

      // floor and court markings
      ctx.fillStyle = COL.floor; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.strokeStyle = COL.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();
      ctx.strokeStyle = COL.ivory; ctx.lineWidth = 3;
      for (const mx of [LEFT_IN, NET_X - 85, NET_X + 85, RIGHT_IN]) { ctx.beginPath(); ctx.moveTo(mx, GROUND + 4); ctx.lineTo(mx, GROUND + 16); ctx.stroke(); }

      // net
      ctx.strokeStyle = COL.ink; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(NET_X, GROUND); ctx.lineTo(NET_X, NET_TOP - 6); ctx.stroke();
      ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(28,21,16,0.55)';
      ctx.beginPath();
      for (let y = NET_TOP; y <= NET_BOTTOM; y += 6) { ctx.moveTo(NET_X - 6, y); ctx.lineTo(NET_X + 6, y); }
      for (let x = NET_X - 6; x <= NET_X + 6; x += 4) { ctx.moveTo(x, NET_TOP); ctx.lineTo(x, NET_BOTTOM); }
      ctx.stroke();
      ctx.fillStyle = COL.red; ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.5;
      ctx.fillRect(NET_X - 7, NET_TOP - 3, 14, 6); ctx.strokeRect(NET_X - 7, NET_TOP - 3, 14, 6);

      // score
      ctx.textAlign = 'center'; ctx.fillStyle = COL.ink;
      ctx.font = `40px ${fontFamily}`;
      ctx.fillText(`${G_.score.p}`, NET_X - 60, 52);
      ctx.fillText(`${G_.score.a}`, NET_X + 60, 52);
      ctx.fillStyle = COL.red; ctx.fillText('·', NET_X, 50);
      ctx.font = '12px ui-monospace, monospace'; ctx.fillStyle = COL.soft;
      ctx.fillText('YOU', NET_X - 60, 72);
      ctx.fillText('FARHAN', NET_X + 60, 72);
      if (G_.best > 1) { ctx.textAlign = 'right'; ctx.fillText(`best rally ${G_.best}`, W - 16, 24); }
      ctx.textAlign = 'left'; ctx.fillText(`first to ${WIN}`, 16, 24);

      figure(G_.p, COL.indigo, 'you');
      figure(G_.a, COL.red, '#87 AB');

      // shuttle shadow + trail
      const s = G_.s;
      if (G_.state !== 'intro') {
        ctx.fillStyle = 'rgba(28,21,16,0.18)';
        ctx.beginPath(); ctx.ellipse(s.x, GROUND + 3, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
        G_.trail.forEach((t, i) => {
          ctx.fillStyle = `rgba(163,48,28,${(i / G_.trail.length) * 0.25})`;
          ctx.beginPath(); ctx.arc(t.x, t.y, 2, 0, Math.PI * 2); ctx.fill();
        });
        shuttle(s);
      }

      // messages
      if (G_.state === 'intro' || G_.msg) {
        const title = G_.state === 'intro' ? 'Rally with Farhan' : G_.msg;
        const sub = G_.state === 'intro'
          ? (G_.touch ? 'Drag to move · swings are automatic · tap to start' : 'Move: mouse or ← →   ·   Clear/smash: click or Space   ·   Drop: right-click or K')
          : G_.sub;
        ctx.textAlign = 'center';
        ctx.font = `34px ${fontFamily}`;
        const tw = Math.max(ctx.measureText(title).width, 200);
        ctx.font = '13px ui-sans-serif, system-ui, sans-serif';
        const sw = ctx.measureText(sub).width;
        const bw = Math.max(tw, sw) + 56, bh = sub ? 96 : 66, bx = W / 2 - bw / 2, by = 112;
        ctx.fillStyle = COL.ivory; ctx.strokeStyle = COL.ink; ctx.lineWidth = 2.5;
        ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = COL.red; ctx.fillRect(bx + 5, by + 5, bw - 10, 4);
        ctx.fillStyle = COL.ink; ctx.font = `34px ${fontFamily}`;
        ctx.fillText(title, W / 2, by + 50);
        if (sub) { ctx.font = '13px ui-sans-serif, system-ui, sans-serif'; ctx.fillStyle = COL.soft; ctx.fillText(sub, W / 2, by + 78); }
      } else if (G_.sub) {
        ctx.textAlign = 'center'; ctx.font = '13px ui-sans-serif, system-ui, sans-serif'; ctx.fillStyle = COL.soft;
        ctx.fillText(G_.sub, W / 2, 128);
      }
    }

    function frame(ts) {
      const dt = Math.min((ts - last) / 1000 || 0, 1 / 30);
      last = ts;
      if (g().state !== 'intro' && g().state !== 'over') update(dt);
      draw();
      if (visible) raf = requestAnimationFrame(frame);
    }

    /* ---------- input ---------- */
    const toX = (clientX) => {
      const r = canvas.getBoundingClientRect();
      return ((clientX - r.left) / r.width) * W;
    };
    function primary(shot) {
      const G_ = g();
      if (G_.state === 'intro') { holdShuttle(); startServe(); return; }
      if (G_.state === 'over') { gameRef.current = { ...newGame(), touch: G_.touch, best: G_.best }; holdShuttle(); startServe(); return; }
      if (G_.state === 'serve' && G_.server === 'p') { G_.p.swing = 0; G_.p.hit = true; serve('p'); return; }
      if (G_.state === 'play' && !G_.touch) tryPlayerSwing(shot);
    }
    const onMove = (e) => {
      if (e.pointerType === 'touch') g().touch = true;
      g().p.target = toX(e.clientX) - 8;
    };
    const onDown = (e) => {
      if (e.pointerType === 'touch') { g().touch = true; g().p.target = toX(e.clientX) - 8; }
      canvas.focus({ preventScroll: true });
      primary(e.button === 2 ? 'drop' : 'clear');
    };
    const onKey = (down) => (e) => {
      const k = e.key.toLowerCase();
      const p = g().p;
      if (k === 'arrowleft' || k === 'a') { p.keys.l = down; e.preventDefault(); }
      else if (k === 'arrowright' || k === 'd') { p.keys.r = down; e.preventDefault(); }
      else if (k === ' ' || k === 'j') { e.preventDefault(); if (down && !e.repeat) primary('clear'); }
      else if (k === 'k') { e.preventDefault(); if (down && !e.repeat) primary('drop'); }
    };
    const keyDown = onKey(true), keyUp = onKey(false);
    const noMenu = (e) => e.preventDefault();

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('keydown', keyDown);
    canvas.addEventListener('keyup', keyUp);
    canvas.addEventListener('contextmenu', noMenu);

    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
      if (visible && !was) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
    io.observe(canvas);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('keydown', keyDown);
      canvas.removeEventListener('keyup', keyUp);
      canvas.removeEventListener('contextmenu', noMenu);
    };
  }, [fontFamily]);

  return (
    <canvas
      ref={canvasRef}
      tabIndex={0}
      aria-label="Badminton mini-game: rally against Farhan, first to 7 points"
      className="block w-full h-auto outline-none cursor-crosshair select-none"
      style={{ aspectRatio: `${W} / ${H}`, touchAction: 'pan-y', border: `2px solid ${COL.ink}`, boxShadow: `6px 6px 0 ${COL.ink}` }}
    />
  );
}
