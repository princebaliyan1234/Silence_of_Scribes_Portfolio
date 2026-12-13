// Loads current Royal Road avatars into the homepage author and review avatars.
// If the lookup fails or an image is unavailable, the existing initials remain visible.

(async function loadRoyalRoadAvatars() {
    const avatarElements = Array.from(document.querySelectorAll('.home-avatar'));
    const profileIdFor = element => {
        const profileLink = element.closest('a[href*="/profile/"]');
        const match = profileLink && profileLink.href.match(/\/profile\/(\d+)/);
        return match ? match[1] : null;
    };

    const targets = avatarElements
        .map(element => ({ element, profileId: profileIdFor(element) }))
        .filter(item => item.profileId);

    if (!targets.length) return;

    // Remove the old fixed CDN images immediately. This leaves the initials visible
    // while the fresh profile image URLs are being resolved.
    targets.forEach(({ element }) => {
        element.querySelectorAll('img').forEach(image => image.remove());
    });

    const profileIds = [...new Set(targets.map(item => item.profileId))];

    try {
        const response = await fetch(`/api/royalroad-avatars?ids=${encodeURIComponent(profileIds.join(','))}`, {
            method: 'GET',
            headers: { Accept: 'application/json' },
        });

        if (!response.ok) throw new Error(`Avatar service returned ${response.status}`);

        const data = await response.json();
        const avatars = data && data.avatars ? data.avatars : {};

        targets.forEach(({ element, profileId }) => {
            const imageUrl = avatars[profileId];
            if (!imageUrl) return; // Keep the initials fallback.

            const image = document.createElement('img');
            image.alt = '';
            image.width = element.classList.contains('home-avatar-sm') ? 40 : 44;
            image.height = image.width;
            image.loading = 'lazy';
            image.referrerPolicy = 'no-referrer';
            image.addEventListener('error', () => image.remove(), { once: true });
            image.src = imageUrl;
            element.appendChild(image);
        });
    } catch (error) {
        // Do not break the homepage if Royal Road or the Netlify function is unavailable.
        console.warn('Could not refresh Royal Road avatars. Initials will be shown instead.', error);
    }
})();
