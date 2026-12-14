// ============================================================
//  SILENCE OF SCRIBES — nav.js
//  The navigation bar for every page. Edit it here only.
//  Each page loads it with <script src="./nav.js"></script>
//  at the spot where the bar should appear.
// ============================================================

(function () {
    const HOME = 'index.html';

    const LINKS = [
        { href: 'books.html',   label: 'Books' },
        { href: 'covers.html',  label: 'Portfolio' },
        { href: 'pricing.html', label: 'Pricing' },
        { href: 'contact.html', label: 'Contact' },
        { href: 'contact.html', label: 'Order a cover', cta: true },
    ];

    // Works for both /covers.html and /covers
    const page = (location.pathname.split('/').pop() || 'index')
        .replace('.html', '');

    const isActive = href => href.replace('.html', '') === page;

    const homeIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/></svg>';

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
                    ${homeIcon}
                </a>

                <ul class="nav-menu" id="navMenu">
                    ${LINKS.map(l => `
                        <li>
                            <a href="${l.href}"
                               class="${l.cta
                                   ? 'nav-cta'
                                   : 'nav-link' + (isActive(l.href) ? ' active' : '')
                               }">
                                ${l.label}
                            </a>
                        </li>
                    `).join('')}
                </ul>

                <div class="hamburger" id="hamburger">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>

            </div>
        </nav>
    `);
})();