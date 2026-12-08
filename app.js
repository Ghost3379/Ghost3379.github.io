(() => {
  const nav = document.querySelector(".nav-actions");
  const links = Array.from(document.querySelectorAll(".nav-link[data-route]"));
  const views = Array.from(document.querySelectorAll(".view[data-view]"));
  const indicator = document.querySelector(".nav-indicator");

  if (!nav || !links.length || !views.length || !indicator) return;

  const validRoutes = new Set(views.map((v) => v.dataset.view));

  function getRouteFromHash() {
    const hash = window.location.hash.replace(/^#/, "");
    return validRoutes.has(hash) ? hash : "home";
  }

  function moveIndicator(activeLink, animate = true) {
    if (!activeLink) return;

    const inset = 12; // aligns cleanly under the text inside the pill
    const x = activeLink.offsetLeft + inset;
    const width = Math.max(0, activeLink.offsetWidth - inset * 2);
    const top = activeLink.offsetTop + activeLink.offsetHeight - 2;

    if (!animate) {
      indicator.classList.remove("is-ready");
    }

    indicator.style.transform = `translate3d(${x}px, 0, 0)`;
    indicator.style.width = `${width}px`;
    indicator.style.top = `${top}px`;

    if (!animate) {
      // Force layout, then enable smooth transitions for future moves
      void indicator.offsetWidth;
      indicator.classList.add("is-ready");
    }
  }

  function setRoute(route, { animateIndicator = true } = {}) {
    const targetRoute = validRoutes.has(route) ? route : "home";
    let activeLink = null;

    links.forEach((link) => {
      const isMatch = link.dataset.route === targetRoute;
      link.classList.toggle("is-active", isMatch);
      if (isMatch) {
        link.setAttribute("aria-current", "page");
        activeLink = link;
      } else {
        link.removeAttribute("aria-current");
      }
    });

    views.forEach((view) => {
      const isMatch = view.dataset.view === targetRoute;
      view.classList.toggle("is-active", isMatch);
      if (isMatch && view.dataset.title) {
        document.title = view.dataset.title;
      }
    });

    moveIndicator(activeLink, animateIndicator);
  }

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const route = link.dataset.route;
      if (window.location.hash !== `#${route}`) {
        window.location.hash = route;
      } else {
        setRoute(route);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // In-page & footer links that switch views smoothly
  document.querySelectorAll("[data-route-link]").forEach((el) => {
    el.addEventListener("click", (event) => {
      event.preventDefault();
      const route = el.dataset.routeLink;
      if (window.location.hash !== `#${route}`) {
        window.location.hash = route;
      } else {
        setRoute(route);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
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

  // Hero featured project switcher (smooth horizontal slide + sliding orange tab indicator)
  const showcase = document.querySelector(".hero-showcase");
  if (showcase) {
    const track = showcase.querySelector(".showcase-track");
    const slides = Array.from(showcase.querySelectorAll(".showcase-slide"));
    const tabs = Array.from(showcase.querySelectorAll(".showcase-tab"));
    const tabIndicator = showcase.querySelector(".showcase-indicator");
    const toggleBtn = showcase.querySelector(".showcase-toggle");
    let current = 0;
    let paused = false;
    let timer = null;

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

    function showSlide(index, { animateIndicator = true } = {}) {
      current = (index + slides.length) % slides.length;
      if (track) {
        track.style.transform = `translate3d(-${current * 100}%, 0, 0)`;
      }
      tabs.forEach((t, i) => {
        const active = i === current;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      moveShowcaseIndicator(tabs[current], animateIndicator);
    }

    function startTimer() {
      stopTimer();
      if (!paused) {
        timer = window.setInterval(() => showSlide(current + 1), 5000);
      }
    }

    function stopTimer() {
      if (timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        showSlide(Number(tab.dataset.slideTo));
        startTimer();
      });
    });

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        paused = !paused;
        toggleBtn.textContent = paused ? ">" : "II";
        toggleBtn.setAttribute("aria-label", paused ? "Resume auto-scroll" : "Pause auto-scroll");
        toggleBtn.title = paused ? "Play" : "Pause";
        if (paused) stopTimer();
        else startTimer();
      });
    }

    window.addEventListener("resize", () => {
      moveShowcaseIndicator(tabs[current], false);
    });

    window.addEventListener("hashchange", () => {
      if (getRouteFromHash() === "home") {
        requestAnimationFrame(() => moveShowcaseIndicator(tabs[current], false));
      }
    });

    showSlide(0, { animateIndicator: false });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => moveShowcaseIndicator(tabs[current], false));
    }
    startTimer();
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
