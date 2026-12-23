(() => {
    const track = document.querySelector('.home-reviews-track');
    if (!track) return;

    const previous = document.querySelector('[data-reviews-previous]');
    const next = document.querySelector('[data-reviews-next]');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function refreshControls() {
        previous.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    }

    function scrollReviews(direction) {
        const card = track.firstElementChild;
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        track.scrollBy({left: direction * (card.offsetWidth + gap), behavior: reducedMotion.matches ? 'instant' : 'smooth'});
    }

    previous.addEventListener('click', () => scrollReviews(-1));
    next.addEventListener('click', () => scrollReviews(1));
    track.addEventListener('scroll', refreshControls, {passive: true});
    window.addEventListener('resize', refreshControls);
    refreshControls();
})();
