// Homepage hero, "from sketch to app": design lines draw the phone, the shell is
// printed over them, the real screen parts snap into place, the side phones join,
// the chart draws itself and a few app icons land. Plays once, about 3.5 seconds.
// Afterwards the temporary parts are removed and the original screenshots remain.
(() => {
  const figure = document.querySelector('.hero-image');
  if (!figure) return;

  const reveal = () => figure.classList.add('is-started');
  if (!figure.animate || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    reveal();
    return;
  }

  const phones = {
    main: figure.querySelector('.hero-phone--main'),
    left: figure.querySelector('.hero-phone--left'),
    right: figure.querySelector('.hero-phone--right'),
  };
  const chips = [...figure.querySelectorAll('.hero-chip')];
  const SPRING = 'cubic-bezier(.2, 1.25, .35, 1)';
  const SMOOTH = 'cubic-bezier(.22, 1, .36, 1)';

  // [top, right, bottom, left] as % of the screenshot, then where it flies in from
  const parts = {
    main: [
      { cut: [6, 0, 85, 0], from: [0, -50], at: 1350 },
      { cut: [16.4, 5, 53, 5], from: [-110, -10], at: 1470, round: 18 },
      { cut: [48.3, 5, 35.3, 5], from: [110, 0], at: 1620, round: 14 },
      { cut: [65.8, 4.5, 25, 4.5], from: [-110, 10], at: 1770, round: 14 },
      { cut: [76.3, 5, 9.5, 5], from: [90, 30], at: 1900, round: 12 },
      { cut: [91.3, 0, 0, 0], from: [0, 46], at: 2020 },
      { cut: [0, 0, 94, 0], from: [0, -24], at: 2100 },
    ],
    left: [
      { cut: [0, 0, 89, 0], from: [0, -30], at: 2350 },
      { cut: [11, 3, 71.2, 3], from: [-60, 0], at: 2430 },
      { cut: [55.5, 6, 35.2, 6], from: [-60, 20], at: 3050, round: 10 },
      { cut: [64.5, 3, 29, 3], from: [0, 30], at: 3150 },
      { cut: [73.5, 3, 7, 3], from: [0, 46], at: 3230, round: 14 },
      { cut: [92.5, 0, 0, 0], from: [0, 20], at: 3300 },
      { cut: [28.7, 5, 44.5, 5], wipe: true, at: 2650 },
    ],
    right: [
      { cut: [0, 0, 89.5, 0], from: [0, -30], at: 2500 },
      { cut: [10, 0, 78.5, 0], from: [60, 0], at: 2570 },
      { cut: [23, 3, 48, 3], from: [70, 0], at: 2680, round: 14 },
      { cut: [53, 3, 35.5, 3], from: [70, 10], at: 2820, round: 12 },
      { cut: [66.5, 0, 9.8, 0], from: [0, 40], at: 2960 },
      { cut: [90, 0, 0, 0], from: [0, 34], at: 3060 },
    ],
  };

  let animations = [];
  let temporary = [];
  let done = false;

  const play = (element, frames, delay, duration, easing = SMOOTH) => {
    const animation = element.animate(frames, { delay, duration, easing, fill: 'both' });
    animations.push(animation);
    return animation;
  };

  function finish() {
    if (done) return;
    done = true;
    figure.classList.remove('is-building');
    animations.forEach((animation) => animation.cancel());
    temporary.forEach((element) => element.remove());
    animations = [];
    temporary = [];
  }

  // thin design lines around the main phone, measured so they match at any size
  function sketch() {
    const phone = phones.main;
    const w = phone.offsetWidth;
    const h = phone.offsetHeight;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'hero-sketch');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.style.left = `${phone.offsetLeft}px`;
    svg.style.top = `${phone.offsetTop}px`;

    const add = (name, attributes, delay, duration) => {
      const shape = document.createElementNS(ns, name);
      Object.entries(attributes).forEach(([key, value]) => shape.setAttribute(key, value));
      svg.append(shape);
      if (name === 'circle') {
        play(shape, [{ opacity: 0 }, { opacity: 1 }], delay, 200);
      } else {
        shape.setAttribute('pathLength', '1');
        shape.style.strokeDasharray = '1 1';
        play(shape, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], delay, duration, 'cubic-bezier(.6, 0, .25, 1)');
      }
    };

    [[-34, 0, w + 34, 0], [-34, h, w + 34, h], [0, -34, 0, h + 34], [w, -34, w, h + 34]].forEach(([x1, y1, x2, y2], i) => {
      add('line', { x1, y1, x2, y2, class: 'is-guide' }, i * 70, 520);
    });
    [[0, 0], [w, 0], [0, h], [w, h]].forEach(([cx, cy], i) => add('circle', { cx, cy, r: 2.6 }, 360 + i * 60));
    add('rect', { x: 0, y: 0, width: w, height: h, rx: 35 }, 180, 800);
    add('rect', { x: 7, y: 8, width: w - 14, height: h - 16, rx: 29 }, 300, 760);
    parts.main.slice(1, 5).forEach(({ cut: [top, right, bottom, left] }, i) => {
      add('rect', {
        x: 6 + (w - 12) * (left / 100),
        y: 7 + (h - 14) * (top / 100),
        width: (w - 12) * (1 - (left + right) / 100),
        height: (h - 14) * (1 - (top + bottom) / 100),
        rx: 12,
      }, 520 + i * 90, 560);
    });

    figure.append(svg);
    temporary.push(svg);
    play(svg, [{ opacity: 1 }, { opacity: 0 }], 1500, 600, 'ease');
  }

  function pieces(name) {
    const phone = phones[name];
    const original = phone.querySelector('img');
    parts[name].forEach(({ cut, from, at, round = 0, wipe }) => {
      const [top, right, bottom, left] = cut;
      const piece = original.cloneNode(false);
      piece.alt = '';
      piece.loading = 'eager';
      piece.setAttribute('aria-hidden', 'true');
      piece.removeAttribute('fetchpriority');
      piece.classList.add('hero-piece');
      const clip = (r) => `inset(${top}% ${r}% ${bottom}% ${left}% round ${round}px)`;
      piece.style.clipPath = clip(right);
      piece.style.transformOrigin = `${(left + 100 - right) / 2}% ${(top + 100 - bottom) / 2}%`;
      phone.append(piece);
      temporary.push(piece);

      if (wipe) {
        play(piece, [{ clipPath: clip(100 - left) }, { clipPath: clip(right) }], at, 850, 'cubic-bezier(.45, .05, .25, 1)');
      } else {
        play(piece, [
          { opacity: 0, translate: `${from[0]}px ${from[1]}px`, scale: 1.12 },
          { opacity: 1, offset: 0.35 },
          { opacity: 1, translate: '0 0', scale: 1 },
        ], at, 620, SPRING);
      }
    });
  }

  function build() {
    figure.classList.add('is-building');
    reveal();
    sketch();

    // the shell is printed over the sketch, from the bottom up
    play(phones.main, [{ clipPath: 'inset(100% -60% -60% -60%)' }, { clipPath: 'inset(-60% -60% -60% -60%)' }], 850, 650, 'cubic-bezier(.65, 0, .35, 1)')
      // drop the clip right away, so the parts can fly in from outside the phone
      .finished.then((animation) => animation.cancel()).catch(() => {});

    play(phones.left, [{ opacity: 0, translate: '-90px 50px', scale: 0.9 }, { opacity: 1, translate: '0 0', scale: 1 }], 2000, 800, SPRING);
    play(phones.right, [{ opacity: 0, translate: '90px 60px', scale: 0.9 }, { opacity: 1, translate: '0 0', scale: 1 }], 2150, 800, SPRING);
    Object.keys(parts).forEach(pieces);

    chips.forEach((chip, i) => {
      play(chip, [
        { opacity: 0, translate: '0 -70px', scale: 0.4, rotate: `${i % 2 ? 16 : -16}deg` },
        { opacity: 1, translate: '0 0', scale: 1, rotate: '0deg' },
      ], 3100 + i * 130, 700, SPRING);
    });

    Promise.all(animations.map((animation) => animation.finished.catch(() => {}))).then(finish);
    // sizes are measured, so a resize or a hidden tab simply jumps to the end
    window.addEventListener('resize', finish, { once: true });
    window.setTimeout(finish, 6000);
  }

  const images = [...figure.querySelectorAll('img')];
  images.forEach((image) => { image.loading = 'eager'; });
  const ready = Promise.race([
    Promise.all(images.map((image) => image.decode().catch(() => {}))),
    new Promise((resolve) => window.setTimeout(resolve, 2500)),
  ]);

  const observer = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    ready.then(build);
  }, { threshold: 0.25 });
  observer.observe(figure);
})();
