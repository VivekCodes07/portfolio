/**
 * Portfolio interactions — lightweight vanilla JavaScript
 */
(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
   * 0. Smooth wheel & anchor scrolling (respects prefers-reduced-motion)
   * ------------------------------------------------------------------------ */
  const header = document.getElementById("site-header");
  const progressBar = document.getElementById("scroll-progress-bar");

  if (!reducedMotion) {
    let currentY = window.scrollY || 0;
    let targetY = currentY;
    let isAnimating = false;
    let rafId = null;
    let glideRafId = null;

    function getMaxScroll() {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }

    function clampScroll(value) {
      return Math.min(Math.max(value, 0), getMaxScroll());
    }

    function stopAllScrollAnimations() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (glideRafId !== null) {
        cancelAnimationFrame(glideRafId);
        glideRafId = null;
      }
      isAnimating = false;
    }

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function smoothGlideTo(dest) {
      stopAllScrollAnimations();
      const startY = window.scrollY || 0;
      const clampedDest = clampScroll(dest);
      const distance = clampedDest - startY;
      if (Math.abs(distance) < 1) return;

      const duration = Math.min(900, Math.max(520, Math.abs(distance) * 0.28));
      const startTime = performance.now();
      isAnimating = true;

      function step(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeInOutCubic(progress);
        currentY = startY + distance * eased;
        targetY = currentY;
        window.scrollTo(0, currentY);

        if (progress < 1) {
          glideRafId = requestAnimationFrame(step);
        } else {
          currentY = clampedDest;
          targetY = clampedDest;
          window.scrollTo(0, clampedDest);
          glideRafId = null;
          isAnimating = false;
        }
      }

      glideRafId = requestAnimationFrame(step);
    }

    function tickScroll() {
      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.5) {
        currentY = targetY;
        window.scrollTo(0, currentY);
        isAnimating = false;
        rafId = null;
        return;
      }

      currentY += diff * 0.11;
      window.scrollTo(0, currentY);
      rafId = requestAnimationFrame(tickScroll);
    }

    function kickScroll() {
      if (!isAnimating) {
        isAnimating = true;
        currentY = window.scrollY || 0;
        rafId = requestAnimationFrame(tickScroll);
      }
    }

    window.addEventListener(
      "wheel",
      (event) => {
        if (event.ctrlKey || event.metaKey) return;
        event.preventDefault();

        if (glideRafId !== null) {
          cancelAnimationFrame(glideRafId);
          glideRafId = null;
          isAnimating = false;
          currentY = window.scrollY || 0;
          targetY = currentY;
        }

        let delta = event.deltaY;
        if (event.deltaMode === 1) delta *= 36;
        else if (event.deltaMode === 2) delta *= window.innerHeight;

        targetY = clampScroll(targetY + delta);
        kickScroll();
      },
      { passive: false }
    );

    window.addEventListener(
      "scroll",
      () => {
        if (!isAnimating) {
          currentY = window.scrollY || 0;
          targetY = currentY;
        }
      },
      { passive: true }
    );

    window.addEventListener("resize", () => {
      targetY = clampScroll(targetY);
      if (!isAnimating) {
        currentY = window.scrollY || 0;
      }
    });

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (event) => {
        const href = anchor.getAttribute("href");
        if (!href || href === "#") return;
        const target = document.querySelector(href);
        if (!target) return;

        event.preventDefault();
        const headerOffset = header ? header.offsetHeight + 16 : 92;
        const dest =
          href === "#hero"
            ? 0
            : target.getBoundingClientRect().top + (window.scrollY || 0) - headerOffset;

        smoothGlideTo(dest);

        if (history.pushState) {
          history.pushState(null, "", href);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
   * 1. Sticky header state & top scroll progress bar
   * ------------------------------------------------------------------------ */

  function updateScrollUI() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight =
      document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress = docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0;

    if (progressBar) {
      progressBar.style.width = `${progress.toFixed(2)}%`;
    }

    if (header) {
      header.classList.toggle("is-scrolled", scrollTop > 12);
    }
  }

  window.addEventListener("scroll", updateScrollUI, { passive: true });
  updateScrollUI();

  /* ------------------------------------------------------------------------
   * 2. Mobile navigation drawer
   * ------------------------------------------------------------------------ */
  const navToggle = document.getElementById("nav-toggle");
  const navMenu = document.getElementById("nav-menu");
  const navLinks = Array.from(document.querySelectorAll(".nav__link"));

  function setMenuOpen(isOpen) {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navMenu.classList.toggle("is-open", isOpen);
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const currentlyOpen = navToggle.getAttribute("aria-expanded") === "true";
      setMenuOpen(!currentlyOpen);
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && navMenu.classList.contains("is-open")) {
        setMenuOpen(false);
        navToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (
        navMenu.classList.contains("is-open") &&
        !navMenu.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
   * 3. Active section highlighting in navbar
   * ------------------------------------------------------------------------ */
  const sections = Array.from(document.querySelectorAll("main section[id]"));

  function setActiveLink(id) {
    navLinks.forEach((link) => {
      const target = link.getAttribute("href");
      link.classList.toggle("is-active", target === `#${id}`);
    });
  }

  if (sections.length > 0 && "IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveLink(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-40% 0px -50% 0px",
        threshold: 0,
      }
    );

    sections.forEach((section) => navObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
   * 4. Section-aware scroll-reveal animations
   * ------------------------------------------------------------------------ */
  const revealItems = Array.from(
    document.querySelectorAll(".reveal:not(.hero__intro):not(.hero__media):not(.hero__aside)")
  );

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  } else {
    const sectionCounters = new WeakMap();
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -32px 0px",
      }
    );

    revealItems.forEach((el) => {
      const parent = el.closest("section") || document.body;
      const count = sectionCounters.get(parent) || 0;
      sectionCounters.set(parent, count + 1);
      const delay = (count % 3) * 60;
      el.style.transitionDelay = `${delay}ms`;
      revealObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
   * 5. Cursor-following card spotlight (pointer devices only)
   * ------------------------------------------------------------------------ */
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  if (!reducedMotion && finePointer) {
    const spotlightSelector = ".focus-card, .skill-group, .project-card, .timeline__item";
    document.addEventListener(
      "pointermove",
      (event) => {
        const card = event.target.closest(spotlightSelector);
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        card.style.setProperty("--my", `${event.clientY - rect.top}px`);
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
   * 5. Copy email button
   * ------------------------------------------------------------------------ */
  const copyBtn = document.getElementById("copy-email-btn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.getAttribute("data-email");
      if (!email) return;

      try {
        await navigator.clipboard.writeText(email);
        copyBtn.textContent = "Copied!";
        copyBtn.classList.add("is-copied");
        setTimeout(() => {
          copyBtn.textContent = "Copy";
          copyBtn.classList.remove("is-copied");
        }, 2000);
      } catch {
        window.location.href = `mailto:${email}`;
      }
    });
  }
})();
