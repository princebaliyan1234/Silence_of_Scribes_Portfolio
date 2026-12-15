// Pricing page: "Illustrated / Photoshopped" switch and the package builder.
// Builder prices live in DATA below. Keep them in step with the cards in pricing.html.
(() => {
    /* ---------- 1. cover-type switch ---------- */
    const toggle = document.getElementById('kindToggle');
    const tabs = [...toggle.querySelectorAll('[role="tab"]')];

    const pill = toggle.querySelector('.kind-pill');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    /* jelly slide: stretch while travelling, squash against the wall, settle.
       The translate offsets cancel the scaling, so the pill never leaves the track. */
    function squish(to) {
        if (calm.matches || !pill.animate) return;
        const end = to * 100;
        const wall = to ? 1 : -1;
        pill.animate([
            { transform: `translateX(${100 - end}%) scale(1, 1)` },
            { transform: 'translateX(50%) scale(1.3, .82)', offset: .3 },
            { transform: `translateX(${end + wall * 9}%) scale(.82, 1.08)`, offset: .55 },
            { transform: `translateX(${end - wall * 4}%) scale(1.08, .95)`, offset: .74 },
            { transform: `translateX(${end + wall * 1.5}%) scale(.97, 1.02)`, offset: .88 },
            { transform: `translateX(${end}%) scale(1, 1)` }
        ], { duration: 620, easing: 'ease-in-out' });
    }

    function showKind(index, focus) {
        if (Number(toggle.dataset.active) !== index) squish(index);
        toggle.dataset.active = index;
        tabs.forEach((tab, i) => {
            const on = i === index;
            tab.setAttribute('aria-selected', String(on));
            tab.tabIndex = on ? 0 : -1;
            document.getElementById(tab.getAttribute('aria-controls')).hidden = !on;
        });
        if (focus) tabs[index].focus();
    }
    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => showKind(i));
        tab.addEventListener('keydown', e => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); showKind(1 - i, true); }
        });
    });
    const fromHash = () => {
        const i = tabs.findIndex(t => `#${t.getAttribute('aria-controls')}` === location.hash);
        if (i >= 0) { showKind(i); document.querySelector(location.hash).scrollIntoView(); }
    };
    showKind(0);
    fromHash();
    window.addEventListener('hashchange', fromHash);

    /* ---------- 2. package builder ---------- */
    const DATA = {
        types: {
            illustrated: { label: 'Illustrated cover', short: 'Illustrated', service: 'Illustrated cover' },
            photo: { label: 'Photo-composition cover', short: 'Photo-composition', service: 'Photo-composition cover' },
            typo: { label: 'Typographic cover', short: 'Typographic', service: 'Typographic cover' }
        },
        packages: {
            illustrated: [
                { id: 'starter', name: 'Starter', price: 50, days: 10, info: '1 character, 3 revisions' },
                { id: 'standard', name: 'Standard', price: 65, days: 14, info: '2 characters, 5 revisions' },
                { id: 'advanced', name: 'Advanced', price: 110, days: 21, info: '4 characters, 6 revisions' }
            ],
            photo: [
                { id: 'single', name: 'Single Character', price: 25, days: 7, info: '1 character, 4 revisions' },
                { id: 'duo', name: 'Character Duo', price: 45, days: 10, info: '2 characters, 5 revisions' },
                { id: 'ensemble', name: 'Ensemble', price: 65, days: 14, info: 'Up to 4 characters, 6 revisions' }
            ],
            typo: [{ id: 'typo', name: 'Typographic Cover', price: 20, info: 'Title-led front cover' }]
        },
        sources: { free: 'Free-use images', licensed: 'Licensed stock images', client: 'My own images' },
        extras: [
            { id: 'figure', name: 'Additional figure', price: 15, days: 4, many: true, not: ['typo'] },
            { id: 'revision', name: 'Additional revision', price: 5, days: 1, many: true },
            { id: 'enhanced', name: 'Enhanced detailing', price: 15, days: 3, swaps: 'premium' },
            { id: 'premium', name: 'Premium detailing', price: 30, days: 6, swaps: 'enhanced' },
            { id: 'spine', name: 'Back & spine design', price: 25, from: true },
            { id: 'social', name: 'Social-media kit', price: 25, days: 7 },
            { id: 'video', name: '1-minute promo video', price: 30 },
            { id: 'fast', name: 'Fast delivery', price: 10, max: 30 }
        ]
    };

    const builder = document.getElementById('builder');
    const summary = document.getElementById('builderSummary');
    const list = document.getElementById('summaryList');
    const totalEl = document.getElementById('summaryTotal');
    const daysEl = document.getElementById('summaryDays');
    const noteEl = document.getElementById('summaryNote');
    const send = document.getElementById('summarySend');
    const peek = document.getElementById('summaryToggle');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const state = { type: null, pack: null, source: null, extras: {} };

    const make = (tag, cls, text) => {
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        if (text !== undefined) el.textContent = text;
        return el;
    };

    function option(group, id, title, meta) {
        const b = make('button', 'choice-button' + (meta ? ' builder-tile' : ''));
        b.type = 'button';
        b.dataset.group = group;
        b.dataset.id = id;
        b.setAttribute('aria-pressed', 'false');
        b.append(make('span', 'tile-title', title));
        if (meta) b.append(make('span', 'tile-meta', meta));
        window.sosAddFx?.(b);
        return b;
    }

    const groups = {
        type: builder.querySelector('[data-slot="type"]'),
        pack: builder.querySelector('[data-slot="pack"]'),
        source: builder.querySelector('[data-slot="source"]'),
        extra: builder.querySelector('[data-slot="extra"]')
    };

    Object.entries(DATA.types).forEach(([id, t]) => groups.type.append(option('type', id, t.short)));
    Object.entries(DATA.sources).forEach(([id, label]) => groups.source.append(option('source', id, label)));
    DATA.extras.forEach(x => {
        const price = x.max ? `+$${x.price} to $${x.max}` : `+$${x.price}${x.from ? ' and up' : ''}`;
        groups.extra.append(option('extra', x.id, x.name, x.days ? `${price}, +${x.days} day${x.days > 1 ? 's' : ''}` : price));
    });

    function fillPackages() {
        groups.pack.replaceChildren(...DATA.packages[state.type].map(p =>
            option('pack', p.id, p.name, `${state.type === 'typo' ? '$20, or $35 with stock' : '$' + p.price}. ${p.info}`)));
    }

    const currentPack = () => state.type && DATA.packages[state.type].find(p => p.id === state.pack);

    function calculate() {
        const lines = [];
        let low = 0, high = 0, days = 0;
        const pack = currentPack();
        const add = (key, label, value, min, max = min) => { lines.push({ key, label, value }); low += min; high += max; };

        if (state.type) lines.push({ key: 'type', label: DATA.types[state.type].label, value: '' });
        if (pack) {
            const price = state.type === 'typo' && state.source === 'licensed' ? 35 : pack.price;
            add('pack', pack.name, `$${price}`, price);
            days = pack.days || 0;
        }
        if (state.source && state.type !== 'illustrated') {
            lines.push({ key: 'source', label: DATA.sources[state.source], value: state.source === 'licensed' ? '+ licence' : '' });
        }
        DATA.extras.forEach(x => {
            const n = state.extras[x.id];
            if (!n) return;
            const value = x.max ? `$${x.price} to $${x.max}` : `$${x.price * n}`;
            add(x.id, n > 1 ? `${x.name} × ${n}` : x.name, value, x.price * n, (x.max || x.price) * n);
            if (days) days += (x.days || 0) * n;
        });
        return { lines, low, high, days, pack };
    }

    function render() {
        const { lines, low, high, days, pack } = calculate();

        list.replaceChildren(...(lines.length ? lines.map(line => {
            const li = make('li');
            li.append(make('span', 'line-label', line.label), make('span', 'line-value', line.value));
            const remove = make('button', 'line-remove', state.extras[line.key] > 1 ? '−' : '×');
            remove.type = 'button';
            remove.dataset.remove = line.key;
            remove.setAttribute('aria-label', `Remove ${line.label}`);
            li.append(remove);
            return li;
        }) : [make('li', 'summary-empty', 'Pick a cover type to start.')]));

        totalEl.textContent = high > low ? `$${low} to $${high}` : `$${low}`;
        daysEl.textContent = !pack ? '' : days
            ? `About ${days} days${state.extras.fast ? ', before fast delivery' : ''}`
            : 'Delivery date confirmed with you';

        const needsSource = state.type && state.type !== 'illustrated' && !state.source;
        noteEl.textContent = state.type && !pack ? 'Now choose a package.'
            : needsSource ? 'Choose where the images come from.'
            : 'An estimate. We confirm the final price with you.';

        const ready = Boolean(pack) && !needsSource;
        send.classList.toggle('is-disabled', !ready);
        send.setAttribute('aria-disabled', String(!ready));
        if (ready) {
            const details = ['My package:',
                ...lines.map(l => `- ${l.label}${l.value ? ': ' + l.value : ''}`),
                `Estimated total: ${totalEl.textContent} USD`,
                daysEl.textContent].join('\n');
            send.href = 'contact.html?' + new URLSearchParams({ service: DATA.types[state.type].service, details });
        } else {
            send.removeAttribute('href');
        }
    }

    function syncButtons() {
        builder.querySelectorAll('[data-group]').forEach(b => {
            const { group, id } = b.dataset;
            const on = group === 'extra' ? Boolean(state.extras[id]) : state[group] === id;
            b.classList.toggle('is-selected', on);
            b.setAttribute('aria-pressed', String(on));
            if (group === 'extra') {
                const x = DATA.extras.find(e => e.id === id);
                b.hidden = Boolean(x.not?.includes(state.type));
                b.dataset.count = state.extras[id] > 1 ? `×${state.extras[id]}` : '';
            }
        });
        builder.querySelector('[data-step="pack"]').hidden = !state.type;
        builder.querySelector('[data-step="source"]').hidden = !state.type || state.type === 'illustrated';
    }

    /* Click animation: the button squeezes, sparks turn into stars and fly to the
       summary, which flashes and pops. Only transform and opacity are animated. */
    function squeeze(button) {
        if (reduced.matches || !button.animate) return;
        button.animate([
            { transform: 'scale(1, 1)' },
            { transform: 'scale(.82, 1.02)', offset: .32 },
            { transform: 'scale(1.045, .99)', offset: .66 },
            { transform: 'scale(.99, 1)', offset: .84 },
            { transform: 'scale(1, 1)' }
        ], { duration: 460, easing: 'ease-out' });
    }

    function sendStars(from, done) {
        if (reduced.matches || !from.animate) { done(); return; }
        const a = from.getBoundingClientRect();
        const b = totalEl.getBoundingClientRect();
        const start = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
        const end = { x: b.left + b.width / 2, y: Math.min(Math.max(b.top + b.height / 2, 20), innerHeight - 20) };
        const COUNT = 9, FLIGHT = 850, DELAY = 110, STAGGER = 16;
        const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        for (let i = 0; i < COUNT; i++) {
            const size = 11 + (i % 3) * 4;
            const star = make('span', 'fly-star');
            const spark = make('i', 'spark');
            const shape = make('i', 'shape');
            star.append(spark, shape);
            star.style.width = star.style.height = `${size}px`;
            document.body.append(star);

            const angle = (Math.PI * 2 * i) / COUNT - Math.PI / 2;
            const pop = { x: start.x + Math.cos(angle) * (a.width * .38 + 12), y: start.y + Math.sin(angle) * (a.height * .5 + 22) };
            const bend = { x: (pop.x + end.x) / 2 + (i - COUNT / 2) * 9, y: Math.min(pop.y, end.y) - 60 - (i % 3) * 22 };
            const frame = (p, scale, spin, opacity, offset) => ({
                transform: `translate3d(${p.x - size / 2}px, ${p.y - size / 2}px, 0) rotate(${spin}deg) scale(${scale})`,
                opacity, offset
            });

            const frames = [frame(start, .2, 0, 0, 0), frame(pop, 1.25, 90, 1, .24), frame(pop, 1, 135, 1, .34)];
            for (let step = 1; step <= 16; step++) {          // smooth curved path
                const t = ease(step / 16), u = 1 - t;
                const point = {
                    x: u * u * pop.x + 2 * u * t * bend.x + t * t * end.x,
                    y: u * u * pop.y + 2 * u * t * bend.y + t * t * end.y
                };
                frames.push(frame(point, 1 - .5 * t, 135 + 260 * t, step === 16 ? 0 : 1, .34 + .66 * step / 16));
            }

            const timing = { duration: FLIGHT, delay: DELAY + i * STAGGER, fill: 'both' };
            star.animate(frames, timing).onfinish = () => star.remove();
            spark.animate([{ opacity: 1 }, { opacity: 1, offset: .14 }, { opacity: 0, offset: .3 }, { opacity: 0 }], timing);
            shape.animate([{ opacity: 0 }, { opacity: 0, offset: .14 }, { opacity: 1, offset: .3 }, { opacity: 1 }], timing);
        }
        setTimeout(done, DELAY + FLIGHT + STAGGER * 2);
    }

    let glowTimer;
    function feed(key) {
        render();
        summary.classList.add('is-fed');
        clearTimeout(glowTimer);
        glowTimer = setTimeout(() => summary.classList.remove('is-fed'), 1700);
        if (reduced.matches || !summary.animate) return;

        summary.animate([
            { transform: 'scale(1)' },
            { transform: 'scale(1.04)', offset: .35 },
            { transform: 'scale(.992)', offset: .7 },
            { transform: 'scale(1)' }
        ], { duration: 480, easing: 'ease-out' });
        summary.animate([{ opacity: 0 }, { opacity: 1, offset: .18 }, { opacity: 0 }],
            { duration: 650, easing: 'ease-out', pseudoElement: '::after' });
        totalEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: .4 }, { transform: 'scale(1)' }],
            { duration: 420, easing: 'ease-out' });
        list.querySelector(`[data-remove="${key}"]`)?.parentElement.animate(
            [{ opacity: 0, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }],
            { duration: 360, easing: 'ease-out' });
    }

    builder.addEventListener('click', event => {
        const b = event.target.closest('[data-group]');
        if (!b) return;
        const { group, id } = b.dataset;
        let added = true;

        if (group === 'type') {
            if (state.type === id) return;
            Object.assign(state, { type: id, pack: id === 'typo' ? 'typo' : null, source: null });
            if (id === 'typo') delete state.extras.figure;
            fillPackages();
        } else if (group === 'pack' || group === 'source') {
            if (state[group] === id) return;
            state[group] = id;
        } else {
            const x = DATA.extras.find(e => e.id === id);
            if (x.many) state.extras[id] = Math.min((state.extras[id] || 0) + 1, 6);
            else if (state.extras[id]) { delete state.extras[id]; added = false; }
            else { state.extras[id] = 1; if (x.swaps) delete state.extras[x.swaps]; }
        }
        syncButtons();
        squeeze(b);
        if (added) sendStars(b, () => feed(id === 'typo' && group === 'type' ? 'pack' : id === state.type ? 'type' : group === 'extra' ? id : group));
        else render();
    });

    list.addEventListener('click', event => {
        const key = event.target.closest('[data-remove]')?.dataset.remove;
        if (!key) return;
        if (key === 'type') Object.assign(state, { type: null, pack: null, source: null });
        else if (key === 'pack') state.pack = null;
        else if (key === 'source') state.source = null;
        else if (state.extras[key] > 1) state.extras[key]--;
        else delete state.extras[key];
        syncButtons();
        render();
    });

    document.getElementById('summaryClear').addEventListener('click', () => {
        Object.assign(state, { type: null, pack: null, source: null, extras: {} });
        syncButtons();
        render();
    });

    peek.addEventListener('click', () => {
        const open = summary.classList.toggle('is-open');
        peek.setAttribute('aria-expanded', String(open));
        peek.textContent = open ? 'Hide' : 'Details';
    });

    function placeSummary() {
        summary.style.top = window.innerWidth > 900
            ? `${Math.min(100, window.innerHeight - summary.offsetHeight - 12)}px`
            : '';
    }
    if (window.ResizeObserver) new ResizeObserver(placeSummary).observe(summary);
    window.addEventListener('resize', placeSummary);

    window.sosAddFx?.(summary);
    syncButtons();
    render();
})();