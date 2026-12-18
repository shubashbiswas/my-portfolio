/**
 * Central portfolio configuration for Shubash Kumar Biswas.
 * Update CV paths, contact details, or showcase items here.
 */
const PORTFOLIO_CONFIG = {
  ownerName: "Shubash Kumar Biswas",
  email: "shubashkumar@live.com",
  phone: "(+880) 1308058580",
  whatsapp: "01308058580",
  websiteUrl: "http://shubash.online/",
  behanceUrl: "https://www.behance.net/shubash",
  linkedinUrl: "https://www.linkedin.com/in/designershubash/",
  instagramUrl: "https://www.instagram.com/_shubash_/",
  facebookUrl: "https://www.facebook.com/ShubashKrBiswas",
  portfolioExternalUrl: "https://1drv.ms/b/s!ArGt9IbicJ5HiIpu4t0OjMDWZTUukQ?e=zI70Ne",
  drivePortfolioUrl: "https://drive.google.com/file/d/1u7UeZoAM3VdZY3-KqqwjEyEtvp03WvXS/view?usp=drive_link",
  cv: {
    path: "/assets/files/my-cv.pdf",
    downloadFilename: "Shubash-Kumar-Biswas-CV.pdf",
    updatedLabel: "M.Des · B.Des · Diploma in Textile",
    formatLabel: "PDF · Resume",
  },
  projects: window.PORTFOLIO_PROJECTS || [],
};

/**
 * Initialize scroll-triggered reveal animations using IntersectionObserver.
 * Falls back cleanly when reduced motion is preferred or Observer is unavailable.
 */
function initScrollReveal() {
  const revealNodes = document.querySelectorAll("[data-reveal]");
  if (!revealNodes.length) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealNodes.forEach((el) => el.setAttribute("data-reveal", "visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.setAttribute("data-reveal", "visible");
          obs.unobserve(entry.target);
        }
      });
    },
    {
      rootMargin: "0px 0px -8% 0px",
      threshold: 0.08,
    }
  );

  revealNodes.forEach((el) => observer.observe(el));
}

document.addEventListener("alpine:init", () => {
  window.Alpine.data("portfolioApp", () => ({
    darkMode: document.documentElement.classList.contains("dark"),
    mobileMenuOpen: false,
    quickMenuOpen: false,
    activePage: document.body.dataset.page || "overview",
    activeSection: "hero",
    showBackToTop: false,
    copiedText: "",
    copyAnnouncement: "",
    config: PORTFOLIO_CONFIG,
    _copyTimer: null,

    get cvViewUrl() {
      return this.config.cv.path;
    },

    get cvDownloadUrl() {
      const separator = this.config.cv.path.includes("?") ? "&" : "?";
      return `${this.config.cv.path}${separator}download=1`;
    },

    init() {
      this.observeSections();
      this.observeScrollSentinel();
      window.addEventListener("portfolio:navigate", (event) => {
        if (event.detail && event.detail.page) {
          this.activePage = event.detail.page;
        }
        this.mobileMenuOpen = false;
        this.quickMenuOpen = false;
        this.$nextTick(() => this.observeSections());
      });
    },

    toggleTheme() {
      this.darkMode = !this.darkMode;
      document.documentElement.classList.toggle("dark", this.darkMode);
      try {
        localStorage.setItem("portfolio-theme", this.darkMode ? "dark" : "light");
      } catch (_) {
        // Storage may be restricted in private browsing contexts
      }
    },

    toggleMobileMenu() {
      this.mobileMenuOpen = !this.mobileMenuOpen;
      if (this.mobileMenuOpen) {
        this.quickMenuOpen = false;
      }
    },

    closeMobileMenu() {
      this.mobileMenuOpen = false;
    },

    scrollToTop() {
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth";
      window.scrollTo({ top: 0, behavior });
    },

    async copyToClipboard(text, label = "Value") {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const helper = document.createElement("textarea");
          helper.value = text;
          helper.setAttribute("readonly", "");
          helper.style.position = "fixed";
          helper.style.opacity = "0";
          document.body.appendChild(helper);
          helper.select();
          document.execCommand("copy");
          document.body.removeChild(helper);
        }
        this.copiedText = text;
        this.copyAnnouncement = `${label} copied to clipboard.`;
      } catch (_) {
        this.copyAnnouncement = `Unable to copy ${label.toLowerCase()}.`;
      }

      clearTimeout(this._copyTimer);
      this._copyTimer = setTimeout(() => {
        this.copiedText = "";
        this.copyAnnouncement = "";
      }, 2400);
    },

    observeSections() {
      const sections = document.querySelectorAll("main section[id]");
      if (!sections.length || !("IntersectionObserver" in window)) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              this.activeSection = entry.target.id;
            }
          });
        },
        {
          rootMargin: "-30% 0px -55% 0px",
          threshold: 0,
        }
      );

      sections.forEach((section) => observer.observe(section));
    },

    observeScrollSentinel() {
      const sentinel = document.getElementById("scroll-sentinel");
      if (!sentinel || !("IntersectionObserver" in window)) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            this.showBackToTop = !entry.isIntersecting;
          });
        },
        { threshold: 0 }
      );

      observer.observe(sentinel);
    },
  }));

  window.Alpine.data("projectShowcase", () => ({
    selectedCategory: "all",
    activeProject: null,
    _lastTrigger: null,
    categories: [
      { id: "all", label: "All" },
      { id: "web", label: "Digital & Web" },
      { id: "3d", label: "3D & Design" },
      { id: "collections", label: "Collections & Craft" },
    ],
    projects: PORTFOLIO_CONFIG.projects,

    get filteredProjects() {
      if (this.selectedCategory === "all") {
        return this.projects;
      }
      return this.projects.filter((project) => project.category === this.selectedCategory);
    },

    setCategory(categoryId) {
      this.selectedCategory = categoryId;
    },

    openModal(project, triggerEl) {
      this._lastTrigger = triggerEl || document.activeElement;
      this.activeProject = project;
      document.body.style.overflow = "hidden";
      this.$nextTick(() => {
        const closeBtn = document.getElementById("project-modal-close");
        if (closeBtn) closeBtn.focus();
      });
    },

    closeModal() {
      this.activeProject = null;
      document.body.style.overflow = "";
      if (this._lastTrigger && typeof this._lastTrigger.focus === "function") {
        this._lastTrigger.focus();
      }
      this._lastTrigger = null;
    },
  }));
});

/**
 * Lightweight PJAX view-swapper for multi-page navigation.
 * Keeps the persistent sidebar/header mounted and swaps only <main id="main-content">
 * with pre-fetching on hover/focus and full browser history support.
 */
function initPageSwapper() {
  const pageCache = new Map();
  let activeController = null;
  let isNavigating = false;

  function isEligibleInternalLink(anchor) {
    if (!anchor || anchor.tagName !== "A") return false;
    if (anchor.hasAttribute("download") || anchor.getAttribute("target") === "_blank") return false;

    const rawHref = anchor.getAttribute("href") || "";
    if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
      return false;
    }

    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    if (url.pathname.toLowerCase().endsWith(".pdf")) return false;
    return true;
  }

  async function fetchDocumentHtml(urlString, signal) {
    if (pageCache.has(urlString)) {
      return pageCache.get(urlString);
    }
    const response = await fetch(urlString, {
      headers: { "X-Requested-With": "portfolio-swap" },
      signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const html = await response.text();
    pageCache.set(urlString, html);
    return html;
  }

  async function navigateTo(urlString, pushHistory = true) {
    const targetUrl = new URL(urlString, window.location.href);
    const currentUrl = new URL(window.location.href);

    if (targetUrl.pathname === currentUrl.pathname && targetUrl.hash) {
      return;
    }

    if (activeController) {
      activeController.abort();
    }
    activeController = new AbortController();
    isNavigating = true;

    const mainEl = document.getElementById("main-content");
    if (!mainEl) {
      window.location.href = targetUrl.href;
      return;
    }

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    try {
      const fadeOutPromise = prefersReducedMotion
        ? Promise.resolve()
        : new Promise((resolve) => {
            mainEl.classList.add("is-swapping");
            setTimeout(resolve, 110);
          });

      const [html] = await Promise.all([
        fetchDocumentHtml(targetUrl.href, activeController.signal),
        fadeOutPromise,
      ]);

      const parser = new DOMParser();
      const nextDoc = parser.parseFromString(html, "text/html");
      const nextMain = nextDoc.getElementById("main-content");
      if (!nextMain) {
        window.location.href = targetUrl.href;
        return;
      }

      document.title = nextDoc.title || document.title;
      const nextPage = nextDoc.body?.dataset?.page || "overview";
      document.body.dataset.page = nextPage;
      document.body.style.overflow = "";

      const nextMetaDesc = nextDoc.querySelector('meta[name="description"]');
      const currentMetaDesc = document.querySelector('meta[name="description"]');
      if (nextMetaDesc && currentMetaDesc) {
        currentMetaDesc.setAttribute("content", nextMetaDesc.getAttribute("content") || "");
      }

      mainEl.innerHTML = nextMain.innerHTML;

      if (pushHistory) {
        window.history.pushState({ url: targetUrl.href }, "", targetUrl.href);
      }

      window.scrollTo({ top: 0, behavior: "instant" });
      window.dispatchEvent(new CustomEvent("portfolio:navigate", { detail: { page: nextPage } }));
      initScrollReveal();

      requestAnimationFrame(() => {
        mainEl.classList.remove("is-swapping");
      });
    } catch (err) {
      if (err && err.name === "AbortError") return;
      window.location.href = targetUrl.href;
    } finally {
      isNavigating = false;
    }
  }

  // Prefetch page HTML on pointer hover or keyboard focus for zero-latency swaps
  const prefetchHandler = (event) => {
    const anchor = event.target.closest("a");
    if (!isEligibleInternalLink(anchor)) return;
    const url = new URL(anchor.href, window.location.href);
    if (url.href === window.location.href || pageCache.has(url.href)) return;
    fetchDocumentHtml(url.href).catch(() => {});
  };

  document.addEventListener("pointerenter", prefetchHandler, true);
  document.addEventListener("focusin", prefetchHandler, true);

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const anchor = event.target.closest("a");
    if (!isEligibleInternalLink(anchor)) return;

    const targetUrl = new URL(anchor.href, window.location.href);
    if (targetUrl.href === window.location.href && !isNavigating) {
      event.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
      return;
    }

    event.preventDefault();
    navigateTo(targetUrl.href, true);
  });

  window.addEventListener("popstate", () => {
    navigateTo(window.location.href, false);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    initScrollReveal();
    initPageSwapper();
  });
} else {
  initScrollReveal();
  initPageSwapper();
}
