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
    });
  });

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
