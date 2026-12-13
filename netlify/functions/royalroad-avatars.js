// Fetch current Royal Road avatar URLs for the author IDs used on the homepage.
// This runs on Netlify, so the browser never needs to scrape Royal Road directly.

const PROFILE_ID_ALLOWLIST = new Set([
    '687465',   // Bobby1z
    '1011734',  // Alistair MacAoigh
    '1027747',  // RJ Verret
    '882220',   // Bryce Garrison
    '1045101',  // Donoholit
    '817173',   // E.N. Sayne
]);

function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=3600',
        },
    });
}

function decodeHtml(value) {
    return value
        .replace(/&amp;/g, '&')
        .replace(/&#0*39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&#x2F;/gi, '/');
}

function getAttribute(tag, attribute) {
    const match = tag.match(new RegExp("\\b" + attribute + "\\s*=\\s*(['\"])(.*?)\\1", "i"));
    return match ? decodeHtml(match[2].trim()) : null;
}

function extractAvatarUrl(html) {
    // Royal Road profile pages expose the profile picture in this container.
    const containerPattern = /<([a-z][\w:-]*)\b[^>]*\bclass\s*=\s*(["'])[^"']*\bavatar-container-general\b[^"']*\2[^>]*>/ig;
    let containerMatch;

    while ((containerMatch = containerPattern.exec(html)) !== null) {
        const start = containerMatch.index + containerMatch[0].length;
        const section = html.slice(start, start + 4000);
        const imageMatch = section.match(/<img\b[^>]*>/i);
        if (!imageMatch) continue;

        const imageTag = imageMatch[0];
        const rawUrl = getAttribute(imageTag, 'src') || getAttribute(imageTag, 'data-src');
        if (!rawUrl) continue;

        try {
            const url = new URL(rawUrl, 'https://www.royalroad.com');
            // Only return Royal Road's image CDN, never an arbitrary URL from page markup.
            if (url.protocol === 'https:' && (url.hostname === 'www.royalroadcdn.com' || url.hostname === 'royalroadcdn.com')) {
                return url.toString();
            }
        } catch {
            // Ignore malformed image URLs and continue searching.
        }
    }

    return null;
}

async function fetchAvatar(profileId) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
        const response = await fetch(`https://www.royalroad.com/profile/${profileId}`, {
            method: 'GET',
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; SilenceOfScribesAvatarFetcher/1.0)',
                'Accept': 'text/html,application/xhtml+xml',
            },
            signal: controller.signal,
        });

        if (!response.ok) return null;
        const html = await response.text();
        return extractAvatarUrl(html);
    } catch (error) {
        console.warn(`Royal Road avatar lookup failed for profile ${profileId}:`, error.message);
        return null;
    } finally {
        clearTimeout(timeout);
    }
}

export default async (request) => {
    if (request.method !== 'GET') {
        return json({ error: 'Method not allowed' }, 405);
    }

    const url = new URL(request.url);
    const requestedIds = (url.searchParams.get('ids') || '')
        .split(',')
        .map(id => id.trim())
        .filter(Boolean);

    if (!requestedIds.length || requestedIds.length > PROFILE_ID_ALLOWLIST.size) {
        return json({ error: 'Provide between 1 and 6 valid profile IDs.' }, 400);
    }

    const ids = [...new Set(requestedIds)];
    if (ids.some(id => !/^\d+$/.test(id) || !PROFILE_ID_ALLOWLIST.has(id))) {
        return json({ error: 'One or more profile IDs are not allowed.' }, 400);
    }

    const entries = await Promise.all(ids.map(async id => [id, await fetchAvatar(id)]));
    return json({ avatars: Object.fromEntries(entries) });
};

export const config = {
    path: '/api/royalroad-avatars',
};
