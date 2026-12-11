(() => {
  // 1. Image gallery thumbnails
  const mainImg = document.getElementById("gallery-main-img");
  const thumbs = Array.from(document.querySelectorAll(".gallery-thumb"));
  let activeGalleryIndex = 0;

  function selectGalleryIndex(index) {
    if (!mainImg || !thumbs.length) return;
    activeGalleryIndex = (index + thumbs.length) % thumbs.length;
    const btn = thumbs[activeGalleryIndex];
    mainImg.src = btn.dataset.img;
    mainImg.alt = btn.dataset.alt || "";
    thumbs.forEach((t, i) => t.classList.toggle("is-active", i === activeGalleryIndex));
  }

  if (mainImg && thumbs.length) {
    thumbs.forEach((btn, idx) => {
      btn.addEventListener("click", () => selectGalleryIndex(idx));
    });
  }

  // 2. Fullscreen Image Lightbox with Zoom & Pan
  const zoomables = Array.from(
    document.querySelectorAll(".gallery-main img, .diagram-frame img")
  );

  if (zoomables.length) {
    const overlay = document.createElement("div");
    overlay.className = "lightbox";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Image viewer");
    overlay.hidden = true;
    overlay.innerHTML = `
      <div class="lightbox-toolbar">
        <span class="lightbox-caption"></span>
        <div class="lightbox-controls">
          <button class="lightbox-btn" type="button" data-lb-action="zoom-out" aria-label="Zoom out" title="Zoom out (-)">&minus;</button>
          <button class="lightbox-btn lightbox-zoom-readout" type="button" data-lb-action="reset" aria-label="Reset zoom" title="Reset zoom (0)">100%</button>
          <button class="lightbox-btn" type="button" data-lb-action="zoom-in" aria-label="Zoom in" title="Zoom in (+)">+</button>
          <span class="lightbox-sep"></span>
          <button class="lightbox-btn lightbox-close" type="button" data-lb-action="close" aria-label="Close viewer" title="Close (Esc)">&times;</button>
        </div>
      </div>
      <div class="lightbox-stage">
        <button class="lightbox-nav lightbox-prev" type="button" data-lb-action="prev" aria-label="Previous image" title="Previous (&larr;)">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M12.5 4.5L7 10L12.5 15.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <img class="lightbox-img" alt="" draggable="false" />
        <button class="lightbox-nav lightbox-next" type="button" data-lb-action="next" aria-label="Next image" title="Next (&rarr;)">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M7.5 4.5L13 10L7.5 15.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
      <div class="lightbox-hint">Scroll or pinch to zoom &middot; Drag to pan &middot; Double-click to toggle zoom</div>
    `;
    document.body.appendChild(overlay);

    const stage = overlay.querySelector(".lightbox-stage");
    const lbImg = overlay.querySelector(".lightbox-img");
    const captionEl = overlay.querySelector(".lightbox-caption");
    const zoomReadout = overlay.querySelector(".lightbox-zoom-readout");
    const prevBtn = overlay.querySelector('[data-lb-action="prev"]');
    const nextBtn = overlay.querySelector('[data-lb-action="next"]');

    const MIN_SCALE = 1;
    const MAX_SCALE = 5;

    let scale = 1;
    let tx = 0;
    let ty = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragOriginX = 0;
    let dragOriginY = 0;
    let pointerDownMoved = false;
    let galleryMode = false;
    let lastFocused = null;
    let pinchStartDist = 0;
    let pinchStartScale = 1;

    function clampTranslation() {
      if (scale <= 1) {
        tx = 0;
        ty = 0;
        return;
      }
      const rect = stage.getBoundingClientRect();
      const maxX = (rect.width * (scale - 1)) / 2 + 120;
      const maxY = (rect.height * (scale - 1)) / 2 + 120;
      tx = Math.max(-maxX, Math.min(maxX, tx));
      ty = Math.max(-maxY, Math.min(maxY, ty));
    }

    function applyTransform(animate = false) {
      clampTranslation();
      lbImg.classList.toggle("is-animated", animate);
      lbImg.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
      zoomReadout.textContent = `${Math.round(scale * 100)}%`;
      stage.classList.toggle("is-zoomed", scale > 1.01);
    }

    function setZoom(nextScale, { clientX, clientY, animate = false } = {}) {
      const clamped = Math.max(MIN_SCALE, Math.min(MAX_SCALE, nextScale));
      if (clamped === 1) {
        scale = 1;
        tx = 0;
        ty = 0;
        applyTransform(animate);
        return;
      }

      if (typeof clientX === "number" && typeof clientY === "number") {
        const rect = stage.getBoundingClientRect();
        const cx = clientX - (rect.left + rect.width / 2);
        const cy = clientY - (rect.top + rect.height / 2);
        const ratio = clamped / scale;
        tx = cx - (cx - tx) * ratio;
        ty = cy - (cy - ty) * ratio;
      }

      scale = clamped;
      applyTransform(animate);
    }

    function loadImage(src, alt) {
      lbImg.src = src;
      lbImg.alt = alt || "";
      captionEl.textContent = alt || "";
      scale = 1;
      tx = 0;
      ty = 0;
      applyTransform(false);
    }

    function openLightbox(src, alt, fromGallery) {
      lastFocused = document.activeElement;
      galleryMode = Boolean(fromGallery && thumbs.length > 1);
      prevBtn.hidden = !galleryMode;
      nextBtn.hidden = !galleryMode;

      loadImage(src, alt);
      overlay.hidden = false;
      requestAnimationFrame(() => overlay.classList.add("is-open"));
      document.body.classList.add("lightbox-lock");
      overlay.querySelector('[data-lb-action="close"]').focus();
    }

    function closeLightbox() {
      overlay.classList.remove("is-open");
      document.body.classList.remove("lightbox-lock");
      window.setTimeout(() => {
        if (!overlay.classList.contains("is-open")) {
          overlay.hidden = true;
          lbImg.removeAttribute("src");
        }
      }, 180);
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    function stepGallery(delta) {
      if (!galleryMode) return;
      selectGalleryIndex(activeGalleryIndex + delta);
      const btn = thumbs[activeGalleryIndex];
      loadImage(btn.dataset.img, btn.dataset.alt || btn.title || "");
    }

    zoomables.forEach((img) => {
      img.classList.add("is-zoomable");
      img.setAttribute("tabindex", "0");
      img.setAttribute("role", "button");
      img.setAttribute("title", "Click to view full size & zoom");

      const triggerOpen = () => {
        const fromGallery = Boolean(img.closest(".gallery-main"));
        openLightbox(img.currentSrc || img.src, img.alt, fromGallery);
      };

      img.addEventListener("click", triggerOpen);
      img.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerOpen();
        }
      });
    });

    // Toolbar actions
    overlay.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lb-action]");
      if (btn) {
        const action = btn.dataset.lbAction;
        if (action === "close") closeLightbox();
        else if (action === "zoom-in") setZoom(scale * 1.35, { animate: true });
        else if (action === "zoom-out") setZoom(scale / 1.35, { animate: true });
        else if (action === "reset") setZoom(1, { animate: true });
        else if (action === "prev") stepGallery(-1);
        else if (action === "next") stepGallery(1);
        return;
      }

      // Clicking backdrop outside image closes viewer
      if (e.target === stage && !pointerDownMoved) {
        closeLightbox();
      }
    });

    // Wheel zoom centered on cursor
    stage.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
        setZoom(scale * factor, { clientX: e.clientX, clientY: e.clientY });
      },
      { passive: false }
    );

    // Double-click toggles 100% <-> 250%
    stage.addEventListener("dblclick", (e) => {
      if (e.target !== lbImg) return;
      if (scale > 1.05) {
        setZoom(1, { animate: true });
      } else {
        setZoom(2.5, { clientX: e.clientX, clientY: e.clientY, animate: true });
      }
    });

    // Pointer drag to pan when zoomed
    stage.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return; // handled by touch listeners for pinch + pan
      if (e.target.closest("[data-lb-action]")) return;
      if (e.button !== 0 || scale <= 1.01) return;
      isDragging = true;
      pointerDownMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragOriginX = tx;
      dragOriginY = ty;
      stage.classList.add("is-dragging");
      stage.setPointerCapture(e.pointerId);
    });

    stage.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) pointerDownMoved = true;
      tx = dragOriginX + dx;
      ty = dragOriginY + dy;
      applyTransform(false);
    });

    const endDrag = () => {
      if (!isDragging) return;
      isDragging = false;
      stage.classList.remove("is-dragging");
      window.setTimeout(() => {
        pointerDownMoved = false;
      }, 0);
    };

    stage.addEventListener("pointerup", endDrag);
    stage.addEventListener("pointercancel", endDrag);

    // Touch pinch-to-zoom & single-finger pan
    function touchDist(t1, t2) {
      return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    }

    stage.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length === 2) {
          isDragging = false;
          pinchStartDist = touchDist(e.touches[0], e.touches[1]);
          pinchStartScale = scale;
        } else if (e.touches.length === 1 && scale > 1.01) {
          isDragging = true;
          dragStartX = e.touches[0].clientX;
          dragStartY = e.touches[0].clientY;
          dragOriginX = tx;
          dragOriginY = ty;
        }
      },
      { passive: true }
    );

    stage.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches.length === 2 && pinchStartDist > 0) {
          e.preventDefault();
          const dist = touchDist(e.touches[0], e.touches[1]);
          const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
          const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          setZoom(pinchStartScale * (dist / pinchStartDist), { clientX: midX, clientY: midY });
        } else if (e.touches.length === 1 && isDragging) {
          e.preventDefault();
          tx = dragOriginX + (e.touches[0].clientX - dragStartX);
          ty = dragOriginY + (e.touches[0].clientY - dragStartY);
          applyTransform(false);
        }
      },
      { passive: false }
    );

    stage.addEventListener("touchend", (e) => {
      if (e.touches.length < 2) pinchStartDist = 0;
      if (e.touches.length === 0) isDragging = false;
    });

    // Keyboard shortcuts while open
    document.addEventListener("keydown", (e) => {
      if (overlay.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setZoom(scale * 1.35, { animate: true });
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        setZoom(scale / 1.35, { animate: true });
      } else if (e.key === "0") {
        e.preventDefault();
        setZoom(1, { animate: true });
      } else if (e.key === "ArrowLeft") {
        stepGallery(-1);
      } else if (e.key === "ArrowRight") {
        stepGallery(1);
      }
    });
  }

  // 3. Header dropdown (click + Escape support)
  const dropdown = document.querySelector("[data-dropdown]");
  const trigger = dropdown ? dropdown.querySelector(".nav-dropdown-trigger") : null;
  if (dropdown && trigger) {
    const close = () => {
      dropdown.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
    };
    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !dropdown.classList.contains("is-open");
      dropdown.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", (e) => {
      if (!dropdown.contains(e.target)) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  }

  // 4. Floating back-to-top button
  const toTop = document.querySelector(".to-top");
  if (toTop) {
    const update = () => toTop.classList.toggle("is-visible", window.scrollY > 240);
    window.addEventListener("scroll", update, { passive: true });
    update();
    toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }
})();
