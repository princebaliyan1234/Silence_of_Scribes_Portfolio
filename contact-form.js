// contact-form.js
// Powers the fill-in-the-blanks order form on contact.html.
// Still posts { name, email, subject, message } to /api/contact, so the
// Netlify function and Supabase table need no changes. The extra blanks
// (story title, budget) are folded into the message text.

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const submitBtn   = form.querySelector('button[type="submit"]');
    const btnOriginal = submitBtn.textContent;

    // ── Inline blanks grow with what you type ─────────────────────────────
    const cssSizes = window.CSS && CSS.supports('field-sizing', 'content');
    form.querySelectorAll('input.cx-blank').forEach((input) => {
        if (cssSizes) return; // modern browsers size the blank in CSS
        const fit = () => {
            const chars = (input.value || input.placeholder || '').length;
            input.style.width = Math.max(chars + 1, 8) + 'ch';
        };
        input.addEventListener('input', fit);
        fit();
    });

    // ── Prefill from the pricing page (?service=&tier=&details=) ──────────
    const params = new URLSearchParams(location.search);
    const services = {
        'Illustrated cover': 'An illustrated cover',
        'Photo-composition cover': 'A photographic cover',
        'Typographic cover': 'A typographic cover',
        'Custom project': 'Something else',
    };
    if (services[params.get('service')]) form.elements['subject'].value = services[params.get('service')];
    const prefill = params.get('details') || (params.get('tier') ? `Package: ${params.get('tier')}` : '');
    if (prefill) {
        form.elements['message'].value = prefill;
        form.elements['message'].rows = Math.min(prefill.split('\n').length + 1, 12);
    }

    // A chosen dropdown looks "filled in"
    form.querySelectorAll('select.cx-blank').forEach((sel) => {
        const mark = () => sel.classList.toggle('is-filled', sel.value !== '');
        sel.addEventListener('change', mark);
        mark();
    });

    // ── Submit ────────────────────────────────────────────────────────────
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Native validation messages on the first empty/invalid blank
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const name    = form.elements['name'].value.trim();
        const email   = form.elements['email'].value.trim();
        const subject = form.elements['subject'].value;
        const budget  = form.elements['budget'].value;
        const story   = form.elements['story'].value.trim();
        const extra   = form.elements['message'].value.trim();

        const message = [
            `Story: ${story || '(not given)'}`,
            `Budget: ${budget}`,
            '',
            extra || '(no extra notes)',
        ].join('\n');

        submitBtn.textContent = 'Placing your order…';
        submitBtn.disabled    = true;

        try {
            const res = await fetch('/api/contact', {
                method:  'POST',
                headers: { 'Content-Type': 'application/json' },
                body:    JSON.stringify({ name, email, subject, message }),
            });

            const data = await res.json();

            if (res.ok && data.success) {
                showBanner('success', "Order placed! I'll get back to you soon ✨");
                form.reset();
                form.querySelectorAll('select.cx-blank').forEach((s) => s.classList.remove('is-filled'));
                form.querySelectorAll('input.cx-blank').forEach((i) => i.dispatchEvent(new Event('input')));
            } else {
                showBanner('error', data.error || 'Something went wrong. Please try again.');
            }
        } catch (err) {
            console.error(err);
            showBanner('error', 'Network error. Please check your connection and try again.');
        } finally {
            submitBtn.textContent = btnOriginal;
            submitBtn.disabled    = false;
        }
    });
});

// ── Banner helper ─────────────────────────────────────────────────────────
function showBanner(type, text) {
    document.getElementById('sos-form-banner')?.remove();

    const banner = document.createElement('div');
    banner.id = 'sos-form-banner';
    banner.className = 'cx-banner ' + (type === 'success' ? 'is-success' : 'is-error');
    banner.setAttribute('role', 'status');
    banner.textContent = text;

    document.getElementById('contactForm').appendChild(banner);

    setTimeout(() => {
        banner.style.opacity = '0';
        setTimeout(() => banner.remove(), 400);
    }, 6000);
}