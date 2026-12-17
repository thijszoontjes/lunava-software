/* Towerlit hero: a small looping demo of the game (tap, drop, slice, perfect, windows light up). */
(function () {
  var root = document.querySelector('.tl-game');
  if (!root) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COL = ['#e0634d', '#f2c14e', '#5fbf93', '#7fb2ea', '#e98bb1'];
  var OFFS = [0, 0.2, 0, 0, -0.14, 0, 0, 0.12, 0, 0, 0, -0.1];
  var W, H, FH, BW, GROUND;
  root.insertAdjacentHTML('beforeend',
    '<div class="tg-sky" aria-hidden="true"><i class="tg-sun"></i><i class="tg-cloud c1"></i><i class="tg-cloud c2"></i><i class="tg-cloud c3"></i><i class="tg-city"></i></div>' +
    '<div class="tg-world" aria-hidden="true"></div><div class="tg-fly" aria-hidden="true"></div>' +
    '<div class="tg-score" aria-hidden="true">0</div><div class="tg-msg" aria-hidden="true"></div>' +
    '<div class="tg-finger" aria-hidden="true"><svg viewBox="0 0 48 64"><path d="M18 6a4 4 0 0 1 8 0v22l3-1c3-1 6 .5 7 3l6 3c3 1.500 4 5 3 8l-3 13c-1 4-4 6-8 6H24c-4 0-7-2-9-5L6 41c-1-2 0-4 2-5s4-.5 5.500 1L18 42Z" fill="#f6cba6" stroke="#b9805a" stroke-width="2" stroke-linejoin="round"/></svg></div>');
  var world = root.querySelector('.tg-world'), fly = root.querySelector('.tg-fly'), score = root.querySelector('.tg-score'),
      msg = root.querySelector('.tg-msg'), finger = root.querySelector('.tg-finger');
  root.classList.add('live');

  function measure() { W = root.clientWidth; H = root.clientHeight; FH = W * 0.115; BW = W * 0.46; GROUND = H * 0.82; }
  measure();
  window.addEventListener('resize', function () { measure(); });

  var floors, cur, ty, camTarget, phase, t0, step, running = true, last = 0, end;
  function windows(w) { var n = Math.max(1, Math.round(w / (W * 0.13))), s = ''; for (var i = 0; i < n; i++) s += '<b style="animation-delay:' + (120 + i * 90) + 'ms"></b>'; return s; }
  function block(x, y, w, color) {
    var d = document.createElement('div'); d.className = 'tg-block';
    d.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + FH + 'px;background:' + color; return d;
  }
  function reset() {
    world.innerHTML = ''; fly.innerHTML = ''; floors = []; ty = 0; step = 0; score.textContent = '0';
    var base = block((W - BW * 1.15) / 2, GROUND, BW * 1.15, '#8a93b4'); base.className += ' tg-base'; world.appendChild(base);
    floors.push({ x: (W - BW) / 2, w: BW, el: null }); // top reference (first floor sits on base)
    floors[0].x = (W - BW * 1.15) / 2; floors[0].w = BW * 1.15;
    world.style.transform = 'translateY(0)'; spawn();
  }
  function spawn() {
    var prev = floors[floors.length - 1], off = OFFS[step % OFFS.length];
    var w = prev.w;
    cur = { w: w, x: -w, target: prev.x + off * w, color: COL[step % COL.length], perfect: off === 0, y: H * 0.2, el: null };
    cur.el = block(cur.x, cur.y, w, cur.color); fly.appendChild(cur.el);
    phase = 'move'; t0 = 0;
  }
  function topOfStack() { return GROUND - floors.length * FH; } // world top of next floor, minus own height below
  function nextWorldTop() { return GROUND - floors.length * FH; }
  function place() {
    var prev = floors[floors.length - 1], x = cur.x, w = cur.w, wt = nextWorldTop(), cutEl = null;
    if (cur.perfect) { x = prev.x; w = prev.w; } else {
      var L = Math.max(prev.x, x), R = Math.min(prev.x + prev.w, x + cur.w);
      var cutX, cutW;
      if (x < prev.x) { cutX = x; cutW = prev.x - x; } else { cutX = prev.x + prev.w; cutW = x + cur.w - cutX; }
      cutEl = block(cutX, wt + ty, cutW, cur.color); cutEl.className += ' tg-cut'; fly.appendChild(cutEl);
      requestAnimationFrame(function () { cutEl.style.transform = 'translate(' + (cutX < prev.x ? -1 : 1) * W * 0.12 + 'px,' + H * 0.6 + 'px) rotate(' + (cutX < prev.x ? -35 : 35) + 'deg)'; cutEl.style.opacity = '0'; });
      setTimeout(function () { if (cutEl.parentNode) cutEl.parentNode.removeChild(cutEl); }, 900);
      x = L; w = R - L;
    }
    fly.removeChild(cur.el);
    var el = block(x, wt, w, cur.color); el.innerHTML = '<span class="tg-win">' + windows(w) + '</span>'; if (cur.perfect) el.className += ' tg-perfect';
    world.appendChild(el); floors.push({ x: x, w: w, el: el }); step++; score.textContent = step;
    if (cur.perfect) { msg.textContent = 'Perfect!'; msg.className = 'tg-msg show'; setTimeout(function () { msg.className = 'tg-msg'; }, 700); }
    var topScreen = GROUND - (floors.length - 1) * FH;
    camTarget = Math.max(0, H * 0.5 - topScreen);
    if (step >= OFFS.length) { phase = 'end'; t0 = 0; } else spawn();
  }
  function tap() { finger.className = 'tg-finger down'; setTimeout(function () { finger.className = 'tg-finger'; }, 260); }
  function frame(now) {
    if (!running) { last = 0; return; }
    var dt = last ? Math.min(now - last, 50) : 16; last = now;
    ty += ((camTarget || 0) - ty) * Math.min(1, dt / 160); world.style.transform = 'translateY(' + ty.toFixed(1) + 'px)';
    if (phase === 'move') {
      cur.x += W * 0.00058 * dt; cur.el.style.left = cur.x + 'px';
      if (cur.x >= cur.target) { cur.x = cur.target; cur.el.style.left = cur.x + 'px'; phase = 'tap'; t0 = 0; tap(); }
    } else if (phase === 'tap') {
      t0 += dt; if (t0 > 150) { phase = 'drop'; t0 = 0; }
    } else if (phase === 'drop') {
      t0 += dt; var k = Math.min(1, t0 / 230), tgt = nextWorldTop() + ty, y = cur.y + (tgt - cur.y) * k * k;
      cur.el.style.top = y + 'px'; if (k >= 1) place();
    } else if (phase === 'end') {
      t0 += dt; if (t0 > 1500 && t0 < 1600) { root.classList.add('fade'); t0 = 1600; } if (t0 > 2200) { reset(); root.classList.remove('fade'); }
    }
    requestAnimationFrame(frame);
  }
  function staticTower() {
    reset(); fly.innerHTML = '';
    for (var i = 0; i < 6; i++) { var prev = floors[floors.length - 1], w = i ? prev.w * 0.93 : prev.w * 0.9, x = prev.x + (prev.w - w) / 2 + (i % 2 ? 3 : -3);
      var el = block(x, GROUND - floors.length * FH, w, COL[i % 5]); el.innerHTML = '<span class="tg-win">' + windows(w) + '</span>'; world.appendChild(el); floors.push({ x: x, w: w, el: el }); }
    score.textContent = '6'; root.classList.add('static');
  }
  if (reduce) { staticTower(); return; }
  reset();
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
    var v = e[0].isIntersecting; if (v && !running) { running = true; last = 0; requestAnimationFrame(frame); } else if (!v) running = false;
  }).observe(root);
  requestAnimationFrame(frame);
})();
