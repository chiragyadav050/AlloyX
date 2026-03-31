/**
 * AlloyKraft — Scroll Reveal Animations
 * Uses IntersectionObserver for performant scroll-triggered animations.
 * No dependencies.
 */

(function () {
  'use strict';

  /* ---- Scroll reveal for .reveal elements ---- */

  function initReveal() {
    var elements = document.querySelectorAll('.reveal');
    if (!elements.length) return;

    if (!('IntersectionObserver' in window)) {
      /* Fallback: show everything immediately */
      elements.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    elements.forEach(function (el) { observer.observe(el); });
  }

  /* ---- Stagger children of [data-stagger] ---- */

  function initStagger() {
    var containers = document.querySelectorAll('[data-stagger]');
    if (!containers.length) return;

    if (!('IntersectionObserver' in window)) {
      containers.forEach(function (c) { c.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var children = entry.target.querySelectorAll('[data-stagger-child]');
            children.forEach(function (child, i) {
              child.style.transitionDelay = (i * 0.1) + 's';
              child.classList.add('is-visible');
            });
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    containers.forEach(function (c) { observer.observe(c); });
  }

  /* ---- Parallax on scroll (subtle) ---- */

  function initParallax() {
    var parallaxEls = document.querySelectorAll('[data-parallax]');
    if (!parallaxEls.length) return;

    var ticking = false;

    function onScroll() {
      if (ticking) return;
      ticking = true;

      requestAnimationFrame(function () {
        var scrollY = window.scrollY;

        parallaxEls.forEach(function (el) {
          var speed = parseFloat(el.dataset.parallax) || 0.15;
          var rect = el.getBoundingClientRect();
          var offset = (rect.top + scrollY) * speed - scrollY * speed;
          el.style.transform = 'translateY(' + offset + 'px)';
        });

        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---- Counter animation for stat numbers ---- */

  function initCounters() {
    var counters = document.querySelectorAll('[data-count-to]');
    if (!counters.length) return;

    if (!('IntersectionObserver' in window)) {
      counters.forEach(function (el) {
        el.textContent = el.dataset.countTo;
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    counters.forEach(function (el) { observer.observe(el); });
  }

  function animateCounter(el) {
    var target = el.dataset.countTo;
    var suffix = target.replace(/[\d.,]/g, '');
    var num = parseFloat(target.replace(/[^\d.]/g, ''));
    var duration = 1500;
    var startTime = null;

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3); /* easeOutCubic */
      var current = Math.floor(eased * num);

      if (num >= 1000) {
        el.textContent = current.toLocaleString('en-IN') + suffix;
      } else {
        el.textContent = current + suffix;
      }

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = target;
      }
    }

    requestAnimationFrame(step);
  }

  /* ---- Header shrink on scroll ---- */

  function initHeaderScroll() {
    var header = document.querySelector('.site-header');
    if (!header) return;

    var threshold = 60;
    var ticking = false;

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;

      requestAnimationFrame(function () {
        if (window.scrollY > threshold) {
          header.classList.add('is-scrolled');
        } else {
          header.classList.remove('is-scrolled');
        }
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---- Init all ---- */

  function init() {
    initReveal();
    initStagger();
    initParallax();
    initCounters();
    initHeaderScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
