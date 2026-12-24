// Phone menu, dark mode toggle, publication search, gallery viewer, featured news carousel, people section tags.
(function () {
    // step-1: phone menu
    document.addEventListener('click', e => {
        const m = e.target.closest('.menu-btn');
        if (m) { const h = m.closest('header.site'), open = !h.classList.contains('open'); h.classList.toggle('open', open); m.setAttribute('aria-expanded', open); }
    });

    // step-1b: links to other sites (DOI, PDF, Scholar, news sources, links inside posts) open in a new tab
    document.querySelectorAll('a[href^="http"]').forEach(a => { if (a.host !== location.host) { a.target = '_blank'; a.rel = 'noopener'; } });

    // step-2: dark mode toggle — an explicit choice is remembered; without one the page follows the system setting
    const tbs = [...document.querySelectorAll('.theme-btn')];
    const sync = () => tbs.forEach(b => b.setAttribute('aria-pressed', document.documentElement.dataset.theme === 'dark'));
    tbs.forEach(b => b.addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('theme', t); } catch (e) {} sync(); }));
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => { let saved = null; try { saved = localStorage.getItem('theme'); } catch (x) {} if (!saved) { document.documentElement.dataset.theme = e.matches ? 'dark' : 'light'; sync(); } });
    sync();

    // step-2b: scroll cue glides the welcome heading to 40px below the window top; wheel or touch hands control back
    const cue = document.querySelector('.scroll-cue'), wh = document.querySelector('.welcome h1');
    if (cue && wh) cue.addEventListener('click', e => {
        e.preventDefault();
        const y0 = scrollY, dy = wh.getBoundingClientRect().top - 40, T = 1200, t0 = performance.now();
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) { scrollTo(0, y0 + dy); return; }
        let stop = false; const quit = () => { stop = true; };
        addEventListener('wheel', quit, { once: true, passive: true }); addEventListener('touchstart', quit, { once: true, passive: true });
        const step = now => { const u = Math.min(1, (now - t0) / T), ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;  // cubic ease-in-out
            scrollTo(0, y0 + dy * ease); if (u < 1 && !stop) requestAnimationFrame(step); };
        requestAnimationFrame(step);
    });

    // step-3: publications text search; sections (Preprints, years) with nothing left are hidden
    const pq = document.getElementById('q');
    if (pq && document.querySelector('.pubs')) {
        const pubs = [...document.querySelectorAll('.pub')];
        const run = () => {
            const q = pq.value.trim().toLowerCase();
            pubs.forEach(p => { p.hidden = !!q && !p.dataset.text.toLowerCase().includes(q); });
            document.querySelectorAll('.year').forEach(y => { y.hidden = !y.querySelector('.pub:not([hidden])'); });
            const n = pubs.filter(p => !p.hidden).length;
            document.querySelector('.count').textContent = `${n} of ${pubs.length} publications`;
            document.querySelector('.clear-q').hidden = !q;
            document.querySelector('.none').hidden = n > 0;
        };
        pq.addEventListener('input', run);
        document.querySelector('.pubs').addEventListener('click', e => {
            if (e.target.closest('.clear-q, .reset-all')) { pq.value = ''; run(); pq.focus(); }
        });
        run();
    }

    // step-4: gallery — photo viewer (prev/next through all photos, Esc closes, focus returns)
    const lb = document.querySelector('.lb');
    if (lb) {
        const shots = [...document.querySelectorAll('.shot')];
        const list = shots; let at = 0, opener = null;
        const show = () => {
            const s = list[at];
            lb.querySelector('.lb-img').innerHTML = s.dataset.src ? '<img alt="">' : '<span class="ph-box">photo</span>';
            if (s.dataset.src) { const im = lb.querySelector('.lb-img img'); im.src = s.dataset.src; im.alt = s.dataset.cap; }
            lb.querySelector('.lb-cap').textContent = s.dataset.cap;
            lb.querySelector('.lb-pos').textContent = `${s.dataset.meta ? s.dataset.meta + ' · ' : ''}${at + 1} / ${list.length}`;
        };
        const close = () => { lb.hidden = true; if (opener) opener.focus(); };
        shots.forEach(s => s.addEventListener('click', () => { at = list.indexOf(s); opener = s; show(); lb.hidden = false; lb.querySelector('.lb-close').focus(); }));
        const step = d => { at = (at + d + list.length) % list.length; show(); };
        lb.addEventListener('click', e => {
            if (e.target === lb || e.target.closest('.lb-close')) close();
            else if (e.target.closest('.lb-prev')) step(-1);
            else if (e.target.closest('.lb-next')) step(1);
        });
        addEventListener('keydown', e => {
            if (lb.hidden) return;
            if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
        });
    }

    // step-5: news — featured carousel, 20 s per story; no autoplay for readers who ask for reduced motion
    const slides = [...document.querySelectorAll('.feat-slides .feat')];
    if (slides.length > 1) {
        const nav = document.querySelector('.feat-nav'), bar = nav.querySelector('.feat-bar i'), auto = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        let at = 0, timer = null;
        const go = d => {
            at = (at + d + slides.length) % slides.length;
            slides.forEach((s, i) => s.classList.toggle('on', i === at));
            nav.querySelector('.feat-pos').textContent = `${at + 1} / ${slides.length}`;
            if (!auto) return;
            timer?.cancel();  // a click restarts the 20 s
            timer = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 20000);
            timer.onfinish = () => go(1);  // the bar is the clock, so it can't disagree with the slide change
        };
        nav.querySelector('.feat-prev').addEventListener('click', () => go(-1));
        nav.querySelector('.feat-next').addEventListener('click', () => go(1));
        nav.hidden = false; go(0);
    }

    // step-6: people — the pinned tag for the section being read is highlighted
    const alumni = document.getElementById('alumni'), tags = [...document.querySelectorAll('.p-jump a')];
    if (alumni && tags.length) {
        const mark = () => {
            const atEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;  // a short alumni list can't scroll up to the top
            const inAlumni = atEnd || alumni.getBoundingClientRect().top < innerHeight / 2;
            tags.forEach(a => { const on = (a.hash === '#alumni') === inAlumni; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
        };
        addEventListener('scroll', mark, { passive: true }); addEventListener('resize', mark); mark();
    }
})();
