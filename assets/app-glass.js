// Liquid glass tiles: the hovered or focused tile grows into a larger square, only
// to the right and downwards (to the left and downwards for tiles too close to the
// right edge). Its row neighbours on that side shrink, staying square, and the rows
// below are pushed down. Nothing above or in the top edge of the row ever moves.
//
// All geometry runs on one spring. Because every value follows the same equation,
// the gaps between tiles stay constant during the animation, also when you change
// your mind halfway.
(() => {
  const list = document.querySelector('[data-glass-tiles]');
  if (!list) return;

  const stage = list.parentElement;
  const items = [...list.children];
  const desktop = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 761px)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const GAP = 12;
  const OPEN = 288;
  const SMALLEST = 0.56; // how far right neighbours may shrink before a tile opens leftwards
  const STIFFNESS = 190;
  const DAMPING = 22; // slightly under critical: a soft, small overshoot

  const tiles = items.map(() => ({ now: {}, speed: {}, goal: {} }));
  const box = { now: {}, speed: {}, goal: {} }; // height of the grid
  const springs = [...tiles, box];
  let live = false;
  let open = -1;
  let entry = null; // where the open tile was when the pointer picked it
  let wanted = -1;
  let timer = 0;
  let frame = 0;
  let last = 0;
  let width = 0;

  // wide screens use two rows where possible
  const columnsFor = (total) => (total >= 1040 ? Math.min(8, Math.max(7, Math.ceil(items.length / 2))) : total >= 780 ? 5 : 4);

  function aim() {
    const total = list.clientWidth;
    const cols = columnsFor(total);
    const base = (total - GAP * (cols - 1)) / cols;
    const grow = Math.max(0, OPEN - base);
    const rows = Math.ceil(items.length / cols);
    const openRow = open < 0 ? -1 : Math.floor(open / cols);

    box.goal.height = rows * base + (rows - 1) * GAP + (open < 0 ? 0 : grow);
    list.style.setProperty('--open-size', `${base + grow}px`);

    for (let row = 0; row < rows; row += 1) {
      const start = row * cols;
      const count = Math.min(cols, items.length - start);
      const active = row === openRow ? open - start : -1;
      const offset = (total - (count * base + (count - 1) * GAP)) / 2;
      const top = row * (base + GAP) + (openRow >= 0 && row > openRow ? grow : 0);
      const places = Array.from({ length: count }, (_, i) => ({ x: offset + i * (base + GAP), size: base }));

      if (active >= 0) {
        const big = base + grow;
        const rest = places[active].x;
        const after = count - active - 1;
        const room = total - rest - big - after * GAP; // left over for the tiles on the right
        const fitsRight = after ? room / after >= base * SMALLEST : room >= -0.5;

        if (fitsRight) {
          // left edge stays put: only the tiles to the right make way
          const size = after ? Math.min(base, room / after) : base;
          places[active] = { x: rest, size: big };
          for (let i = active + 1; i < count; i += 1) {
            places[i] = { x: rest + big + GAP + (i - active - 1) * (size + GAP), size };
          }
        } else {
          // right edge stays put: only the tiles to the left make way
          const edge = rest + base;
          const x = edge - big;
          const size = active ? Math.min(base, (x - active * GAP) / active) : base;
          const first = Math.max(0, Math.min(offset, x - active * (size + GAP)));
          places[active] = { x, size: big };
          for (let i = 0; i < active; i += 1) places[i] = { x: first + i * (size + GAP), size };
        }
      }

      places.forEach((place, i) => {
        const goal = tiles[start + i].goal;
        goal.x = place.x;
        goal.y = top;
        goal.size = place.size;
        goal.p = i === active ? 1 : 0;
        items[start + i].classList.toggle('is-open', i === active);
      });
    }
  }

  function paint(index) {
    const { now } = tiles[index];
    const { style } = items[index];
    style.setProperty('--x', `${now.x}px`);
    style.setProperty('--y', `${now.y}px`);
    style.setProperty('--size', `${now.size}px`);
    style.setProperty('--p', now.p.toFixed(4));
  }

  function paintBox() {
    list.style.height = `${box.now.height}px`;
  }

  function snap() {
    cancelAnimationFrame(frame);
    frame = 0;
    springs.forEach((spring) => {
      Object.keys(spring.goal).forEach((key) => {
        spring.now[key] = spring.goal[key];
        spring.speed[key] = 0;
      });
    });
    tiles.forEach((_, index) => paint(index));
    paintBox();
  }

  function step(time) {
    let left = Math.min(0.05, (time - last) / 1000);
    last = time;
    while (left > 0) {
      const dt = Math.min(left, 1 / 240);
      left -= dt;
      springs.forEach((tile) => {
        Object.keys(tile.goal).forEach((key) => {
          tile.speed[key] += (STIFFNESS * (tile.goal[key] - tile.now[key]) - DAMPING * tile.speed[key]) * dt;
          tile.now[key] += tile.speed[key] * dt;
        });
      });
    }
    const moving = springs.some((tile) => Object.keys(tile.goal).some((key) => (
      Math.abs(tile.goal[key] - tile.now[key]) > (key === 'p' ? 0.002 : 0.1) || Math.abs(tile.speed[key]) > (key === 'p' ? 0.02 : 1)
    )));
    if (!moving) return snap();
    tiles.forEach((_, index) => paint(index));
    paintBox();
    frame = requestAnimationFrame(step);
  }

  function move() {
    aim();
    if (calm.matches) return snap();
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
  }

  function show(index, delay) {
    if (index === wanted) return;
    wanted = index;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      open = index;
      entry = index < 0 ? null : { ...tiles[index].now };
      move();
    }, delay);
  }

  function enable() {
    live = true;
    stage.classList.add('is-live');
    list.classList.add('is-live');
    width = list.clientWidth;
    aim();
    snap();
  }

  function disable() {
    live = false;
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    open = wanted = -1;
    entry = null;
    stage.classList.remove('is-live');
    list.classList.remove('is-live');
    list.removeAttribute('style');
    items.forEach((item) => {
      item.classList.remove('is-open');
      item.removeAttribute('style');
    });
  }

  const inside = (square, x, y) => (
    x >= square.x && x <= square.x + square.size && y >= square.y && y <= square.y + square.size
  );

  // Pick by position instead of by element, so that tiles sliding under a moving
  // pointer cannot steal the focus from the tile that is opening.
  stage.addEventListener('pointermove', (event) => {
    if (!live || event.pointerType === 'touch') return;
    const frameBox = list.getBoundingClientRect();
    const x = event.clientX - frameBox.left;
    const y = event.clientY - frameBox.top;
    let index = -1;

    if (open >= 0 && inside(tiles[open].goal, x, y)) {
      index = open;
      if (entry && !inside(entry, x, y)) entry = null;
    } else if (open >= 0 && entry && inside(entry, x, y)) {
      index = open;
    } else {
      index = tiles.findIndex((tile) => inside(tile.now, x, y));
    }
    if (index < 0) return;

    const tileBox = items[index].getBoundingClientRect();
    items[index].firstElementChild.style.setProperty('--mx', `${event.clientX - tileBox.left}px`);
    items[index].firstElementChild.style.setProperty('--my', `${event.clientY - tileBox.top}px`);

    if (index === open) {
      window.clearTimeout(timer);
      wanted = open;
    } else {
      show(index, open < 0 ? 90 : 60);
    }
  });

  items.forEach((item, index) => {
    item.addEventListener('focusin', (event) => {
      // keyboard focus only: a mouse click should not re-run the animation
      if (live && event.target.matches(':focus-visible')) show(index, 0);
    });
  });

  stage.addEventListener('pointerleave', () => {
    if (live && !list.querySelector(':focus-visible')) show(-1, 140);
  });
  list.addEventListener('focusout', (event) => {
    if (live && !list.contains(event.relatedTarget)) show(-1, 0);
  });
  list.addEventListener('keydown', (event) => {
    if (live && event.key === 'Escape') show(-1, 0);
  });

  new ResizeObserver(() => {
    if (!live || list.clientWidth === width) return;
    width = list.clientWidth;
    aim();
    snap();
  }).observe(stage);

  desktop.addEventListener('change', () => (desktop.matches ? enable() : disable()));
  if (desktop.matches) enable();
})();
