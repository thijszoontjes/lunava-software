// Saluun screenshots: pointing at (or tapping) the one behind tilts it to the front.
// A copy fades in on top while both move, so the change of order never pops.
(() => {
  const stack = document.querySelector('.saluun-band .project-images--desktop');
  if (!stack) return;

  const cards = [...stack.querySelectorAll('.saluun-preview')];
  if (cards.length !== 2) return;

  const overlapping = window.matchMedia('(min-width: 621px)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let front = cards[1];
  let wanted = front;
  let busy = false;

  const setFront = (card) => {
    cards.forEach((c) => {
      c.classList.toggle('is-front', c === card);
      c.classList.toggle('is-back', c !== card);
    });
    front = card;
  };

  const flip = async () => {
    if (busy || wanted === front || !overlapping.matches) return;
    const rising = wanted;
    const falling = front;

    if (calm.matches || !rising.animate) {
      setFront(rising);
      return;
    }

    busy = true;
    const ghost = rising.cloneNode(true);
    ghost.removeAttribute('data-reveal');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.classList.remove('is-front', 'is-back'); // these would keep the copy underneath
    ghost.classList.add('saluun-preview--ghost');
    ghost.querySelectorAll('img').forEach((img) => {
      img.loading = 'eager';
      img.decoding = 'sync';
    });
    Object.assign(ghost.style, {
      left: `${rising.offsetLeft}px`,
      top: `${rising.offsetTop}px`,
      width: `${rising.offsetWidth}px`,
    });
    stack.append(ghost);

    // the primary sits on the left, the secondary on the right
    const side = rising === cards[0] ? -1 : 1;
    const timing = { duration: 560, easing: 'cubic-bezier(.4, 0, .2, 1)' };
    const lift = [
      { translate: '0 0', rotate: 'y 0deg', scale: '1' },
      { translate: `${side * 22}px -14px`, rotate: `y ${side * -16}deg`, scale: '1.04', offset: 0.45 },
      { translate: '0 0', rotate: 'y 0deg', scale: '1' },
    ];
    const sink = [
      { translate: '0 0', scale: '1' },
      { translate: `${side * -16}px 8px`, scale: '.96', offset: 0.45 },
      { translate: '0 0', scale: '1' },
    ];

    const running = [
      rising.animate(lift, timing),
      ghost.animate(lift, timing),
      falling.animate(sink, timing),
      ghost.animate(
        [{ opacity: 0, easing: 'ease-in-out' }, { opacity: 1, offset: 0.75 }, { opacity: 1 }],
        { duration: timing.duration },
      ),
    ];

    await Promise.allSettled(running.map((animation) => animation.finished));
    setFront(rising);
    ghost.remove();
    busy = false;
    flip(); // the pointer may have moved on in the meantime
  };

  cards.forEach((card) => {
    const ask = () => {
      wanted = card;
      flip();
    };
    card.addEventListener('pointerenter', ask);
    card.addEventListener('click', ask);
  });
})();
