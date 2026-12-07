(function () {
    'use strict';

    var activeLightbox = null;
    var trigger = null;

    function updateHash(hash) {
        var url = new URL(window.location.href);
        url.hash = hash || '';
        window.history.replaceState(window.history.state, '', url.href);
    }

    function open(lightbox, source) {
        if (activeLightbox) {
            activeLightbox.classList.remove('is-open');
            activeLightbox.classList.add('is-closed');
        }
        activeLightbox = lightbox;
        trigger = source || trigger;
        activeLightbox.classList.remove('is-closed');
        activeLightbox.classList.add('is-open');
        var closeButton = activeLightbox.querySelector('.lightbox-close');
        if (closeButton) closeButton.focus();
    }

    function close() {
        if (!activeLightbox) return;
        activeLightbox.classList.remove('is-open');
        activeLightbox.classList.add('is-closed');
        activeLightbox = null;
        updateHash('');
        if (trigger) trigger.focus();
        trigger = null;
    }

    document.addEventListener('click', function (event) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
                event.shiftKey || event.altKey) return;

        var link = event.target.closest && event.target.closest('a[href]');
        if (!link) return;

        if (link.classList.contains('gallery-thumb')) {
            var target = document.getElementById(link.hash.slice(1));
            if (!target || !target.classList.contains('lightbox')) return;
            event.preventDefault();
            open(target, link);
            updateHash(link.hash);
            return;
        }

        if (link.classList.contains('lightbox-close') || link.classList.contains('lightbox-overlay')) {
            event.preventDefault();
            close();
            return;
        }

        if (link.classList.contains('lightbox-nav')) {
            var next = document.getElementById(link.hash.slice(1));
            if (!next || !next.classList.contains('lightbox')) return;
            event.preventDefault();
            open(next);
            updateHash(link.hash);
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') close();
    });

    var initialTarget = document.getElementById(window.location.hash.slice(1));
    if (initialTarget && initialTarget.classList.contains('lightbox')) open(initialTarget);
})();
