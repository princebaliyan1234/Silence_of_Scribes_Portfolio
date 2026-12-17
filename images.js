// ============================================================
//  SILENCE OF SCRIBES — images.js
//  All paths match your actual files in the /images/ folder.
//  If you rename a file, just update the path here — done.
// ============================================================
window.IMAGES = {
    logo:           'images/sos-logo.png',
    authorAvatar:   'images/peng.webp',
    survivingCover: 'images/1739386302852.jpeg',
    queenShadows1:  'images/Queen-of-Broken-Shadows.jpg',
    queenShadows2:  'images/queen-of-broken-shadows-2.jpg',
    poisonedIce1:   'images/Poisoned-Ice-Obsession.png',
    poisonedIce2:   'images/poisoned-ice-obsession-2.jpg',
    // ── CLIENT COVERS (front + spine & back) ───────────────
    carioncraft: 'images/clients/carioncraft.jpg',
    carioncraftSpread: 'images/clients/carioncraft-spread.jpg',
    coldSteelMac: 'images/clients/cold-steel-mac.jpg',
    coldSteelMacSpread: 'images/clients/cold-steel-mac-spread.jpg',
    firstDate: 'images/clients/first-date-oblivion.jpg',
    pirateArchmage: 'images/clients/pirate-archmage.jpg',
    pirateArchmageSpread: 'images/clients/pirate-archmage-spread.jpg',
    lapsedLease: 'images/clients/lapsed-lease.jpg',
    lapsedLeaseSpread: 'images/clients/lapsed-lease-spread.jpg',
    soldierSystem: 'images/clients/soldier-system.jpg',
    talentless: 'images/clients/talentless-perspective.jpg',
    talentlessSpread: 'images/clients/talentless-perspective-spread.jpg',
    // ── FANTASY COVERS ──────────────────────────────────────
    // Fireflies of Dawn
    firefliesOfDawn1:  'images/fireflies-of-dawn.png',
    // Curse of Golden Soul
    curseOfGoldenSoul1: 'images/curse-of-golden-soul.jpg',
    ironOath: 'images/clients/iron-oath.jpg',
    // ── HAND-DRAWN COVERS ───────────────────────────────────
    // Battle Gear Tournament (Hand-drawn, client commission)
    battleGearTournament1: 'images/battle-gear-tournament.png',
};

function applyImages() {
    document.querySelectorAll('[data-img]').forEach(el => {
        const key = el.dataset.img;
        const src = window.IMAGES[key];
        if (!src) { console.warn('images.js: unknown key ->', key); return; }
        if (el.tagName === 'IMG') {
            el.src = src;
            if (!el.alt) el.alt = key;
        } else {
            el.style.backgroundImage = `url('${src}')`;
        }
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyImages);
} else {
    applyImages();
}
