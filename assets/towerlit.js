/* Towerlit hero: a looping demo of the real game look (oblique 2.5D blocks, Sage Cottage style, Altitude sky). */
(function () {
  var root = document.querySelector('.tl-game');
  if (!root) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); root.appendChild(cv);
  var ctx = cv.getContext('2d');
  var finger = document.createElement('div'); finger.className = 'tg-finger'; finger.setAttribute('aria-hidden', 'true');
  finger.innerHTML = '<svg viewBox="0 0 48 64"><path d="M18 6a4 4 0 0 1 8 0v22l3-1c3-1 6 .5 7 3l6 3c3 1.5 4 5 3 8l-3 13c-1 4-4 6-8 6H24c-4 0-7-2-9-5L6 41c-1-2 0-4 2-5s4-.5 5.500 1L18 42Z" fill="#f6cba6" stroke="#b9805a" stroke-width="2" stroke-linejoin="round"/></svg>';
  root.appendChild(finger); root.classList.add('live');

  // Values taken from the game code (GameConfig, Sage Cottage style, Altitude sky).
  var BH = 34, DX = 22, DY = 12, BASE_W = 100;
  var PAL = ['#8EA98B', '#EBDDC3', '#C9704F', '#2F6B75'], ACCENT = '#FFD76A', DETAIL = '#FFE9A8', OUTLINE = '#1B2347';
  var OFFS = [0, 0.2, 0, 0, -0.14, 0, 0, 0.12, 0, 0, 0, -0.1];
  var W, H, DPR, S, GY, camY = 0, camTarget = 0, time = 0;

  function hex(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(c, to, k) { var a = hex(c); return 'rgb(' + a.map(function (v) { return Math.round(v + (to - v) * k); }).join(',') + ')'; }
  function lighten(c, k) { return mix(c, 255, k); } function darken(c, k) { return mix(c, 0, k); }

  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, 2); W = root.clientWidth; H = root.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    S = Math.min(W / 460, H / 780); GY = H * 0.8;
  }
  var sx = function (x) { return W / 2 + x * S; }, sy = function (y) { return GY - (y - camY) * S; };

  // --- sky -------------------------------------------------------------------------------------
  var rnd = (function (seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; })(21);
  function skyline(count, minW, maxW, minH, maxH) { var out = [], x = -0.05; for (var i = 0; i < count; i++) { var w = minW + rnd() * (maxW - minW); out.push({ x: x, w: w, h: minH + rnd() * (maxH - minH) }); x += w * 0.92; } return out; }
  var FAR = skyline(26, .04, .1, .05, .16), NEAR = skyline(18, .06, .12, .04, .11);
  var CLOUDS = [{ y: .08, sp: .006, s: .1, o: .2 }, { y: .2, sp: .004, s: .12, o: .6 }, { y: .36, sp: .008, s: .08, o: .35 }, { y: .5, sp: .005, s: .1, o: .85 }];
  function drawSky() {
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5AA9E6'); g.addColorStop(1, '#DCEFFB');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var c = { x: W * .78, y: H * .17 + camY * S * .04 }, rg = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, W * .22);
    rg.addColorStop(0, 'rgba(255,243,176,.55)'); rg.addColorStop(1, 'rgba(255,243,176,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(c.x, c.y, W * .22, 0, 7); ctx.fill();
    ctx.fillStyle = '#FFE27A'; ctx.beginPath(); ctx.arc(c.x, c.y, W * .075, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    CLOUDS.forEach(function (k) {
      var x = ((k.o + time * k.sp) % 1.3 - .15) * W, y = (k.y * H + camY * S * .12) % (H * .7), s = k.s * W;
      ctx.beginPath(); ctx.ellipse(x + s * .9, y + s * .27, s * .9, s * .275, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x + s * .6, y + s * .1, s * .42, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x + s * 1.1, y + s * .18, s * .3, 0, 7); ctx.fill();
    });
    var camPx = camY * S;
    [[FAR, '#B7D3E3', .35, 1.6], [NEAR, '#8FB4C8', .6, 1.25]].forEach(function (L) {
      var base = GY + camPx * L[2]; if (base > H * 1.3) return; ctx.fillStyle = L[1];
      L[0].forEach(function (b) { var bh = b.h * H * L[3]; ctx.fillRect(b.x * W, base - bh, b.w * W + 1, bh + H); });
    });
    var gy = GY + camPx; if (gy < H) { ctx.fillStyle = darken('#8FB4C8', .18); ctx.fillRect(0, gy, W, H - gy + 2); ctx.fillStyle = lighten('#8FB4C8', .12); ctx.fillRect(0, gy, W, Math.max(2, H * .006)); }
  }

  // --- block (port of drawBlock, WINDOWS facade) ------------------------------------------------
  function poly(pts, fill, stroke, lw) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function drawBlock(floor, left, right, bottom, alpha) {
    var l = sx(left), r = sx(right), b = sy(bottom), t = sy(bottom + BH), w = r - l, h = b - t; if (w < .5) return;
    var dx = DX * S, dy = DY * S, base = PAL[floor % PAL.length], oc = 'rgba(27,35,71,.55)', sw = Math.max(1, S * .9);
    ctx.save(); ctx.globalAlpha = alpha;
    poly([r, b, r + dx, b - dy, r + dx, t - dy, r, t], darken(base, .24));
    poly([l, t, r, t, r + dx, t - dy, l + dx, t - dy], lighten(base, .22));
    var g = ctx.createLinearGradient(0, t, 0, b); g.addColorStop(0, lighten(base, .08)); g.addColorStop(1, darken(base, .06)); ctx.fillStyle = g; ctx.fillRect(l, t, w, h);
    var cell = h * .78, n = Math.max(1, Math.floor(w / cell)), step = w / n;
    for (var i = 0; i < n; i++) {
      var ww = Math.min(step * .52, h * .46), wh = h * .5, x = l + step * (i + .5) - ww / 2, y = t + h * .2, lit = (floor + i) % 3 !== 0;
      ctx.fillStyle = 'rgba(27,35,71,.55)'; rrect(x - ww * .12, y - wh * .08, ww * 1.24, wh * 1.16, ww * .2); ctx.fill();
      ctx.fillStyle = lit ? DETAIL : 'rgba(255,233,168,.35)'; rrect(x, y, ww, wh, ww * .14); ctx.fill();
      ctx.strokeStyle = 'rgba(27,35,71,.4)'; ctx.lineWidth = Math.max(1, ww * .06); ctx.beginPath(); ctx.moveTo(x + ww / 2, y); ctx.lineTo(x + ww / 2, y + wh); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,215,106,.55)'; ctx.fillRect(l, t + h * .86, w, h * .06);
    ctx.strokeStyle = oc; ctx.lineWidth = sw; ctx.strokeRect(l, t, w, h);
    poly([r, b, r + dx, b - dy, r + dx, t - dy, r, t], null, oc, sw); poly([l, t, r, t, r + dx, t - dy, l + dx, t - dy], null, oc, sw);
    ctx.restore();
  }

  // --- game state & effects ----------------------------------------------------------------------
  var tower, cur, phase, t0, step, pieces, parts, rings, texts, shake, flash, running = true, last = 0;
  function newRun() { tower = [{ left: -BASE_W / 2, right: BASE_W / 2 }]; step = 0; pieces = []; parts = []; rings = []; texts = []; camY = 0; camTarget = 0; spawn(); }
  function spawn() {
    var p = tower[tower.length - 1], w = p.right - p.left, off = OFFS[step % OFFS.length];
    cur = { w: w, left: -250 - w, target: p.left + off * w, y: (tower.length + 3.2) * BH, perfect: off === 0 }; phase = 'move'; t0 = 0;
  }
  function floorsReached() { return tower.length - 1; }
  function place() {
    var p = tower[tower.length - 1], left = cur.left, right = cur.left + cur.w, bottom = tower.length * BH, cx;
    if (cur.perfect) { left = p.left; right = p.right; } else {
      var L = Math.max(p.left, left), R = Math.min(p.right, right);
      if (left < p.left) pieces.push({ l: left, r: p.left, y: bottom, vy: 0, vx: -40, rot: 0, rs: -1.6, age: 0, f: tower.length });
      else pieces.push({ l: p.right, r: right, y: bottom, vy: 0, vx: 40, rot: 0, rs: 1.6, age: 0, f: tower.length });
      left = L; right = R; shake = .45;
    }
    tower.push({ left: left, right: right }); step++; cx = (left + right) / 2;
    if (cur.perfect) {
      var yTop = (tower.length) * BH; rings.push({ x: cx, y: yTop, hw: (right - left) / 2, age: 0 });
      for (var i = 0; i < 14; i++) { var a = Math.random() * Math.PI, sp = 50 + Math.random() * 110; parts.push({ x: cx + (Math.random() * 2 - 1) * (right - left) / 2, y: yTop, vx: Math.cos(a) * sp * (Math.random() < .5 ? -1 : 1) * .8, vy: Math.sin(a) * sp, life: 0, max: .7 + Math.random() * .6, r: 2 + Math.random() * 3, c: [ACCENT, '#FFE27A', '#EBDDC3', '#C9704F'][i % 4] }); }
      texts.push({ s: 'PERFECT', x: cx, y: yTop + 20, age: 0 }); shake = .25; flash = .1;
    }
    camTarget = Math.max(0, tower.length * BH - (GY - H * .42) / S);
    if (step >= OFFS.length) { phase = 'end'; t0 = 0; } else spawn();
  }
  function tap() { finger.className = 'tg-finger down'; setTimeout(function () { finger.className = 'tg-finger'; }, 260); }

  function update(dt) {
    time += dt; camY += (camTarget - camY) * Math.min(1, dt * 6);
    shake = Math.max(0, (shake || 0) - dt * 1.6); flash = Math.max(0, (flash || 0) - dt * .8);
    pieces.forEach(function (p) { p.age += dt; p.vy += 900 * dt; p.y -= p.vy * dt; p.l += p.vx * dt; p.r += p.vx * dt; p.rot += p.rs * dt; });
    parts.forEach(function (p) { p.life += dt; p.vy -= 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }); parts = parts.filter(function (p) { return p.life < p.max; });
    rings.forEach(function (r) { r.age += dt; }); rings = rings.filter(function (r) { return r.age < .45; });
    texts.forEach(function (t) { t.age += dt; t.y += 40 * dt; }); texts = texts.filter(function (t) { return t.age < .8; });
    pieces = pieces.filter(function (p) { return p.age < 1.4; });
    if (phase === 'move') { cur.left += 270 * dt; if (cur.left >= cur.target) { cur.left = cur.target; phase = 'tap'; t0 = 0; tap(); } }
    else if (phase === 'tap') { t0 += dt; if (t0 > .15) { phase = 'drop'; t0 = 0; cur.y0 = cur.y; } }
    else if (phase === 'drop') { t0 += dt; var k = Math.min(1, t0 / .22); cur.y = cur.y0 + (tower.length * BH - cur.y0) * k * k; if (k >= 1) place(); }
    else if (phase === 'end') { t0 += dt; if (t0 > 1.6) { newRun(); } }
  }

  // --- draw ------------------------------------------------------------------------------------
  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var shx = Math.sin(time * 83) * (shake || 0) * 4, shy = Math.sin(time * 71 + 1) * (shake || 0) * 3;
    ctx.save(); ctx.translate(shx, shy); drawSky();
    var top = tower[tower.length - 1];
    if (phase === 'move' || phase === 'tap' || phase === 'drop') {
      ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.5; ctx.setLineDash([7, 9]);
      [top.left, top.right].forEach(function (x) { ctx.beginPath(); ctx.moveTo(sx(x), sy(tower.length * BH)); ctx.lineTo(sx(x), sy(tower.length * BH + 150)); ctx.stroke(); }); ctx.setLineDash([]);
    }
    tower.forEach(function (b, i) { var s = sy(i * BH); if (s < -80 || s - BH * S > H + 80) return; drawBlock(i, b.left, b.right, i * BH, 1); });
    pieces.forEach(function (p) { var a = Math.max(0, 1 - p.age / 1.4), cx = sx((p.l + p.r) / 2), cy = sy(p.y) - BH * S / 2; ctx.save(); ctx.translate(cx, cy); ctx.rotate(p.rot); ctx.translate(-cx, -cy); drawBlock(p.f, p.l, p.r, p.y, a); ctx.restore(); });
    if (phase !== 'end' && cur) drawBlock(tower.length, cur.left, cur.left + cur.w, cur.y, 1);
    rings.forEach(function (r) { var k = r.age / .45; ctx.strokeStyle = 'rgba(255,233,168,' + (1 - k) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx(r.x), sy(r.y), (r.hw + 28 * k) * S, (10 + 6 * k) * S, 0, 0, 7); ctx.stroke(); });
    parts.forEach(function (p) { ctx.globalAlpha = Math.max(0, 1 - p.life / p.max); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.r * S, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
    ctx.restore();
    texts.forEach(function (t) { ctx.globalAlpha = Math.max(0, 1 - t.age / .8); ctx.font = '900 ' + Math.round(17 * S + 2) + 'px ui-rounded,"Trebuchet MS",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(27,35,71,.6)'; ctx.strokeText(t.s, sx(t.x), sy(t.y)); ctx.fillStyle = '#FFE27A'; ctx.fillText(t.s, sx(t.x), sy(t.y)); }); ctx.globalAlpha = 1;
    if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + flash + ')'; ctx.fillRect(0, 0, W, H); }
    hud();
  }
  function hud() {
    var r = W * .052, px = W * .105, py = H * .042 + r * .2;
    ctx.fillStyle = '#141a45'; ctx.beginPath(); ctx.arc(px, py + r * .22, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#2a3270'; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(px - r * .38, py - r * .38, r * .24, r * .76); ctx.fillRect(px + r * .14, py - r * .38, r * .24, r * .76);
    ctx.font = '900 ' + Math.round(W * .13) + 'px ui-rounded,"Trebuchet MS",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    var s = String(floorsReached()), x = W / 2, y = H * .075;
    ctx.fillStyle = '#3d6a9c'; ctx.fillText(s, x + W * .008, y + W * .01); ctx.fillStyle = '#FFF1D6'; ctx.fillText(s, x, y);
    var pw = W * .15, ph = W * .08, cx = W - W * .05 - pw, cy = H * .025;
    ctx.fillStyle = 'rgba(30,40,92,.85)'; rrect(cx, cy, pw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = '#F2A93B'; ctx.beginPath(); ctx.arc(cx + ph * .55, cy + ph / 2, ph * .3, 0, 7); ctx.fill();
    ctx.font = '800 ' + Math.round(ph * .5) + 'px ui-rounded,"Trebuchet MS",system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText('1', cx + ph * 1.05, cy + ph * .66);
  }

  var prev = 0;
  function frame(now) {
    if (!running) { prev = 0; return; }
    var dt = prev ? Math.min((now - prev) / 1000, .05) : .016; prev = now; update(dt); draw(); requestAnimationFrame(frame);
  }
  size(); window.addEventListener('resize', function () { size(); if (reduce) draw(); });
  newRun();
  if (reduce) { // still picture: three floors like the real game screen
    for (var i = 0; i < 3; i++) { var p = tower[tower.length - 1]; tower.push({ left: p.left + (i === 0 ? 0 : i === 1 ? 14 : 0) + (i === 2 ? 10 : 0), right: p.right - (i === 0 ? 0 : 0) + (i === 1 ? 14 : 0) }); }
    phase = 'end'; draw(); return;
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { var v = e[0].isIntersecting; if (v && !running) { running = true; requestAnimationFrame(frame); } else if (!v) running = false; }).observe(root);
  requestAnimationFrame(frame);
})();
