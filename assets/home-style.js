// Homepage: letters of the headline swell near the pointer and the buttons lean
// towards it. Only with a mouse and when motion is welcome.
(() => {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const title = document.querySelector('.hero-title');
  if (title) {
    const letters = [...title.querySelectorAll('.hero-title__letter')];
    // hold every letter at its normal width, so a lighter weight cannot move the text
    let locked = false;
    const unlock = () => {
      locked = false;
      letters.forEach((letter) => letter.style.removeProperty('width'));
    };
    window.addEventListener('resize', unlock);

    title.addEventListener('pointermove', (event) => {
      if (!locked) {
        if (title.getAnimations({ subtree: true }).some((a) => a.playState === 'running')) return;
        const widths = letters.map((letter) => parseFloat(getComputedStyle(letter).width));
        letters.forEach((letter, i) => { letter.style.width = `${widths[i]}px`; });
        locked = true;
      }
      // read all positions first, then write, to avoid repeated layout work
      const centres = letters.map((letter) => {
        const box = letter.getBoundingClientRect();
        return [box.left + box.width / 2, box.top + box.height / 2];
      });
      letters.forEach((letter, i) => {
        const distance = Math.hypot(event.clientX - centres[i][0], event.clientY - centres[i][1]);
        const near = Math.max(0, 1 - distance / 160);
        letter.style.setProperty('--weight', Math.round(390 - near * 190));
      });
    });
    title.addEventListener('pointerleave', () => letters.forEach((letter) => letter.style.removeProperty('--weight')));
  }

  document.querySelectorAll('.lv-button').forEach((button) => {
    button.addEventListener('pointermove', (event) => {
      const box = button.getBoundingClientRect();
      button.style.setProperty('--x', `${((event.clientX - box.left) / box.width - 0.5) * 8}px`);
      button.style.setProperty('--y', `${((event.clientY - box.top) / box.height - 0.5) * 6}px`);
    });
    button.addEventListener('pointerleave', () => {
      button.style.removeProperty('--x');
      button.style.removeProperty('--y');
    });
  });
})();
