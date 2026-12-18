/**
 * Central portfolio configuration for Shubash Kumar Biswas.
 * Update CV paths, contact details, or showcase items here.
 */
const PORTFOLIO_CONFIG = {
  ownerName: "Shubash Kumar Biswas",
  email: "shubashkumar@live.com",
  phone: "(+880) 1308058580",
  whatsapp: "01308058580",
  websiteUrl: "https://shubash.me/",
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

const PALETTE_STATIC_ITEMS = [
  { id: "route-overview", kind: "Page", title: "Overview — Full Portfolio", subtitle: "Landing overview for recruiters & collaborators", keywords: "home overview summary", href: "/" },
  { id: "route-about", kind: "Page", title: "01 / About", subtitle: "Background, profile summary & languages", keywords: "about bio bengali english hindi", href: "/about/" },
  { id: "route-skills", kind: "Page", title: "02 / Skills & Tools", subtitle: "CLO3D, Blender, Substance, CAD & Textile Testing", keywords: "skills clo3d blender substance lectra tuckacad illustrator photoshop nedgraphics", href: "/skills/" },
  { id: "route-projects", kind: "Page", title: "03 / Projects", subtitle: "All 9 case studies across 3D, Collections & Web", keywords: "projects portfolio lookbook filter", href: "/projects/" },
  { id: "route-exp", kind: "Page", title: "04 / Experience", subtitle: "Studios, Delhi Times Fashion Week & factory trainings", keywords: "experience rr design studio lpu shakti hosiery akaa cotton club", href: "/experience/" },
  { id: "route-edu", kind: "Page", title: "05 / Education", subtitle: "M.Des Amity, B.Des LPU, Diploma in Textile", keywords: "education amity lpu diploma degree academic", href: "/education/" },
  { id: "route-cv", kind: "Page", title: "06 / CV / Resume", subtitle: "Inline PDF viewer, print layout & download", keywords: "cv resume pdf download print", href: "/cv/" },
  { id: "route-contact", kind: "Page", title: "07 / Contact", subtitle: "Email, phone, WhatsApp, LinkedIn & Behance", keywords: "contact email whatsapp linkedin behance instagram facebook", href: "/contact/" },
  { id: "skill-clo3d", kind: "Skill", title: "CLO3D 3D Garment Simulation", subtitle: "Filter 3D & Design case studies", keywords: "clo3d 3d draping simulation avatar pattern", href: "/projects/?category=3d" },
  { id: "skill-web", kind: "Skill", title: "Digital & Multi-SaaS Platforms", subtitle: "Filter live web ventures (turnto.tech, suisuto.com, scholarsjournal.net)", keywords: "web saas digital storefront publishing", href: "/projects/?category=web" },
  { id: "skill-collections", kind: "Skill", title: "Collections, Heritage & Textile Craft", subtitle: "Filter fashion & heritage collections", keywords: "collections heritage textiles pantone runway craft", href: "/projects/?category=collections" },
];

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

    // Command Palette state
    paletteOpen: false,
    paletteQuery: "",
    paletteIndex: 0,
    _lastPaletteTrigger: null,

    // Lookbook Lightbox state
    lightboxOpen: false,
    lightboxItems: [],
    lightboxIndex: 0,
    lightboxZoomed: false,
    lightboxProjectTitle: "",
    _lastLightboxTrigger: null,

    get cvViewUrl() {
      return this.config.cv.path;
    },

    get cvDownloadUrl() {
      const separator = this.config.cv.path.includes("?") ? "&" : "?";
      return `${this.config.cv.path}${separator}download=1`;
    },

    get activeLightboxItem() {
      return this.lightboxItems[this.lightboxIndex] || null;
    },

    get paletteResults() {
      const projectItems = this.config.projects.map((p) => ({
        id: `proj-${p.id}`,
        kind: p.categoryLabel,
        title: p.title,
        subtitle: p.summary,
        keywords: `${p.stack.join(" ")} ${p.role || ""} ${p.year}`,
        href: p.pageUrl,
      }));

      const actionItems = [
        {
          id: "act-theme",
          kind: "Action",
          title: this.darkMode ? "Switch to Light Theme" : "Switch to Dark Theme",
          subtitle: "Toggle visual appearance across all routes",
          keywords: "theme dark light mode",
          action: "theme",
        },
        {
          id: "act-copy-email",
          kind: "Action",
          title: `Copy Email (${this.config.email})`,
          subtitle: "Copy direct email address to clipboard",
          keywords: "copy email mail contact",
          action: "copyEmail",
        },
        {
          id: "act-download-cv",
          kind: "Action",
          title: "Download CV PDF",
          subtitle: this.config.cv.downloadFilename,
          keywords: "download cv resume pdf",
          action: "downloadCv",
        },
      ];

      const all = [...PALETTE_STATIC_ITEMS, ...projectItems, ...actionItems];
      const q = this.paletteQuery.trim().toLowerCase();
      if (!q) return all.slice(0, 10);

      const terms = q.split(/\s+/).filter(Boolean);
      return all
        .filter((item) => {
          const haystack = `${item.kind} ${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
          return terms.every((t) => haystack.includes(t));
        })
        .slice(0, 12);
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
        this.paletteOpen = false;
        this.lightboxOpen = false;
        this.lightboxZoomed = false;
        document.body.style.overflow = "";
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

    openPalette(triggerEl) {
      if (this.lightboxOpen) return;
      this._lastPaletteTrigger = triggerEl || document.activeElement;
      this.paletteQuery = "";
      this.paletteIndex = 0;
      this.paletteOpen = true;
      this.mobileMenuOpen = false;
      this.quickMenuOpen = false;
      document.body.style.overflow = "hidden";
      this.$nextTick(() => {
        const input = document.getElementById("command-palette-input");
        if (input) input.focus();
      });
    },

    closePalette() {
      if (!this.paletteOpen) return;
      this.paletteOpen = false;
      document.body.style.overflow = "";
      if (this._lastPaletteTrigger && typeof this._lastPaletteTrigger.focus === "function") {
        this._lastPaletteTrigger.focus();
      }
      this._lastPaletteTrigger = null;
    },

    movePaletteSelection(delta) {
      const count = this.paletteResults.length;
      if (!count) return;
      this.paletteIndex = (this.paletteIndex + delta + count) % count;
    },

    executePaletteItem(item) {
      if (!item) return;
      this.closePalette();

      if (item.action === "theme") {
        this.toggleTheme();
        return;
      }
      if (item.action === "copyEmail") {
        this.copyToClipboard(this.config.email, "Email address");
        return;
      }
      if (item.action === "downloadCv") {
        const link = document.createElement("a");
        link.href = this.cvDownloadUrl;
        link.download = this.config.cv.downloadFilename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }
      if (item.href) {
        if (typeof window.portfolioNavigate === "function") {
          window.portfolioNavigate(item.href);
        } else {
          window.location.href = item.href;
        }
      }
    },

    openProjectPlate(projectId, index = 0, triggerEl = null) {
      const project = this.config.projects.find((p) => p.id === projectId);
      if (!project) return;
      const items = project.gallery && project.gallery.length
        ? project.gallery
        : [{ src: project.image, alt: project.imageAlt, caption: project.title }];

      this._lastLightboxTrigger = triggerEl || document.activeElement;
      this.lightboxItems = items;
      this.lightboxIndex = Math.max(0, Math.min(index, items.length - 1));
      this.lightboxProjectTitle = project.title;
      this.lightboxZoomed = false;
      this.lightboxOpen = true;
      document.body.style.overflow = "hidden";
      this.$nextTick(() => {
        const closeBtn = document.getElementById("lightbox-close-btn");
        if (closeBtn) closeBtn.focus();
      });
    },

    closeLightbox() {
      if (!this.lightboxOpen) return;
      this.lightboxOpen = false;
      this.lightboxZoomed = false;
      document.body.style.overflow = "";
      if (this._lastLightboxTrigger && typeof this._lastLightboxTrigger.focus === "function") {
        this._lastLightboxTrigger.focus();
      }
      this._lastLightboxTrigger = null;
    },

    nextLightboxSlide() {
      if (this.lightboxItems.length < 2) return;
      this.lightboxZoomed = false;
      this.lightboxIndex = (this.lightboxIndex + 1) % this.lightboxItems.length;
    },

    prevLightboxSlide() {
      if (this.lightboxItems.length < 2) return;
      this.lightboxZoomed = false;
      this.lightboxIndex = (this.lightboxIndex - 1 + this.lightboxItems.length) % this.lightboxItems.length;
    },

    toggleLightboxZoom() {
      this.lightboxZoomed = !this.lightboxZoomed;
    },

    handleGlobalKeydown(event) {
      const key = (event.key || "").toLowerCase();
      if ((event.metaKey || event.ctrlKey) && key === "k") {
        event.preventDefault();
        if (this.paletteOpen) {
          this.closePalette();
        } else {
          this.openPalette();
        }
        return;
      }

      if (this.lightboxOpen) {
        if (event.key === "Escape") {
          event.preventDefault();
          this.closeLightbox();
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          this.nextLightboxSlide();
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          this.prevLightboxSlide();
        } else if (key === "z" || event.key === "+") {
          this.toggleLightboxZoom();
        }
        return;
      }

      if (this.paletteOpen) {
        if (event.key === "Escape") {
          event.preventDefault();
          this.closePalette();
        } else if (event.key === "ArrowDown") {
          event.preventDefault();
          this.movePaletteSelection(1);
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          this.movePaletteSelection(-1);
        } else if (event.key === "Enter") {
          const selected = this.paletteResults[this.paletteIndex];
          if (selected) {
            event.preventDefault();
            this.executePaletteItem(selected);
          }
        }
        return;
      }

      if (event.key === "Escape") {
        this.mobileMenuOpen = false;
        this.quickMenuOpen = false;
      }
    },

    printCurrentPage() {
      window.print();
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

    init() {
      this.syncFromUrl();
    },

    syncFromUrl() {
      try {
        const param = new URLSearchParams(window.location.search).get("category");
        if (param && this.categories.some((c) => c.id === param)) {
          this.selectedCategory = param;
        }
      } catch (_) {
        // Ignore URL parsing issues
      }
    },

    get filteredProjects() {
      if (this.selectedCategory === "all") {
        return this.projects;
      }
      return this.projects.filter((project) => project.category === this.selectedCategory);
    },

    setCategory(categoryId) {
      this.selectedCategory = categoryId;
      try {
        const url = new URL(window.location.href);
        if (categoryId === "all") {
          url.searchParams.delete("category");
        } else {
          url.searchParams.set("category", categoryId);
        }
        window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
      } catch (_) {
        // Ignore history state issues
      }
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
 * Sync <head> metadata attributes during PJAX view swaps.
 */
function syncHeadMetadata(nextDoc) {
  const selectors = [
    ['meta[name="description"]', "content"],
    ['meta[property="og:title"]', "content"],
    ['meta[property="og:description"]', "content"],
    ['meta[property="og:url"]', "content"],
    ['meta[property="og:image"]', "content"],
    ['meta[name="twitter:title"]', "content"],
    ['meta[name="twitter:description"]', "content"],
    ['meta[name="twitter:image"]', "content"],
    ['link[rel="canonical"]', "href"],
  ];

  for (const [selector, attr] of selectors) {
    const nextEl = nextDoc.querySelector(selector);
    const curEl = document.querySelector(selector);
    if (nextEl && curEl) {
      curEl.setAttribute(attr, nextEl.getAttribute(attr) || "");
    }
  }
}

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

    if (targetUrl.pathname === currentUrl.pathname && targetUrl.search === currentUrl.search && targetUrl.hash) {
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

      const cacheUrl = targetUrl.origin + targetUrl.pathname;
      const [html] = await Promise.all([
        fetchDocumentHtml(cacheUrl, activeController.signal),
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

      syncHeadMetadata(nextDoc);

      if (pushHistory) {
        window.history.pushState({ url: targetUrl.href }, "", targetUrl.href);
      }

      mainEl.innerHTML = nextMain.innerHTML;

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

  window.portfolioNavigate = (href) => navigateTo(href, true);

  // Prefetch page HTML on pointer hover or keyboard focus for zero-latency swaps
  const prefetchHandler = (event) => {
    const anchor = event.target.closest("a");
    if (!isEligibleInternalLink(anchor)) return;
    const url = new URL(anchor.href, window.location.href);
    const cacheUrl = url.origin + url.pathname;
    if (cacheUrl === window.location.origin + window.location.pathname || pageCache.has(cacheUrl)) return;
    fetchDocumentHtml(cacheUrl).catch(() => {});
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
