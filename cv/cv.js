/* Everything on /cv that does not need WebGL. */
(() => {
  const $ = (id) => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const APPS = window.LUNAVA_APPS || [];

  /* ---------- Dutch or English ---------- */
  // Dutch is written in the html; the English sits next to it in data-en attributes
  const spots = [];
  document.querySelectorAll('*').forEach((el) => {
    if (el.dataset.en !== undefined) spots.push({ el, nl: el.innerHTML, en: el.dataset.en });
    for (const attr of ['alt', 'placeholder', 'aria-label', 'content', 'href', 'download']) {
      const en = el.getAttribute(`data-en-${attr}`);
      if (en !== null) spots.push({ el, attr, nl: el.getAttribute(attr), en });
    }
  });
  const relang = []; // what this script draws itself, redrawn after a switch
  const asked = new URLSearchParams(location.search).get('lang');
  let stored = null;
  try { stored = localStorage.getItem('lunava-cv-lang'); } catch (e) { /* private mode */ }
  let lang = (asked || stored) === 'en' ? 'en' : 'nl';
  const tr = (nl, en) => (lang === 'en' ? en : nl);
  const switches = [...$('lang').children];
  function translate() {
    document.documentElement.lang = lang;
    for (const s of spots) {
      if (s.attr) s.el.setAttribute(s.attr, s[lang]);
      else s.el.innerHTML = s[lang];
    }
    switches.forEach((b) => b.setAttribute('aria-pressed', String(b.value === lang)));
  }
  switches.forEach((b) => {
    b.onclick = () => {
      if (b.value === lang) return;
      lang = b.value;
      try { localStorage.setItem('lunava-cv-lang', lang); } catch (e) { /* private mode */ }
      // keeps the address shareable in the chosen language
      const url = new URL(location.href);
      if (lang === 'en') url.searchParams.set('lang', 'en'); else url.searchParams.delete('lang');
      history.replaceState(null, '', url);
      translate();
      relang.forEach((redraw) => redraw());
    };
  });
  if (lang === 'en') translate();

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
  const CATS = {
    all: ['Alles', 'All'], health: ['Gezondheid & sport', 'Health & fitness'], tools: ['Handige tools', 'Handy tools'],
    learn: ['Schrijven & leren', 'Writing & learning'], games: ['Games', 'Games'],
  };
  const grid = $('apps-grid');
  if (!APPS.length) $('wall').hidden = true;
  const cells = APPS.map((app) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = app.noPage ? app.play : `../${app.slug}/`;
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
    const name = () => { b.textContent = tr(...label); };
    name();
    relang.push(name);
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
    { label: 'Retrieval', kind: 'ai', at: [168, 72], href: '#nu', title: 'Afstudeerproject · Baudex AI', text: 'Onderzoek naar retrieval en vectorstores bij Active Collective: een eigen retrievallaag als alternatief voor OpenAI Vector Stores.', extra: 'afstuderen afstudeerstage onderzoek zoeken ai openai europese hosting evaluatie zoekresultaten',
      en: { label: 'Retrieval', title: 'Graduation project · Baudex AI', text: 'Research into retrieval and vector stores at Active Collective: our own retrieval layer as an alternative to OpenAI Vector Stores.', extra: 'graduation graduating thesis internship research search ai openai european hosting evaluation results' } },
    { label: 'Bouwhulp AI', kind: 'web', at: [345, 62], href: '#ervaring', title: 'Backend developer · Active Collective', text: 'Werkt aan Bouwhulp AI met Laravel, Filament en Livewire: backend, AI-integraties en applicatietests.', extra: 'werk baan ervaring php laravel filament livewire ai integratie tests',
      en: { label: 'Bouwhulp AI', title: 'Backend developer · Active Collective', text: 'Works on Bouwhulp AI with Laravel, Filament and Livewire: backend, AI integrations and application tests.', extra: 'work job experience php laravel filament livewire ai integration test' } },
    { label: 'Web', kind: 'web', at: [498, 88], href: '#vaardigheden', title: 'Backend en web', text: 'PHP, Laravel, Filament, Livewire, MySQL, HTML en CSS.', extra: 'database frontend webontwikkeling vaardigheden',
      en: { label: 'Web', title: 'Backend and web', text: 'PHP, Laravel, Filament, Livewire, MySQL, HTML and CSS.', extra: 'database frontend web development skills' } },
    { label: 'Testen', kind: 'web', at: [522, 196], href: '#vaardigheden', title: 'Testen en tools', text: 'Pest, Playwright, Git en Vite.', extra: 'test testen tests kwaliteit versiebeheer tooling vaardigheden',
      en: { label: 'Testing', title: 'Testing and tools', text: 'Pest, Playwright, Git and Vite.', extra: 'test testing tests code quality version control tooling skills' } },
    { label: 'Impostrich', kind: 'apps', at: [70, 282], href: '#apps', title: 'Impostrich · party game', text: 'Een party game voor Android: iedereen krijgt het geheime woord, behalve één speler. Met één of meerdere telefoons.', extra: 'app apps game games spel android mobiel imposter bedrieger google play gepubliceerd',
      en: { label: 'Impostrich', title: 'Impostrich · party game', text: 'A party game for Android: everyone gets the secret word except one player. With one phone or several.', extra: 'app apps game games android mobile impostor google play published' } },
    { label: 'Apps & AI', kind: 'ai', at: [72, 160], href: '#vaardigheden', title: 'Apps en AI', text: 'React Native, Expo, Android, OpenAI API en retrieval.', extra: 'app apps mobiel vaardigheden',
      en: { label: 'Apps & AI', title: 'Apps and AI', text: 'React Native, Expo, Android, OpenAI API and retrieval.', extra: 'app apps mobile skills' } },
    { label: 'Sunrise Alarm', kind: 'apps', at: [88, 388], href: '#apps', title: 'Sunrise Alarm · Android-app', text: 'Wekker met gesimuleerde zonsopgang, natuurgeluiden en betaalde opties.', extra: 'app apps android mobiel slapen wakker google play gepubliceerd',
      en: { label: 'Sunrise Alarm', title: 'Sunrise Alarm · Android app', text: 'Alarm clock with a simulated sunrise, nature sounds and paid options.', extra: 'app apps android mobile sleep wake google play published' } },
    { label: '20+ apps', all: true, kind: 'apps', at: [212, 350], href: '#apps', title: 'Meer dan 20 Android-apps', text: 'Ontwikkeld en gepubliceerd in Google Play, van idee en ontwerp tot publicatie.', extra: 'app apps android mobiel projecten portfolio lunava gemaakt gebouwd publiceren',
      en: { label: '20+ apps', title: 'More than 20 Android apps', text: 'Developed and published on Google Play, from idea and design through to release.', extra: 'app apps android mobile projects portfolio lunava made built publish published' } },
    { label: 'Informatica', kind: 'study', at: [478, 298], href: '#opleiding', title: 'HBO Informatica · Inholland Haarlem', text: 'Sinds 2022, nu in de afstudeerfase. Minors Understanding AI en App Design & Development.', extra: 'studie studeren student opleiding school hbo minor hogeschool',
      en: { label: 'Comp. Science', title: 'Computer Science · Inholland Haarlem', text: 'Since 2022, now in the final phase. Minors Understanding AI and App Design & Development.', extra: 'study studying student education school bachelor minor university degree' } },
    { label: 'Nova College', kind: 'study', at: [496, 390], href: '#opleiding', title: 'Applicatie- en mediaontwikkeling · Nova College', text: '2019 – 2022, met een stage aan een applicatie voor het beheren en bestellen van servers.', extra: 'studie opleiding school mbo stage',
      en: { label: 'Nova College', title: 'Application and media development · Nova College', text: '2019 – 2022, with an internship on an application for managing and ordering servers.', extra: 'education school internship' } },
    { label: 'Zorg', kind: 'other', at: [340, 392], href: '#ervaring', title: 'Thuishulp · ViVa! Zorggroep', text: 'Huishoudelijke ondersteuning en persoonlijk contact met cliënten.', extra: 'werk bijbaan ervaring mensen klanten sociaal',
      en: { label: 'Care', title: 'Home care assistant · ViVa! Zorggroep', text: 'Household support and personal contact with clients.', extra: 'work job side experience people care clients social' } },
  ];
  const STOP_EN = new Set('the a an and or of i you he she they we it what who where how why which do does did have has had is are am was be can could with for from on in at to about your my me this that there any some ever also use used using work works'.split(' '));
  const SYN_EN = {
    studying: ['study', 'education'], study: ['education'], learned: ['study', 'education'], degree: ['education'], university: ['study'],
    job: ['work', 'developer'], experience: ['work', 'developer'], mobile: ['android', 'app'], phone: ['android', 'app'],
    graduating: ['graduation'], thesis: ['graduation', 'research'], search: ['retrieval'], artificial: ['ai'], intelligence: ['ai'],
  };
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
  const indexOf = (pick) => DOCS.map((d) => { const f = pick(d); return clean(`${f.title} ${f.text} ${f.extra}`).map(stem); });
  const INDEX = { nl: indexOf((d) => d), en: indexOf((d) => d.en) };
  const view = (d) => (lang === 'en' ? d.en : d);

  function search(question) {
    const index = INDEX[lang];
    const avg = index.reduce((n, t) => n + t.length, 0) / index.length;
    const stop = tr(STOP, STOP_EN);
    const synonyms = tr(SYN, { ...SYN, ...SYN_EN });
    let words = clean(question);
    const meaningful = words.filter((t) => !stop.has(t));
    words = meaningful.length ? meaningful : words.filter((t) => ['werk', 'werkt', 'work'].includes(t));
    const terms = new Map();
    for (const word of words) {
      terms.set(stem(word), 1);
      for (const syn of synonyms[word] || []) if (!terms.has(stem(syn))) terms.set(stem(syn), 0.6);
    }
    const ranked = index.map((tokens, i) => {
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
    }).filter((r) => r.score > 0.3).sort((a, b) => b.score - a.score);
    // a question about apps ends with the overview of all of them, after the single apps
    const top = ranked.slice(0, 3);
    const all = ranked.find((r) => DOCS[r.i].all);
    if (!all || !top.some((r) => DOCS[r.i].kind === 'apps')) return top;
    return [...ranked.filter((r) => r !== all).slice(0, 2), all];
  }

  /* ---------- the picture: a small "vector space" that lights up ---------- */
  const COLORS = { ai: '#8b4dff', web: '#1f7fe0', apps: '#ee6230', study: '#0b9c87', other: '#d93d90' };
  const HOME = [300, 222]; // where the question sits
  const map = $('map');
  const svg = (name, attrs, parent = map) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent.append(el);
    return el;
  };
  const defs = svg('defs', {});
  for (const [kind, color] of Object.entries({ ...COLORS, q: '#ff8a5c' })) {
    const glow = svg('radialGradient', { id: `glow-${kind}` }, defs);
    svg('stop', { offset: 0, 'stop-color': color, 'stop-opacity': 0.95 }, glow);
    svg('stop', { offset: 0.4, 'stop-color': color, 'stop-opacity': 0.35 }, glow);
    svg('stop', { offset: 1, 'stop-color': color, 'stop-opacity': 0 }, glow);
  }
  // stars, orbits and the faint threads between related fragments
  const sky = svg('g', { 'aria-hidden': 'true' });
  for (let i = 0; i < 70; i++) {
    const star = svg('circle', { class: 'star', cx: (i * 149.7) % 600, cy: (i * 91.3 + (i % 7) * 13) % 440, r: i % 11 ? 0.9 : 1.8 }, sky);
    star.style.animationDelay = `${(i % 9) * 0.4}s`;
  }
  for (const r of [88, 158, 232]) svg('ellipse', { class: 'orbit-ring', cx: HOME[0], cy: HOME[1], rx: r * 1.18, ry: r * 0.84 }, sky);
  const at = (label) => DOCS.find((d) => d.label === label).at;
  for (const [from, to] of [['Retrieval', 'Bouwhulp AI'], ['Bouwhulp AI', 'Web'], ['Web', 'Testen'], ['Informatica', 'Nova College'], ['Retrieval', 'Apps & AI'],
    ['Apps & AI', 'Impostrich'], ['Impostrich', 'Sunrise Alarm'], ['Sunrise Alarm', '20+ apps'], ['Impostrich', '20+ apps']]) {
    svg('line', { class: 'kin', x1: at(from)[0], y1: at(from)[1], x2: at(to)[0], y2: at(to)[1] }, sky);
  }
  const linkLayer = svg('g', {});
  const nodes = DOCS.map((d) => {
    const [x, y] = d.at;
    const g = svg('g', { class: 'node' });
    g.style.setProperty('--c', COLORS[d.kind]);
    svg('circle', { class: 'glow', cx: x, cy: y, r: 30, fill: `url(#glow-${d.kind})` }, g);
    svg('circle', { class: 'core', cx: x, cy: y, r: 7 }, g);
    const name = svg('text', { class: 'name', x, y: y + 32, 'text-anchor': 'middle' }, g);
    const write = () => { name.textContent = view(d).label; };
    write();
    relang.push(write);
    const badge = svg('g', { class: 'badge' }, g);
    svg('circle', { cx: x + 16, cy: y - 14, r: 11 }, badge);
    svg('text', { x: x + 16, y: y - 9.5, 'text-anchor': 'middle' }, badge);
    return g;
  });
  const query = svg('g', { class: 'query' });
  const pulse = svg('circle', { class: 'pulse', cx: HOME[0], cy: HOME[1], r: 200 }, query);
  svg('circle', { class: 'glow', cx: HOME[0], cy: HOME[1], r: 46, fill: 'url(#glow-q)' }, query);
  svg('circle', { class: 'spin', cx: HOME[0], cy: HOME[1], r: 19 }, query);
  svg('circle', { class: 'core', cx: HOME[0], cy: HOME[1], r: 10 }, query);
  const you = svg('text', { x: HOME[0], y: HOME[1] + 44, 'text-anchor': 'middle' }, query);
  const writeYou = () => { you.textContent = tr('jouw vraag', 'your question'); };
  writeYou();
  relang.push(writeYou);

  let lastQuestion = '';
  function show(question) {
    lastQuestion = question;
    const results = search(question);
    linkLayer.replaceChildren();
    nodes.forEach((n, i) => {
      const rank = results.findIndex((r) => r.i === i);
      n.classList.toggle('hit', rank >= 0);
      n.querySelector('.badge text').textContent = rank >= 0 ? rank + 1 : '';
      n.querySelector('.core').setAttribute('r', rank >= 0 ? 11 - rank : 7);
    });
    // restart the radar ping
    pulse.classList.remove('go');
    void map.getBoundingClientRect();
    pulse.classList.add('go');

    const list = $('hits');
    list.replaceChildren();
    $('count').textContent = tr(`${results.length} van ${DOCS.length} fragmenten opgehaald`, `${results.length} of ${DOCS.length} fragments retrieved`);
    if (!results.length) {
      const li = document.createElement('li');
      li.className = 'none';
      li.innerHTML = tr('<p>Daar vind ik niets over in dit cv. Probeer andere woorden, of <a href="mailto:lunavasoftware@gmail.com">mail mij</a> gewoon.</p>',
        '<p>I can’t find anything about that in this CV. Try other words, or just <a href="mailto:lunavasoftware@gmail.com">email me</a>.</p>');
      list.append(li);
      return;
    }
    results.forEach((r, rank) => {
      const d = DOCS[r.i], color = COLORS[d.kind];
      const [x, y] = d.at;
      // a beam from the fragment to the question, with light running home along it
      const path = `M${x} ${y} Q${(x + HOME[0]) / 2} ${(y + HOME[1]) / 2 - 36} ${HOME[0]} ${HOME[1]}`;
      const beam = svg('g', { class: 'beam' }, linkLayer);
      beam.style.setProperty('--c', color);
      beam.style.setProperty('--w', 3.6 - rank * 0.8);
      svg('path', { class: 'halo', d: path, pathLength: 1 }, beam);
      svg('path', { class: 'link', d: path, pathLength: 1 }, beam);
      if (!reduced) {
        for (let k = 0; k < 3; k++) {
          const spark = svg('circle', { class: 'spark', r: 3.4 - rank * 0.5 }, beam);
          svg('animateMotion', { dur: '1.5s', begin: `${-k * 0.5 - rank * 0.17}s`, repeatCount: 'indefinite', path }, spark);
        }
      }
      const li = document.createElement('li');
      li.style.setProperty('--c', color);
      const match = rank === 0 ? tr('Beste match', 'Best match') : d.all ? tr('Overzicht', 'Overview') : r.score / results[0].score >= 0.6 ? tr('Sterke match', 'Strong match') : tr('Ook relevant', 'Also relevant');
      const more = d.all ? `<a class="all" href="../apps/">${tr('Alle apps', 'All apps')} →</a>` : '';
      li.innerHTML = `<span class="rank">${rank + 1}</span><div><div class="hit-head"><a href="${d.href}">${view(d).title}</a><span class="match">${match}</span></div><p>${view(d).text}</p>${more}</div>`;
      list.append(li);
    });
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
  relang.push(() => {
    const chip = chips.find((c) => c.getAttribute('aria-pressed') === 'true');
    if (chip) $('q').value = $('q').value && chip.textContent;
    show(chip ? chip.textContent : lastQuestion);
  });

  /* ---------- copy + print (the designed pdf is built by tools/cv-pdf) ---------- */
  const copy = $('copy');
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText('lunavasoftware@gmail.com');
      copy.textContent = tr('Gekopieerd ✓', 'Copied ✓');
    } catch (e) {
      copy.textContent = tr('Selecteer het adres hieronder', 'Select the address below');
    }
    setTimeout(() => { copy.textContent = tr('Kopieer e-mailadres', 'Copy email address'); }, 2400);
  };
  // lazy images and reveals must be there before the printer takes its picture
  const beforePrint = () => {
    items.forEach((el) => el.classList.add('in'));
    document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
  };
  addEventListener('beforeprint', beforePrint);
})();
