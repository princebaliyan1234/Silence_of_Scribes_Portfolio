// ============================================================
//  SILENCE OF SCRIBES — nav.js
//  The navigation for every page. Edit it here only.
//  Each page loads it with <script src="./nav.js"></script>
//  at the spot where the bar should appear.
//
//  Wide screens : logo far left · Home icon centred · pages far right
//  Phones/tablets (900px and below): slim top bar (logo + Order button)
//                 and an Instagram-style icon bar at the bottom.
// ============================================================

(function () {
    const HOME = 'index.html';

    const LINKS = [
        { href: 'books.html',   label: 'Books',     icon: 'book' },
        { href: 'covers.html',  label: 'Portfolio', icon: 'grid' },
        { href: 'pricing.html', label: 'Pricing',   icon: 'tag'  },
        { href: 'contact.html', label: 'Contact',   icon: 'mail' },
    ];
    const CTA = { href: 'contact.html', label: 'Order a cover' };

    // Works for both /covers.html and /covers
    const page = (location.pathname.split('/').pop() || 'index')
        .replace('.html', '');

    const isActive = href => href.replace('.html', '') === page;

    const svg = inner => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';

    const ICONS = {
        home: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>'),
        book: svg('<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5V5.5z"/><path d="M12 6v13.5"/>'),
        grid: svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
        tag:  svg('<path d="M20.5 13.5l-7 7a2 2 0 0 1-2.8 0L3 12.8V3h9.8l7.7 7.7a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.3"/>'),
        mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'),
    };

    // bottom bar (phones): Home + the four pages, icons only, like Instagram
    const bottomItems = [{ href: HOME, label: 'Home', icon: 'home' }].concat(LINKS);

    document.currentScript.insertAdjacentHTML('beforebegin', `
        <nav class="navbar" id="navbar">
            <div class="nav-container">

                <a href="${HOME}" class="nav-logo" aria-label="Silence of Scribes home">
                    <img src="images/sos-logo.png"
                         alt="Silence of Scribes"
                         class="nav-logo-img">
                </a>

                <a href="${HOME}"
                   class="nav-home${isActive(HOME) ? ' active' : ''}"
                   aria-label="Home"
                   title="Home">
                    ${ICONS.home}
                </a>

                <ul class="nav-menu" id="navMenu">
                    ${LINKS.map(l => `
                        <li>
                            <a href="${l.href}" class="nav-link${isActive(l.href) ? ' active' : ''}">${l.label}</a>
                        </li>
                    `).join('')}
                    <li>
                        <a href="${CTA.href}" class="nav-cta">${CTA.label}</a>
                    </li>
                </ul>

                <a href="${CTA.href}" class="nav-cta nav-cta-mobile">${CTA.label}</a>

            </div>
        </nav>

        <nav class="bottom-nav" id="bottomNav" aria-label="Main navigation">
            ${bottomItems.map(l => `
                <a href="${l.href}"
                   class="bottom-link${isActive(l.href) ? ' active' : ''}"
                   aria-label="${l.label}"
                   title="${l.label}"${isActive(l.href) ? ' aria-current="page"' : ''}>
                    ${ICONS[l.icon]}
                </a>
            `).join('')}
        </nav>
    `);

    // Clicking the logo replays the loading screen on the home page (the Home icon does not)
    const logo = document.querySelector('.nav-logo');
    if (logo) {
        logo.addEventListener('click', () => {
            try { sessionStorage.setItem('sosForceSplash', '1'); } catch (e) {}
        });
    }
})();