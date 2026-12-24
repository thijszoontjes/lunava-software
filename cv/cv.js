/* Everything on /cv that does not need WebGL. */
(() => {
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const APPS = window.LUNAVA_APPS || [];

  /* ---------- reveal on scroll ---------- */
  const items = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        seen.unobserve(e.target);
      }
    }, { rootMargin: '0px 0px -6% 0px' });
    items.forEach((el) => seen.observe(el));
  } else items.forEach((el) => el.classList.add('in'));

  /* ---------- rail ---------- */
  const links = [...document.querySelectorAll('#rail a')];
  const sections = links.map((a) => document.querySelector(a.hash));
  let ticking = false;
  function mark() {
    ticking = false;
    const mid = scrollY + innerHeight * 0.45;
    let on = 0;
    sections.forEach((s, i) => { if (s.offsetTop <= mid) on = i; });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) on = sections.length - 1;
    links.forEach((a, i) => {
      a.classList.toggle('on', i === on);
      if (i === on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
    document.documentElement.style.setProperty('--ac', sections[on].dataset.theme.split(',')[0]);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();

  /* ---------- portrait: app icons orbiting on the thread ---------- */
  const portrait = $('portrait');
  const sats = ['towerlit', 'impostrich', 'sunrise-alarm', 'geowimble', 'tunebeat', 'visdag']
    .map((slug, i, all) => {
      const img = new Image();
      img.src = `../journey/img/${slug}/icon.webp`;
      img.alt = '';
      $('satellites').append(img);
      return { img, a: (i / all.length) * Math.PI * 2 };
    });
  const TILT = -9 * Math.PI / 180;
  let w = 0, h = 0, shown = true;
  const measure = () => { w = portrait.clientWidth; h = portrait.clientHeight; place(0); };
  function place(t) {
    // the same ellipse as the two SVG halves: 62% down, a little tilted
    const rx = w * 0.524, ry = rx * (72 / 230);
    const cx = w / 2, cy = h * 0.62 + (w * 1.14 * 0.4) / 2;
    for (const s of sats) {
      const a = s.a + t * 0.00022;
      const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      const px = cx + x * Math.cos(TILT) - y * Math.sin(TILT);
      const py = cy + x * Math.sin(TILT) + y * Math.cos(TILT);
      const depth = Math.sin(a); // > 0 is in front of Thijs
      const size = s.img.offsetWidth || w * 0.13;
      s.img.style.transform = `translate3d(${px - size / 2}px, ${py - size / 2}px, 0) scale(${0.82 + depth * 0.22})`;
      s.img.style.zIndex = depth > 0 ? 4 : 1;
      s.img.style.filter = depth > 0 ? 'none' : `saturate(${1 + depth * 0.3}) brightness(${1 + depth * 0.06})`;
    }
  }
  const spin = (t) => { if (shown) place(t); requestAnimationFrame(spin); };
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(portrait);
  measure();
  if (!reduced) {
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { shown = e.isIntersecting; }).observe(portrait);
    requestAnimationFrame(spin);
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !shown) return;
      portrait.style.setProperty('--tx', (e.clientX / innerWidth - 0.5).toFixed(3));
    }, { passive: true });
  }

  /* ---------- app wall ---------- */
  const CATS = { all: 'Alles', health: 'Gezondheid & sport', tools: 'Handige tools', learn: 'Schrijven & leren', games: 'Games' };
  const grid = $('apps-grid');
  if (!APPS.length) $('wall').hidden = true;
  const cells = APPS.map((app) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `../${app.slug}/`;
    const img = new Image(68, 68);
    img.loading = 'lazy';
    img.alt = '';
    img.src = `../journey/img/${app.slug}/icon.webp`;
    const name = document.createElement('span');
    name.textContent = app.name;
    a.append(img, name);
    li.append(a);
    grid.append(li);
    return { li, cat: app.cat };
  });
  for (const [key, label] of Object.entries(CATS)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(key === 'all'));
    b.onclick = () => {
      [...$('filters').children].forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      for (const c of cells) {
        c.li.hidden = key !== 'all' && c.cat !== key;
        c.li.classList.remove('in-filter');
        void c.li.offsetWidth;
        c.li.classList.add('in-filter');
      }
    };
    $('filters').append(b);
  }

  /* ---------- "Vraag het mijn cv": a tiny word-based retriever (BM25) ---------- */
  const DOCS = [
    { label: 'Retrieval', at: [165, 70], href: '#nu', title: 'Afstudeerproject · Baudex AI', text: 'Onderzoek naar retrieval en vectorstores bij Active Collective: een eigen retrievallaag als alternatief voor OpenAI Vector Stores.', extra: 'afstuderen afstudeerstage onderzoek zoeken ai openai europese hosting evaluatie zoekresultaten' },
    { label: 'Bouwhulp AI', at: [330, 105], href: '#ervaring', title: 'Backend developer · Active Collective', text: 'Werkt aan Bouwhulp AI met Laravel, Filament en Livewire: backend, AI-integraties en applicatietests.', extra: 'werk baan ervaring php laravel filament livewire ai integratie tests' },
    { label: 'Web', at: [488, 62], href: '#vaardigheden', title: 'Backend en web', text: 'PHP, Laravel, Filament, Livewire, MySQL, HTML en CSS.', extra: 'database frontend webontwikkeling vaardigheden' },
    { label: 'Testen', at: [492, 165], href: '#vaardigheden', title: 'Testen en tools', text: 'Pest, Playwright, Git en Vite.', extra: 'test testen tests kwaliteit versiebeheer tooling vaardigheden' },
    { label: 'Impostrich', at: [118, 222], href: '#apps', title: 'Impostrich · party game', text: 'Een party game voor Android: iedereen krijgt het geheime woord, behalve één speler. Met één of meerdere telefoons.', extra: 'app apps game games spel android mobiel imposter bedrieger google play gepubliceerd' },
    { label: 'React Native', at: [80, 140], href: '#vaardigheden', title: 'Apps en AI', text: 'React Native, Expo, Android, OpenAI API en retrieval.', extra: 'app apps mobiel vaardigheden' },
    { label: 'Sunrise Alarm', at: [130, 315], href: '#apps', title: 'Sunrise Alarm · Android-app', text: 'Wekker met gesimuleerde zonsopgang, natuurgeluiden en betaalde opties.', extra: 'app apps android mobiel slapen wakker google play gepubliceerd' },
    { label: '20+ apps', at: [292, 250], href: '#apps', title: 'Meer dan 20 Android-apps', text: 'Ontwikkeld en gepubliceerd in Google Play, van idee en ontwerp tot publicatie.', extra: 'app apps android mobiel projecten portfolio lunava gemaakt gebouwd publiceren' },
    { label: 'Informatica', at: [430, 268], href: '#opleiding', title: 'HBO Informatica · Inholland Haarlem', text: 'Sinds 2022, nu in de afstudeerfase. Minors Understanding AI en App Design & Development.', extra: 'studie studeren student opleiding school hbo minor hogeschool' },
    { label: 'Nova College', at: [490, 355], href: '#opleiding', title: 'Applicatie- en mediaontwikkeling · Nova College', text: '2019 – 2022, met een stage aan een applicatie voor het beheren en bestellen van servers.', extra: 'studie opleiding school mbo stage' },
    { label: 'Zorg', at: [315, 365], href: '#ervaring', title: 'Thuishulp · ViVa! Zorggroep', text: 'Huishoudelijke ondersteuning en persoonlijk contact met cliënten.', extra: 'werk bijbaan ervaring mensen klanten sociaal' },
  ];
  const STOP = new Set('de het een en of ik je jij hij zij we wat wie waar hoe waarom welke heb hebt heeft doe doet doen kan kun kunt ken met van voor bij in op aan te is ben bent zijn er ook al dat dit die deze mij mijn jouw uw u over naar om dan als niet wel nog veel iets ooit zoal gebruik gebruikt werk werkt'.split(' '));
  const SYN = {
    ai: ['ai', 'openai', 'retrieval', 'vectorstores'], kunstmatige: ['ai'], intelligentie: ['ai'], llm: ['ai', 'openai'], rag: ['retrieval', 'vectorstores'],
    zoek: ['retrieval', 'zoeken'], zoeken: ['retrieval'], afstuderen: ['afstudeerproject', 'afstudeerstage'], scriptie: ['afstudeerproject', 'onderzoek'],
    studeer: ['studie', 'opleiding'], studeert: ['studie', 'opleiding'], studeren: ['studie', 'opleiding'], geleerd: ['studie', 'opleiding'], diploma: ['opleiding'],
    baan: ['werk', 'developer'], werkervaring: ['werk', 'ervaring', 'developer'], job: ['werk'],
    mobiel: ['android', 'app'], mobiele: ['android', 'app'], telefoon: ['android', 'app'],
    database: ['mysql'], sql: ['mysql'], frontend: ['html', 'css'], backend: ['backend', 'php', 'laravel'],
    javascript: ['react', 'vite'], sportschool: ['sport', 'gym'], fitness: ['sport', 'training'],
  };
  // "werk" alone is a real question, so it only counts as filler next to other words
  const clean = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9+]+/).filter(Boolean);
  const stem = (t) => {
    const s = t.length > 4 ? t.replace(/(en|s)$/, '') : t.replace(/s$/, '');
    return s.length > 5 ? s.replace(/[et]$/, '') : s;
  };
  const index = DOCS.map((d) => clean(`${d.title} ${d.text} ${d.extra}`).map(stem));
  const avg = index.reduce((n, t) => n + t.length, 0) / index.length;

  function search(question) {
    let words = clean(question);
    const meaningful = words.filter((t) => !STOP.has(t));
    words = meaningful.length ? meaningful : words.filter((t) => t === 'werk' || t === 'werkt');
    const terms = new Map();
    for (const word of words) {
      terms.set(stem(word), 1);
      for (const syn of SYN[word] || []) if (!terms.has(stem(syn))) terms.set(stem(syn), 0.6);
    }
    return index.map((tokens, i) => {
      let score = 0;
      for (const [term, weight] of terms) {
        const match = (tokens_) => tokens_.filter((t) => t === term || (term.length >= 4 && t.startsWith(term))).length;
        const tf = match(tokens);
        if (!tf) continue;
        const df = index.filter((o) => match(o)).length;
        const idf = Math.log(1 + (DOCS.length - df + 0.5) / (df + 0.5));
        score += weight * idf * (tf * 2.2) / (tf + 1.2 * (0.25 + 0.75 * tokens.length / avg));
      }
      return { i, score };
    }).filter((r) => r.score > 0.3).sort((a, b) => b.score - a.score).slice(0, 3);
  }

  const map = $('map');
  const svg = (name, attrs, parent = map) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent.append(el);
    return el;
  };
  const linkLayer = svg('g', {});
  const nodes = DOCS.map((d) => {
    const g = svg('g', { class: 'node' });
    svg('circle', { cx: d.at[0], cy: d.at[1], r: 8 }, g);
    svg('text', { x: d.at[0], y: d.at[1] + 30, 'text-anchor': 'middle' }, g).textContent = d.label;
    return g;
  });
  const query = svg('g', { class: 'query', visibility: 'hidden' });
  const halo = svg('circle', { class: 'halo', r: 22 }, query);
  const core = svg('circle', { r: 10 }, query);
  const qLabel = svg('text', { 'text-anchor': 'middle' }, query);
  qLabel.textContent = 'jouw vraag';

  function show(question) {
    const results = search(question);
    linkLayer.replaceChildren();
    nodes.forEach((n, i) => {
      const hit = results.some((r) => r.i === i);
      n.classList.toggle('hit', hit);
      n.firstChild.setAttribute('r', hit ? 12 : 8);
    });
    const list = $('hits');
    list.replaceChildren();
    if (!results.length) {
      query.setAttribute('visibility', 'hidden');
      const li = document.createElement('li');
      li.innerHTML = '<p>Daar vind ik niets over in dit cv. Probeer andere woorden, of <a href="mailto:lunavasoftware@gmail.com">mail mij</a> gewoon.</p>';
      list.append(li);
      return;
    }
    // the question sits in the middle and reaches out to what it retrieved
    const x = 292, y = 180;
    for (const el of [halo, core]) { el.setAttribute('cx', x); el.setAttribute('cy', y); }
    qLabel.setAttribute('x', x); qLabel.setAttribute('y', y + 40);
    query.setAttribute('visibility', 'visible');
    for (const r of results) {
      const [tx, ty] = DOCS[r.i].at;
      svg('path', { class: 'link', pathLength: 1, d: `M${x} ${y} Q${(x + tx) / 2} ${(y + ty) / 2 - 24} ${tx} ${ty}` }, linkLayer);
      const d = DOCS[r.i];
      const li = document.createElement('li');
      li.innerHTML = `<div class="hit-head"><a href="${d.href}">${d.title}</a><span class="score">score ${r.score.toFixed(1)}</span></div><p>${d.text}</p><div class="bar"><i style="width:${Math.round(r.score / results[0].score * 100)}%"></i></div>`;
      list.append(li);
    }
  }
  const chips = [...$('suggest').children];
  const press = (chip) => chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
  chips.forEach((chip) => { chip.onclick = () => { $('q').value = chip.textContent; press(chip); show(chip.textContent); }; });
  $('ask').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('q').value.trim();
    if (!q) return $('q').focus();
    press(null);
    show(q);
  });
  press(chips[0]);
  show(chips[0].textContent);

  /* ---------- copy + print ---------- */
  const copy = $('copy');
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText('lunavasoftware@gmail.com');
      copy.textContent = 'Gekopieerd ✓';
    } catch (e) {
      copy.textContent = 'Selecteer het adres hieronder';
    }
    setTimeout(() => { copy.textContent = 'Kopieer e-mailadres'; }, 2400);
  };
  // lazy images and reveals must be there before the printer takes its picture
  const beforePrint = () => {
    items.forEach((el) => el.classList.add('in'));
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
  };
  addEventListener('beforeprint', beforePrint);
  $('print').onclick = () => { beforePrint(); print(); };
})();
