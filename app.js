(() => {
  const nav = document.querySelector(".nav-actions");
  const navItems = Array.from(document.querySelectorAll(".nav-link[data-route], .nav-link[data-route-group]"));
  const subLinks = Array.from(document.querySelectorAll(".nav-dropdown-item[data-subroute]"));
  const dropdown = document.querySelector("[data-dropdown]");
  const dropdownTrigger = dropdown ? dropdown.querySelector(".nav-dropdown-trigger") : null;
  const views = Array.from(document.querySelectorAll(".view[data-view]"));
  const indicator = document.querySelector(".nav-indicator");

  if (!nav || !navItems.length || !views.length || !indicator) return;

  const validRoutes = new Set(views.map((v) => v.dataset.view));

  function getRouteFromHash() {
    const hash = window.location.hash.replace(/^#/, "");
    return validRoutes.has(hash) ? hash : "home";
  }

  function closeDropdown() {
    if (!dropdown || !dropdownTrigger) return;
    dropdown.classList.remove("is-open");
    dropdownTrigger.setAttribute("aria-expanded", "false");
  }

  function moveIndicator(activeEl, animate = true) {
    if (!activeEl) return;

    const navRect = nav.getBoundingClientRect();
    const elRect = activeEl.getBoundingClientRect();
    const inset = 12;
    const x = elRect.left - navRect.left + inset;
    const width = Math.max(0, elRect.width - inset * 2);
    const top = elRect.bottom - navRect.top - 2;

    if (!animate) {
      indicator.classList.remove("is-ready");
    }

    indicator.style.transform = `translate3d(${x}px, 0, 0)`;
    indicator.style.width = `${width}px`;
    indicator.style.top = `${top}px`;

    if (!animate) {
      void indicator.offsetWidth;
      indicator.classList.add("is-ready");
    }
  }

  function navigateTo(route) {
    if (window.location.hash !== `#${route}`) {
      window.location.hash = route;
    } else {
      setRoute(route);
    }
    closeDropdown();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setRoute(route, { animateIndicator = true } = {}) {
    const targetRoute = validRoutes.has(route) ? route : "home";
    const activeView = views.find((v) => v.dataset.view === targetRoute);
    const activeGroup = activeView ? activeView.dataset.navGroup : null;
    let activeNavEl = null;

    navItems.forEach((item) => {
      const isDirect = item.dataset.route === targetRoute;
      const isGroup = activeGroup && item.dataset.routeGroup === activeGroup;
      const isMatch = Boolean(isDirect || isGroup);
      item.classList.toggle("is-active", isMatch);
      if (isMatch) {
        item.setAttribute("aria-current", "page");
        activeNavEl = item;
      } else {
        item.removeAttribute("aria-current");
      }
    });

    subLinks.forEach((link) => {
      const isMatch = link.dataset.subroute === targetRoute;
      link.classList.toggle("is-active", isMatch);
      if (isMatch) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    views.forEach((view) => {
      const isMatch = view.dataset.view === targetRoute;
      view.classList.toggle("is-active", isMatch);
      if (isMatch && view.dataset.title) {
        document.title = view.dataset.title;
      }
    });

    moveIndicator(activeNavEl, animateIndicator);
  }

  navItems.forEach((item) => {
    if (item.dataset.route) {
      item.addEventListener("click", (event) => {
        event.preventDefault();
        navigateTo(item.dataset.route);
      });
    }
  });

  if (dropdown && dropdownTrigger) {
    dropdownTrigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = !dropdown.classList.contains("is-open");
      dropdown.classList.toggle("is-open", willOpen);
      dropdownTrigger.setAttribute("aria-expanded", willOpen ? "true" : "false");
    });

    document.addEventListener("click", (event) => {
      if (!dropdown.contains(event.target)) {
        closeDropdown();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeDropdown();
    });
  }

  subLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      navigateTo(link.dataset.subroute);
    });
  });

  // In-page & footer links that switch views smoothly
  document.querySelectorAll("[data-route-link]").forEach((el) => {
    el.addEventListener("click", (event) => {
      event.preventDefault();
      navigateTo(el.dataset.routeLink);
    });
  });

  const toTopBtn = document.querySelector(".to-top");
  if (toTopBtn) {
    const toggleToTop = () => {
      toTopBtn.classList.toggle("is-visible", window.scrollY > 240);
    };

    window.addEventListener("scroll", toggleToTop, { passive: true });
    toggleToTop();

    toTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Hero featured NX-Series stage (crossfade + animated PCB traces + synced progress bar)
  const showcase = document.querySelector(".hero-showcase");
  if (showcase) {
    const SLIDE_DURATION = 7200;
    const slides = Array.from(showcase.querySelectorAll(".showcase-slide"));
    const tabs = Array.from(showcase.querySelectorAll(".showcase-tab"));
    const tabIndicator = showcase.querySelector(".showcase-indicator");
    const toggleBtn = showcase.querySelector(".showcase-toggle");
    let current = 0;
    let paused = false;
    let timer = null;
    let startedAt = 0;
    let remainingMs = SLIDE_DURATION;
    let revealRaf = null;

    showcase.style.setProperty("--slide-duration", `${SLIDE_DURATION}ms`);

    function moveShowcaseIndicator(activeTab, animate = true) {
      if (!activeTab || !tabIndicator) return;
      const inset = 8;
      const x = activeTab.offsetLeft + inset;
      const width = Math.max(0, activeTab.offsetWidth - inset * 2);
      const top = activeTab.offsetTop + activeTab.offsetHeight - 2;

      if (!animate) tabIndicator.classList.remove("is-ready");
      tabIndicator.style.transform = `translate3d(${x}px, 0, 0)`;
      tabIndicator.style.width = `${width}px`;
      tabIndicator.style.top = `${top}px`;

      if (!animate) {
        void tabIndicator.offsetWidth;
        tabIndicator.classList.add("is-ready");
      }
    }

    function clearTimer() {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    }

    function scheduleNext() {
      clearTimer();
      if (paused || document.hidden) return;
      startedAt = performance.now();
      timer = window.setTimeout(() => {
        showSlide(current + 1);
      }, remainingMs);
    }

    function restartProgress() {
      showcase.classList.remove("is-running");
      void showcase.offsetWidth;
      showcase.classList.add("is-running");
    }

    function showSlide(index, { animateIndicator = true } = {}) {
      current = (index + slides.length) % slides.length;
      if (revealRaf !== null) {
        cancelAnimationFrame(revealRaf);
        revealRaf = null;
      }

      // Reset all slides first so page load, re-clicks, and past slides always replay draw-in
      slides.forEach((slide, i) => {
        slide.classList.remove("is-active");
        slide.setAttribute("aria-hidden", i === current ? "false" : "true");
      });

      tabs.forEach((t, i) => {
        const active = i === current;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      moveShowcaseIndicator(tabs[current], animateIndicator);

      const targetSlide = slides[current];
      void targetSlide.offsetWidth;

      revealRaf = requestAnimationFrame(() => {
        targetSlide.classList.add("is-active");
        revealRaf = null;
      });

      remainingMs = SLIDE_DURATION;
      restartProgress();
      scheduleNext();
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        showSlide(Number(tab.dataset.slideTo));
      });
    });

    // Interactive Ignion <-> U.FL switch on NX-Edge (also controls which antenna emits Wi-Fi waves)
    const rfToggle = showcase.querySelector("[data-rf-toggle]");
    if (rfToggle) {
      const edgeSlide = rfToggle.closest(".showcase-slide");
      rfToggle.addEventListener("click", () => {
        if (!edgeSlide) return;
        const currentMode = edgeSlide.dataset.rfMode;
        const nextMode = currentMode === "ufl" ? "ignion" : "ufl";
        edgeSlide.dataset.rfMode = nextMode;
      });
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        paused = !paused;
        showcase.classList.toggle("is-paused", paused);
        toggleBtn.textContent = paused ? ">" : "II";
        toggleBtn.setAttribute(
          "aria-label",
          paused ? "Resume animations and slideshow" : "Pause animations and slideshow"
        );
        toggleBtn.setAttribute("aria-pressed", paused ? "true" : "false");
        toggleBtn.title = paused ? "Play" : "Pause";
        if (paused) {
          if (timer !== null) {
            remainingMs = Math.max(250, remainingMs - (performance.now() - startedAt));
            clearTimer();
          }
        } else {
          scheduleNext();
        }
      });
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (timer !== null) {
          remainingMs = Math.max(250, remainingMs - (performance.now() - startedAt));
          clearTimer();
        }
      } else if (!paused) {
        scheduleNext();
      }
    });

    window.addEventListener("resize", () => {
      moveShowcaseIndicator(tabs[current], false);
    });

    window.addEventListener("hashchange", () => {
      if (getRouteFromHash() === "home") {
        requestAnimationFrame(() => showSlide(current, { animateIndicator: false }));
      }
    });

    // Trigger initial startup draw-in cleanly after first paint
    requestAnimationFrame(() => {
      showSlide(0, { animateIndicator: false });
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => moveShowcaseIndicator(tabs[current], false));
    }
  }

  window.addEventListener("hashchange", () => {
    setRoute(getRouteFromHash(), { animateIndicator: true });
  });

  window.addEventListener("resize", () => {
    const activeLink = nav.querySelector(".nav-link.is-active");
    moveIndicator(activeLink, false);
  });

  // Initial placement without jump, then re-sync once web fonts finish loading
  setRoute(getRouteFromHash(), { animateIndicator: false });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      const activeLink = nav.querySelector(".nav-link.is-active");
      moveIndicator(activeLink, false);
    });
  }
})();
