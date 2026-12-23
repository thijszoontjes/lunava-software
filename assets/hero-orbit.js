// Homepage hero: three phones glide through the apps while every app icon circles
// around them. Uses the same app list and images as /journey. Without JavaScript
// the three phones in the HTML are simply shown.
(() => {
  const figure = document.querySelector('.hero-orbit-stage');
  const apps = window.LUNAVA_APPS;
  if (!figure || !apps) return;

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // apps with a plain upright screenshot take turns on the phones, in this order
  const featured = ['sunrise-alarm', 'geowimble', 'impostrich', 'visdag', 'tablepetal', 'dartpuffin', 'securesets', 'borderbadger',
    'duelgrove', 'stowmark', 'towerlit', 'scribeloft', 'tunebeat', 'crimpnest', 'pagevane', 'packwick']
    .map((slug) => apps.find((app) => app.slug === slug))
    .filter(Boolean);
  const shot = (app) => `journey/img/${app.slug}/1.webp`;
  const icon = (app) => `journey/img/${app.slug}/icon.webp`;
  const wrap = (i) => (i + featured.length) % featured.length;
  const make = (tag, className) => {
    const element = document.createElement(tag);
    element.className = className;
    return element;
  };

  // phones: front, right, left and one waiting out of sight
  const phones = [...figure.querySelectorAll('.ho-phone')];
  const spare = make('a', 'ho-phone');
  spare.innerHTML = '<img alt="" width="531" height="1150" decoding="async">';
  figure.append(spare);
  phones.push(spare);
  let slots = ['front', 'right', 'left', 'back'];
  let at = 0;
  const holds = [0, 1, 2, 3]; // front, right, left, hidden

  function assign(phone, index) {
    const app = featured[index];
    const image = phone.querySelector('img');
    if (!image.src.endsWith(shot(app))) image.src = shot(app);
    image.alt = `${app.name} screenshot`;
    phone.href = `${app.slug}/`;
    phone.setAttribute('aria-label', `${app.name}: ${app.kind}`);
    phone.dataset.app = app.slug;
  }
  phones.forEach((phone, i) => assign(phone, holds[i]));

  const apply = () => phones.forEach((phone, i) => {
    phone.dataset.slot = slots[i];
    const hidden = slots[i] === 'back';
    phone.tabIndex = hidden ? -1 : 0;
    phone.setAttribute('aria-hidden', hidden);
  });

  const caption = make('a', 'ho-caption');
  caption.innerHTML = '<img alt="" width="36" height="36"><span><b></b><small></small></span><i aria-hidden="true">→</i>';
  figure.append(caption);

  // every app, on a tilted ring around the phones
  const ring = apps.map((app) => {
    const link = make('a', 'ho-icon');
    link.href = `${app.slug}/`;
    link.title = app.name;
    link.setAttribute('aria-label', app.name);
    link.style.setProperty('--ac', app.ac);
    link.innerHTML = `<img src="${icon(app)}" alt="" width="46" height="46" decoding="async">`;
    figure.append(link);
    return { link, app, grow: 1 };
  });

  function announce() {
    const app = featured[at];
    caption.href = `${app.slug}/`;
    caption.querySelector('img').src = icon(app);
    caption.querySelector('b').textContent = app.name;
    caption.querySelector('small').textContent = app.kind;
    caption.style.setProperty('--ac', app.ac);
    figure.style.setProperty('--ac', app.ac);
  }

  function next() {
    // the hidden phone picks up the app after next, then everyone moves one place
    const back = slots.indexOf('back');
    assign(phones[back], wrap(at + 2));
    const order = { front: 'left', left: 'back', right: 'front', back: 'right' };
    slots = slots.map((slot) => order[slot]);
    at = wrap(at + 1);
    apply();
    caption.classList.add('is-changing');
    window.setTimeout(() => { announce(); caption.classList.remove('is-changing'); }, 260);
  }

  let width = 0;
  let height = 0;
  const measure = () => { width = figure.clientWidth; height = figure.clientHeight; };

  let turn = 0.4;
  let speed = 1;
  let spread = still ? 1 : 0;
  function draw(dt) {
    const small = width < 480;
    const half = small ? 17 : 23;
    const rx = Math.min(width / 2 - half - 2, 310);
    const ry = height * (small ? 0.4 : 0.42);
    const tilt = -0.2;
    const open = 1 - (1 - spread) ** 3;
    const current = featured[at].slug;
    ring.forEach((item, i) => {
      const angle = turn + (i / ring.length) * Math.PI * 2 - (1 - open) * 2.2;
      const x = Math.cos(angle) * rx * open;
      const y = Math.sin(angle) * ry * open;
      const depth = Math.sin(angle); // 1 is closest to you, -1 furthest away
      const near = (depth + 1) / 2;
      item.grow += ((item.app.slug === current ? 1.4 : 1) - item.grow) * Math.min(1, dt * 5);
      const scale = (0.66 + 0.38 * near) * item.grow;
      const style = item.link.style;
      style.transform = `translate3d(${x * Math.cos(tilt) - y * Math.sin(tilt)}px, ${x * Math.sin(tilt) + y * Math.cos(tilt)}px, 0) scale(${scale})`;
      style.zIndex = depth > 0.05 && spread > 0.6 ? 6 : 1; // fly out from behind the phones
      style.opacity = (0.5 + 0.5 * near) * Math.min(1, spread * 2);
      item.link.classList.toggle('is-on', item.app.slug === current);
    });
  }

  let frame = 0;
  let last = 0;
  let waited = 0;
  let calm = false;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    speed += ((calm ? 0.12 : 1) - speed) * Math.min(1, dt * 4);
    turn += dt * 0.11 * speed;
    spread = Math.min(1, spread + dt / 1.8);
    if (!calm && spread > 0.9) waited += dt;
    if (waited > 3.4) { waited = 0; next(); }
    draw(dt);
    frame = window.requestAnimationFrame(tick);
  }
  const run = (on) => {
    window.cancelAnimationFrame(frame);
    if (on && !still) { last = performance.now(); frame = window.requestAnimationFrame(tick); }
  };

  // hold still while you look at it
  figure.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') calm = true; });
  figure.addEventListener('pointerleave', () => { calm = false; });
  figure.addEventListener('focusin', () => { calm = true; });
  figure.addEventListener('focusout', () => { calm = false; });

  measure();
  announce();
  figure.classList.add('is-ready');
  draw(1);
  window.addEventListener('resize', () => { measure(); draw(0); });
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => { apply(); figure.classList.add('is-in'); }));
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => run(entry.isIntersecting)).observe(figure);
  else run(true);
})();
