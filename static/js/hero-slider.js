// Carrousel photo réutilisable : fonctionne pour toutes les sections .hero-slider
// présentes sur la page (page d'accueil + en-têtes des autres pages).
(function () {
    function initSlider(root) {
        var slides = root.querySelectorAll('.hero-slide');
        var dotsWrap = root.parentElement.querySelector('.hero-dots');
        var dots = dotsWrap ? dotsWrap.querySelectorAll('.hero-dot') : [];
        var prevBtn = root.parentElement.querySelector('.hero-arrow.prev');
        var nextBtn = root.parentElement.querySelector('.hero-arrow.next');
        var current = 0;
        var timer = null;
        var hovered = false;
        var focused = false;
        var AUTOPLAY_MS = 6000;
        var motionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

        if (!slides.length) return;

        function show(index) {
            slides[current].classList.remove('active');
            slides[current].setAttribute('aria-hidden', 'true');
            if (dots[current]) dots[current].classList.remove('active');
            current = (index + slides.length) % slides.length;
            slides[current].classList.add('active');
            slides[current].setAttribute('aria-hidden', 'false');
            dots.forEach(function (dot, i) {
                if (i === current) {
                    dot.classList.add('active');
                    dot.setAttribute('aria-current', 'true');
                } else {
                    dot.classList.remove('active');
                    dot.removeAttribute('aria-current');
                }
            });
        }
        function next() { show(current + 1); }
        function prev() { show(current - 1); }
        function restartAutoplay() {
            if (timer) clearInterval(timer);
            timer = null;
            if (slides.length > 1 && !hovered && !focused
                    && !(motionQuery && motionQuery.matches) && !document.hidden) {
                timer = setInterval(next, AUTOPLAY_MS);
            }
        }

        slides.forEach(function (slide, i) { slide.setAttribute('aria-hidden', i === current ? 'false' : 'true'); });
        dots.forEach(function (dot, i) {
            if (i === current) dot.setAttribute('aria-current', 'true');
            else dot.removeAttribute('aria-current');
        });
        if (prevBtn) prevBtn.addEventListener('click', function () { prev(); restartAutoplay(); });
        if (nextBtn) nextBtn.addEventListener('click', function () { next(); restartAutoplay(); });
        dots.forEach(function (dot, i) {
            dot.addEventListener('click', function () { show(i); restartAutoplay(); });
        });

        var hero = root.closest('.page-hero');
        if (hero) {
            hero.addEventListener('mouseenter', function () { hovered = true; restartAutoplay(); });
            hero.addEventListener('mouseleave', function () { hovered = false; restartAutoplay(); });
            hero.addEventListener('focusin', function () { focused = true; restartAutoplay(); });
            hero.addEventListener('focusout', function (event) {
                if (!hero.contains(event.relatedTarget)) {
                    focused = false;
                    restartAutoplay();
                }
            });
        }
        document.addEventListener('visibilitychange', restartAutoplay);
        if (motionQuery && motionQuery.addEventListener) {
            motionQuery.addEventListener('change', restartAutoplay);
        }
        restartAutoplay();
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('.hero-slider').forEach(initSlider);
    });
})();
