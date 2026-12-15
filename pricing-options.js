// Pricing page-only interactions.
// This file does not modify shared navigation or other site scripts.

(() => {
    const styleButtons = document.querySelectorAll('[data-cover-style]');
    const sourceButtons = document.querySelectorAll('[data-image-source]');

    const photoPanel = document.getElementById('photocompositionPanel');
    const typographyPanel = document.getElementById('typographicPanel');
    const selectedPricingPanel = document.getElementById('selectedPricingPanel');
    const sourceGroup = document.getElementById('imageSourceGroup');
    const revealControl = document.getElementById('pricingRevealControl');
    const revealButton = document.getElementById('pricingRevealButton');
    const description = document.getElementById('coverStyleDescription');
    const sourceNote = document.getElementById('imageSourceNote');

    if (!styleButtons.length || !sourceButtons.length || !photoPanel || !typographyPanel) {
        return;
    }

    const descriptions = {
        photocomposition: {
            title: 'Photo-composition covers',
            body: 'Multiple photographic elements are blended, edited and arranged into one cohesive cover scene. Ideal for cinematic character covers, atmospheric settings and story-driven compositions.'
        },
        typographic: {
            title: 'Typographic covers',
            body: 'A title-led design where lettering, font pairing, hierarchy and layout do most of the visual storytelling. Best when you want a clean, striking cover with a strong title identity.'
        }
    };

    let selectedStyle = null;
    let selectedSource = null;
    let hasOpenedPricingBefore = false;

    // Glow + rising particles layer inside each option button (visible when selected)
    function addFx(element) {
        const fx = document.createElement('span');
        fx.className = 'choice-fx';
        fx.setAttribute('aria-hidden', 'true');
        for (let n = 0; n < 10; n++) {
            const dot = document.createElement('i');
            dot.style.setProperty('--x', `${8 + n * 9}%`);
            dot.style.setProperty('--s', `${2 + (n % 3)}px`);
            dot.style.setProperty('--d', `${1.5 + (n % 4) * 0.35}s`);
            dot.style.setProperty('--delay', `${-((n * 7) % 10) * 0.23}s`);
            fx.appendChild(dot);
        }
        element.appendChild(fx);
    }
    window.sosAddFx = addFx; // the package builder uses the same glow
    [...styleButtons, ...sourceButtons].forEach(addFx);

    function setSelectedButtons(buttons, attribute, value) {
        buttons.forEach(button => {
            const selected = button.dataset[attribute] === value;
            button.classList.toggle('is-selected', selected);
            button.setAttribute('aria-pressed', String(selected));
        });
    }

    function updateDescription() {
        if (!selectedStyle || !description) return;

        const copy = descriptions[selectedStyle];
        const heading = description.querySelector('h3');
        const paragraph = description.querySelector('p');

        if (heading) heading.textContent = copy.title;
        if (paragraph) paragraph.textContent = copy.body;
        description.hidden = false;
    }

    function updateSourceNote() {
        if (!sourceNote || !selectedSource) return;

        if (selectedSource === 'licensed') {
            sourceNote.innerHTML = selectedStyle === 'typographic'
                ? 'A typographic cover with a licensed stock image is <strong>$35 per cover</strong>. Any licence fee for the image may be extra, and we\'ll confirm the amount with you before buying it.'
                : 'Photo-composition package prices stay the same. The selected stock image licence fee is added separately and confirmed before purchase.';
        } else if (selectedSource === 'client') {
            sourceNote.textContent = 'The free-use image rate applies when you provide the images. Please make sure you have permission to use them commercially.';
        } else {
            sourceNote.textContent = 'Free-use image sourcing is included in the displayed package prices. Image availability and usage terms are checked for each project.';
        }
    }

    function updatePricingContent() {
        if (!selectedStyle || !selectedSource) return;

        const isPhoto = selectedStyle === 'photocomposition';
        photoPanel.hidden = !isPhoto;
        typographyPanel.hidden = isPhoto;

        document.querySelectorAll('[data-photo-price]').forEach(price => {
            const basePrice = price.dataset.photoPrice;
            price.textContent = basePrice;
            price.parentElement.querySelector('em')?.remove();
            if (selectedSource === 'licensed') {
                const extra = document.createElement('em');
                extra.textContent = '+ licence';
                price.parentElement.appendChild(extra);
            }
        });

        typographyPanel.querySelectorAll('[data-image-kind]').forEach(option => {
            const showLicensedRate = selectedSource === 'licensed';
            option.hidden = showLicensedRate
                ? option.dataset.imageKind !== 'licensed'
                : option.dataset.imageKind !== 'free';
        });

        updateSourceNote();

        // If the visitor has already opened pricing once, keep it open and
        // update the content immediately when either selection changes.
        if (selectedPricingPanel && !selectedPricingPanel.hidden) {
            selectedPricingPanel.classList.remove('is-first-reveal');
        }
    }

    function updateRevealAvailability() {
        const ready = Boolean(selectedStyle && selectedSource);
        revealControl.hidden = !ready;
        selectedPricingPanel.hidden = !ready || !revealButton.getAttribute('aria-expanded').includes('true');

        if (ready) updatePricingContent();
    }

    styleButtons.forEach(button => {
        button.addEventListener('click', () => {
            selectedStyle = button.dataset.coverStyle;
            setSelectedButtons(styleButtons, 'coverStyle', selectedStyle);
            sourceGroup.hidden = false;
            updateDescription();
            updateRevealAvailability();
        });
    });

    sourceButtons.forEach(button => {
        button.addEventListener('click', () => {
            if (!selectedStyle) return;
            selectedSource = button.dataset.imageSource;
            setSelectedButtons(sourceButtons, 'imageSource', selectedSource);
            updateRevealAvailability();
        });
    });

    revealButton.addEventListener('click', () => {
        const isExpanded = revealButton.getAttribute('aria-expanded') === 'true';
        const shouldExpand = !isExpanded;
        revealButton.setAttribute('aria-expanded', String(shouldExpand));
        selectedPricingPanel.hidden = !shouldExpand;
        revealControl.classList.toggle('is-expanded', shouldExpand);

        const label = revealButton.querySelector('.reveal-button-label');
        if (label) label.textContent = shouldExpand ? 'Hide pricing' : 'View pricing';

        if (shouldExpand && !hasOpenedPricingBefore) {
            selectedPricingPanel.classList.add('is-first-reveal');
            hasOpenedPricingBefore = true;
        } else {
            selectedPricingPanel.classList.remove('is-first-reveal');
        }

        if (shouldExpand) {
            window.requestAnimationFrame(() => {
                revealControl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
    });

    // No defaults: both decisions must be made by the visitor.
    styleButtons.forEach(button => {
        button.classList.remove('is-selected');
        button.setAttribute('aria-pressed', 'false');
    });
    sourceButtons.forEach(button => {
        button.classList.remove('is-selected');
        button.setAttribute('aria-pressed', 'false');
    });

    const projectDialog = document.getElementById('projectDialog');
    const projectForm = document.getElementById('pricingProjectForm');
    const projectStatus = document.getElementById('projectFormStatus');
    const calendarUrl = 'https://calendar.app.google/GdBVnt6kZhjcVrVg8';

    document.querySelectorAll('[data-open-project-form]').forEach(button => {
        button.addEventListener('click', () => {
            if (projectDialog && typeof projectDialog.showModal === 'function') {
                projectDialog.showModal();
            }
        });
    });

    document.querySelectorAll('[data-close-project-form]').forEach(button => {
        button.addEventListener('click', () => projectDialog?.close());
    });

    if (projectDialog) {
        projectDialog.addEventListener('click', event => {
            if (event.target === projectDialog) projectDialog.close();
        });
    }

    if (projectForm) {
        projectForm.addEventListener('submit', async event => {
            event.preventDefault();
            if (!projectForm.reportValidity()) return;

            const submitButton = projectForm.querySelector('[type="submit"]');
            const formData = new FormData(projectForm);
            const name = String(formData.get('name') || '').trim();
            const email = String(formData.get('email') || '').trim();
            const service = String(formData.get('service') || '').trim();
            const projectType = String(formData.get('projectType') || '').trim();
            const budget = String(formData.get('budget') || '').trim();

            const subject = `Pricing page call request: ${service}`;
            const message = [
                'New call request submitted from the pricing page.',
                '',
                `Service: ${service}`,
                `Project type: ${projectType}`,
                `Approximate budget: ${budget}`,
                '',
                'The visitor will continue to the Google Calendar booking page to select a time.'
            ].join('\n');

            if (projectStatus) projectStatus.textContent = 'Sending your details…';
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.classList.add('is-loading');
            }

            try {
                const response = await fetch('/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, subject, message })
                });

                let result = {};
                try {
                    result = await response.json();
                } catch (_) {
                    result = {};
                }

                if (!response.ok || result.success === false) {
                    throw new Error(result.message || 'We could not send your details. Please try again or use the contact page.');
                }

                if (projectStatus) projectStatus.textContent = 'Details sent. Opening the booking calendar…';
                window.location.assign(calendarUrl);
            } catch (error) {
                if (projectStatus) {
                    projectStatus.textContent = error.message || 'Something went wrong. Please try again.';
                }
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.classList.remove('is-loading');
                }
            }
        });
    }
})();