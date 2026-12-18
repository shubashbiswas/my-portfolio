import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { PROJECTS } from "./projects-data.mjs";

const srcDir = resolve(import.meta.dirname, "..", "src");
const SITE_ORIGIN = "https://shubash.me";
const IMAGE_MANIFEST = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "image-manifest.json"), "utf8")
);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderPicture(src, alt, options = {}) {
  const {
    loading = "lazy",
    decoding = "async",
    fetchpriority = "",
    imgClass = "",
    thumb = false,
  } = options;
  const meta = IMAGE_MANIFEST[src];
  const width = thumb && meta?.thumbWidth ? meta.thumbWidth : meta?.width || 1280;
  const height = thumb && meta?.thumbHeight ? meta.thumbHeight : meta?.height || 720;
  const webpSrc = thumb && meta?.thumbWebp ? meta.thumbWebp : meta?.webp;
  const priorityAttr = fetchpriority ? ` fetchpriority="${fetchpriority}"` : "";

  const imgTag = `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" loading="${loading}" decoding="${decoding}"${priorityAttr} class="${escapeHtml(imgClass)}">`;
  if (!webpSrc) {
    return imgTag;
  }
  return `<picture><source srcset="${escapeHtml(webpSrc)}" type="image/webp">${imgTag}</picture>`;
}

const ENRICHED_PROJECTS = PROJECTS.map((project) => {
  const imgMeta = IMAGE_MANIFEST[project.image] || {};
  return {
    ...project,
    webp: imgMeta.webp || project.image,
    thumbWebp: imgMeta.thumbWebp || imgMeta.webp || project.image,
    thumbWidth: imgMeta.thumbWidth || imgMeta.width || 720,
    thumbHeight: imgMeta.thumbHeight || imgMeta.height || 450,
    gallery: (project.gallery || []).map((item) => {
      const gMeta = IMAGE_MANIFEST[item.src] || {};
      return {
        ...item,
        webp: gMeta.webp || item.src,
        width: gMeta.width || 1280,
        height: gMeta.height || 720,
      };
    }),
  };
});

// Keep browser runtime data synced with the canonical & image-enriched project definitions
writeFileSync(
  resolve(srcDir, "js/projects-data.js"),
  `window.PORTFOLIO_PROJECTS = ${JSON.stringify(ENRICHED_PROJECTS, null, 2)};\n`,
  "utf8"
);
console.log(`Generated src/js/projects-data.js (${ENRICHED_PROJECTS.length} projects)`);

const NAV_ITEMS = [
  { id: "overview", label: "Overview", mobileLabel: "Overview", href: "/", num: "00" },
  { id: "about", label: "About", mobileLabel: "About", href: "/about/", num: "01" },
  { id: "skills", label: "Skills & Tools", mobileLabel: "Skills", href: "/skills/", num: "02" },
  { id: "projects", label: "Projects & Portfolio", mobileLabel: "Projects", href: "/projects/", num: "03" },
  { id: "experience", label: "Experience", mobileLabel: "Experience", href: "/experience/", num: "04" },
  { id: "education", label: "Education", mobileLabel: "Education", href: "/education/", num: "05" },
  { id: "cv", label: "CV / Resume", mobileLabel: "CV / Resume", href: "/cv/", num: "06" },
  { id: "contact", label: "Contact", mobileLabel: "Contact", href: "/contact/", num: "07" },
];

function renderNavLinkDesktop(item) {
  return `          <a
            href="${item.href}"
            :aria-current="activePage === '${item.id}' ? 'page' : false"
            :class="activePage === '${item.id}' ? 'border-emerald-500 bg-white text-zinc-950 shadow-2xs dark:bg-[#11141A] dark:text-white' : 'border-transparent text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/40 dark:hover:text-zinc-100'"
            class="flex items-center justify-between rounded-lg border-l-2 px-3 py-2 text-xs font-medium transition-colors"
          >
            <span>${item.label}</span>
            <span class="font-mono text-[11px] text-zinc-400">${item.num}</span>
          </a>`;
}

function renderNavLinkMobile(item) {
  return `        <a
          href="${item.href}"
          :aria-current="activePage === '${item.id}' ? 'page' : false"
          :class="activePage === '${item.id}' ? 'bg-white text-zinc-950 border border-zinc-200 dark:bg-[#11141A] dark:text-white dark:border-zinc-800 font-semibold' : 'text-zinc-700 hover:bg-zinc-200/60 dark:text-zinc-300 dark:hover:bg-zinc-800/70'"
          @click="closeMobileMenu()"
          class="rounded-lg px-3 py-2 text-sm font-medium"
        >${item.mobileLabel}</a>`;
}

function buildStructuredData({ id, routePath, title, description, project }) {
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Shubash Kumar Biswas",
    url: `${SITE_ORIGIN}/`,
    image: `${SITE_ORIGIN}/assets/images/profile.jpg`,
    jobTitle: "Fashion & Textile Designer · 3D Garment Technologist",
    email: "mailto:shubashkumar@live.com",
    telephone: "+8801308058580",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Jhenaidah",
      addressCountry: "BD",
    },
    knowsLanguage: ["Bengali", "English", "Hindi"],
    sameAs: [
      "https://www.behance.net/shubash",
      "https://www.linkedin.com/in/designershubash/",
      "https://www.instagram.com/_shubash_/",
      "https://www.facebook.com/ShubashKrBiswas",
      "https://turnto.tech/",
      "https://suisuto.com/",
      "https://scholarsjournal.net/",
    ],
  };

  if (project) {
    return JSON.stringify([
      person,
      {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: project.title,
        description: project.summary,
        url: `${SITE_ORIGIN}${routePath}`,
        image: `${SITE_ORIGIN}${project.image}`,
        dateCreated: project.year,
        creator: { "@type": "Person", name: "Shubash Kumar Biswas" },
        keywords: project.stack.join(", "),
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: "Projects", item: `${SITE_ORIGIN}/projects/` },
          { "@type": "ListItem", position: 3, name: project.title, item: `${SITE_ORIGIN}${routePath}` },
        ],
      },
    ]).replace(/<\//g, "<\\/");
  }

  return JSON.stringify([
    person,
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "Shubash Kumar Biswas Portfolio",
      url: `${SITE_ORIGIN}/`,
      description,
      inLanguage: "en",
      mainEntityOfPage: `${SITE_ORIGIN}${routePath}`,
    },
  ]).replace(/<\//g, "<\\/");
}

function renderPage({
  id,
  file = "index.html",
  title,
  description,
  content,
  ogImage = "/assets/images/og-card.png",
  noindex = false,
  project = null,
}) {
  const desktopNav = NAV_ITEMS.map((item) => renderNavLinkDesktop(item)).join("\n");
  const mobileNav = NAV_ITEMS.map((item) => renderNavLinkMobile(item)).join("\n");
  const routePath =
    file === "index.html"
      ? "/"
      : file.endsWith("/index.html")
        ? `/${file.slice(0, -"index.html".length)}`
        : `/${file}`;
  const canonicalUrl = `${SITE_ORIGIN}${routePath}`;
  const absoluteOgImage = ogImage.startsWith("http") ? ogImage : `${SITE_ORIGIN}${ogImage}`;
  const robotsMeta = noindex ? `\n  <meta name="robots" content="noindex, follow">` : "";
  const jsonLd = buildStructuredData({ id, routePath, title, description, project });

  return `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">${robotsMeta}
  <meta name="theme-color" content="#0B0D10">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="shubash.me — Shubash Kumar Biswas">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(absoluteOgImage)}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(absoluteOgImage)}">

  <link rel="icon" type="image/svg+xml" href="/assets/icons/favicon.svg">
  <link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/inter-latin.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/jetbrains-mono-latin.woff2" crossorigin>
  <link rel="stylesheet" href="/css/styles.css">

  <script type="application/ld+json">${jsonLd}</script>
  <!-- Synchronous theme initialization before first paint to prevent FOUC -->
  <script src="/js/theme-init.js"></script>
  <!-- Register shared project data & Alpine components before Alpine initializes -->
  <script src="/js/projects-data.js" defer></script>
  <script src="/js/main.js" defer></script>
  <script src="/js/alpine.min.js" defer></script>
</head>
<body
  data-page="${id}"
  x-data="portfolioApp()"
  @keydown.window="handleGlobalKeydown($event)"
  class="min-h-screen w-full overflow-x-hidden bg-zinc-50 text-zinc-900 dark:bg-[#0B0D10] dark:text-zinc-100 selection:bg-emerald-500/20 selection:text-emerald-700 dark:selection:text-emerald-300 transition-colors duration-200"
>
  <a
    href="#main-content"
    class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-emerald-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
  >
    Skip to main content
  </a>

  <div id="scroll-sentinel" class="pointer-events-none absolute top-0 h-80 w-px opacity-0" aria-hidden="true"></div>
  <div class="sr-only" aria-live="polite" aria-atomic="true" x-text="copyAnnouncement"></div>

  <!-- Mobile / Tablet Sticky Header -->
  <header class="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-zinc-50/90 backdrop-blur-md dark:border-zinc-800/80 dark:bg-[#0B0D10]/90 lg:hidden">
    <div class="flex h-16 items-center justify-between px-4 sm:px-6">
      <a href="/" class="inline-flex items-center gap-2.5 rounded-md py-1 pr-2">
        <img src="/assets/icons/favicon.svg" alt="" width="28" height="28" class="h-7 w-7 rounded-md">
        <span class="font-mono text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          shubash.me<span class="text-emerald-600 dark:text-emerald-400">_</span>
        </span>
      </a>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="openPalette($el)"
          aria-label="Open quick search"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
        </button>

        <button
          type="button"
          @click="toggleTheme()"
          :aria-pressed="darkMode.toString()"
          :aria-label="darkMode ? 'Switch to light theme' : 'Switch to dark theme'"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <svg x-show="darkMode" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
          </svg>
          <svg x-show="!darkMode" x-cloak class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
          </svg>
        </button>

        <button
          type="button"
          @click="toggleMobileMenu()"
          :aria-expanded="mobileMenuOpen.toString()"
          aria-controls="mobile-nav"
          aria-label="Toggle navigation menu"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
        >
          <svg x-show="!mobileMenuOpen" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 7.5h16.5m-16.5 9h16.5" />
          </svg>
          <svg x-show="mobileMenuOpen" x-cloak class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>

    <div
      id="mobile-nav"
      x-show="mobileMenuOpen"
      x-cloak
      x-transition:enter="transition ease-out duration-150"
      x-transition:enter-start="opacity-0 -translate-y-2"
      x-transition:enter-end="opacity-100 translate-y-0"
      x-transition:leave="transition ease-in duration-100"
      x-transition:leave-start="opacity-100 translate-y-0"
      x-transition:leave-end="opacity-0 -translate-y-2"
      class="border-t border-zinc-200 bg-zinc-50 px-4 py-4 dark:border-zinc-800 dark:bg-[#0B0D10]"
    >
      <nav aria-label="Mobile navigation" class="grid grid-cols-2 gap-1.5">
${mobileNav}
      </nav>
      <div class="mt-4 grid grid-cols-2 gap-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <a
          :href="cvViewUrl"
          href="/assets/files/my-cv.pdf"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center rounded-lg border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:text-zinc-200"
        >View CV</a>
        <a
          :href="cvDownloadUrl"
          href="/assets/files/my-cv.pdf"
          :download="config.cv.downloadFilename"
          download="Shubash-Kumar-Biswas-CV.pdf"
          class="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
        >Download CV</a>
      </div>
    </div>
  </header>

  <!-- Full-Viewport Architectural Shell -->
  <div class="w-full lg:grid lg:grid-cols-[272px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
    <!-- Persistent Desktop Left Rail -->
    <aside class="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:flex-col lg:justify-between border-r border-zinc-200/80 bg-zinc-100/60 px-6 py-7 dark:border-zinc-800/80 dark:bg-[#0D1015]">
      <div class="space-y-6">
        <div class="flex items-center justify-between">
          <a href="/" class="inline-flex items-center gap-2.5 rounded-md py-1 pr-2">
            <img src="/assets/icons/favicon.svg" alt="" width="28" height="28" class="h-7 w-7 rounded-md">
            <span class="font-mono text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              shubash.me<span class="text-emerald-600 dark:text-emerald-400">_</span>
            </span>
          </a>

          <button
            type="button"
            @click="toggleTheme()"
            :aria-pressed="darkMode.toString()"
            :aria-label="darkMode ? 'Switch to light theme' : 'Switch to dark theme'"
            class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white transition-colors"
          >
            <svg x-show="darkMode" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
            </svg>
            <svg x-show="!darkMode" x-cloak class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
            </svg>
          </button>
        </div>

        <div class="rounded-xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-[#11141A]">
          <div class="flex items-center gap-3">
            ${renderPicture("/assets/images/profile.jpg", "Shubash Kumar Biswas portrait", {
              loading: "eager",
              imgClass: "h-11 w-11 rounded-lg border border-zinc-200 object-cover object-top dark:border-zinc-800",
            })}
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-zinc-950 dark:text-white">Shubash Kumar Biswas</p>
              <p class="truncate font-mono text-[11px] text-zinc-500">Fashion &amp; Textile Designer</p>
            </div>
          </div>
          <div class="mt-3 flex items-center gap-2 border-t border-zinc-200/70 pt-2.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
            <span class="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span class="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping motion-reduce:animate-none"></span>
              <span class="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
            </span>
            <span class="truncate">BANGLADESH · CLO3D &amp; TEXTILES</span>
          </div>
        </div>

        <button
          type="button"
          @click="openPalette($el)"
          aria-label="Search projects, skills, and pages (Ctrl+K)"
          class="flex w-full items-center justify-between rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-500 hover:border-zinc-300 hover:text-zinc-800 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-200 transition-colors"
        >
          <span class="inline-flex items-center gap-2">
            <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <span>Quick Search...</span>
          </span>
          <kbd class="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">⌘K</kbd>
        </button>

        <nav aria-label="Primary navigation" class="space-y-1">
${desktopNav}
        </nav>
      </div>

      <!-- Rail Footer -->
      <div class="space-y-3 border-t border-zinc-200/80 pt-5 dark:border-zinc-800/80">
        <div class="relative" @click.outside="quickMenuOpen = false">
          <button
            type="button"
            @click="quickMenuOpen = !quickMenuOpen"
            :aria-expanded="quickMenuOpen.toString()"
            aria-haspopup="menu"
            class="flex w-full items-center justify-between rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-800 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-200 dark:hover:border-zinc-700 transition-colors"
          >
            <span>Quick Resume &amp; Links</span>
            <svg class="h-3.5 w-3.5 transition-transform duration-150" :class="quickMenuOpen ? 'rotate-180' : ''" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd" />
            </svg>
          </button>

          <div
            x-show="quickMenuOpen"
            x-cloak
            x-transition:enter="transition ease-out duration-120"
            x-transition:enter-start="opacity-0 scale-95"
            x-transition:enter-end="opacity-100 scale-100"
            x-transition:leave="transition ease-in duration-100"
            x-transition:leave-start="opacity-100 scale-100"
            x-transition:leave-end="opacity-0 scale-95"
            role="menu"
            aria-label="Resume actions"
            class="absolute bottom-full left-0 mb-2 w-full origin-bottom rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-800 dark:bg-[#11141A]"
          >
            <a
              :href="cvViewUrl"
              href="/assets/files/my-cv.pdf"
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              @click="quickMenuOpen = false"
              class="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/70"
            >
              <span>View CV in Tab</span>
              <span class="font-mono text-[10px] text-zinc-400">PDF</span>
            </a>
            <a
              :href="cvDownloadUrl"
              href="/assets/files/my-cv.pdf"
              :download="config.cv.downloadFilename"
              download="Shubash-Kumar-Biswas-CV.pdf"
              role="menuitem"
              @click="quickMenuOpen = false"
              class="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/70"
            >
              <span>Download CV</span>
              <span class="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">SAVE</span>
            </a>
            <a
              :href="config.behanceUrl"
              href="https://www.behance.net/shubash"
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              @click="quickMenuOpen = false"
              class="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/70"
            >
              <span>Behance Portfolio</span>
              <span class="font-mono text-[10px] text-zinc-400">BE</span>
            </a>
            <a
              :href="config.linkedinUrl"
              href="https://www.linkedin.com/in/designershubash/"
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              @click="quickMenuOpen = false"
              class="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/70"
            >
              <span>LinkedIn Profile</span>
              <span class="font-mono text-[10px] text-zinc-400">IN</span>
            </a>
            <a
              :href="config.portfolioExternalUrl"
              href="https://1drv.ms/b/s!ArGt9IbicJ5HiIpu4t0OjMDWZTUukQ?e=zI70Ne"
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              @click="quickMenuOpen = false"
              class="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/70"
            >
              <span>2024 Portfolio PDF</span>
              <span class="font-mono text-[10px] text-zinc-400">1DRV</span>
            </a>
            <button
              type="button"
              role="menuitem"
              @click="copyToClipboard(config.email, 'Email address'); quickMenuOpen = false"
              class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800/70"
            >
              <span>Copy Email</span>
              <span class="font-mono text-[10px] text-zinc-400">CLIP</span>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <a
            :href="cvViewUrl"
            href="/assets/files/my-cv.pdf"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
          >View CV</a>
          <a
            :href="cvDownloadUrl"
            href="/assets/files/my-cv.pdf"
            :download="config.cv.downloadFilename"
            download="Shubash-Kumar-Biswas-CV.pdf"
            class="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors"
          >Download</a>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-1 font-mono text-[11px] text-zinc-500">
          <a href="https://www.behance.net/shubash" target="_blank" rel="noopener noreferrer" class="hover:text-zinc-950 dark:hover:text-white">Behance</a>
          <a href="https://www.linkedin.com/in/designershubash/" target="_blank" rel="noopener noreferrer" class="hover:text-zinc-950 dark:hover:text-white">LinkedIn</a>
          <a href="https://www.instagram.com/_shubash_/" target="_blank" rel="noopener noreferrer" class="hover:text-zinc-950 dark:hover:text-white">Instagram</a>
          <a href="https://www.facebook.com/ShubashKrBiswas" target="_blank" rel="noopener noreferrer" class="hover:text-zinc-950 dark:hover:text-white">Facebook</a>
        </div>
      </div>
    </aside>

    <!-- Main Right Canvas -->
    <div class="min-w-0 flex flex-col">
      <main id="main-content" class="flex-1">
${content}
      </main>

      <!-- Footer -->
      <footer class="border-t border-zinc-200/80 bg-zinc-100/60 px-6 py-8 sm:px-10 xl:px-12 dark:border-zinc-800/80 dark:bg-[#090B0E]">
        <div class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p class="font-mono text-xs text-zinc-600 dark:text-zinc-400">
            &copy; 2026 Shubash Kumar Biswas · shubash.me
          </p>

          <nav aria-label="Footer navigation" class="flex flex-wrap items-center gap-4 text-xs font-medium text-zinc-600 dark:text-zinc-400">
            <a href="/" class="hover:text-zinc-950 dark:hover:text-white">Overview</a>
            <a href="/about/" class="hover:text-zinc-950 dark:hover:text-white">About</a>
            <a href="/skills/" class="hover:text-zinc-950 dark:hover:text-white">Skills</a>
            <a href="/projects/" class="hover:text-zinc-950 dark:hover:text-white">Projects</a>
            <a href="/experience/" class="hover:text-zinc-950 dark:hover:text-white">Experience</a>
            <a href="/education/" class="hover:text-zinc-950 dark:hover:text-white">Education</a>
            <a href="/cv/" class="hover:text-zinc-950 dark:hover:text-white">CV</a>
            <a href="/contact/" class="hover:text-zinc-950 dark:hover:text-white">Contact</a>
            <button
              type="button"
              @click="scrollToTop()"
              class="inline-flex items-center gap-1 font-mono text-emerald-700 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              <span>Top</span>
              <span aria-hidden="true">↑</span>
            </button>
          </nav>
        </div>
      </footer>
    </div>
  </div>

  <!-- Quick Search Command Palette Modal (Ctrl/Cmd + K) -->
  <div
    x-show="paletteOpen"
    x-cloak
    data-no-print
    role="dialog"
    aria-modal="true"
    aria-label="Quick search command palette"
    @click.self="closePalette()"
    class="fixed inset-0 z-50 flex items-start justify-center bg-zinc-950/75 px-4 pt-16 sm:pt-24 backdrop-blur-sm"
  >
    <div class="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#11141A]">
      <div class="flex items-center gap-3 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <svg class="h-4 w-4 shrink-0 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
        <input
          id="command-palette-input"
          type="search"
          x-model="paletteQuery"
          @input="paletteIndex = 0"
          placeholder="Search projects, CLO3D, textiles, pages, actions..."
          aria-label="Search portfolio"
          class="w-full bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
        >
        <button
          type="button"
          @click="closePalette()"
          class="rounded-md border border-zinc-200 px-2 py-0.5 font-mono text-[11px] text-zinc-500 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:text-white"
        >ESC</button>
      </div>

      <ul role="listbox" class="max-h-96 overflow-y-auto p-2">
        <template x-if="paletteResults.length === 0">
          <li class="px-4 py-8 text-center font-mono text-xs text-zinc-500">No matching projects, skills, or routes.</li>
        </template>

        <template x-for="(item, idx) in paletteResults" :key="item.id">
          <li>
            <button
              type="button"
              role="option"
              :aria-selected="(paletteIndex === idx).toString()"
              @mouseenter="paletteIndex = idx"
              @click="executePaletteItem(item)"
              :class="paletteIndex === idx ? 'bg-emerald-500/10 text-zinc-950 dark:text-white' : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/60'"
              class="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors"
            >
              <div class="min-w-0">
                <p class="truncate text-sm font-medium" x-text="item.title"></p>
                <p class="truncate text-xs text-zinc-500 dark:text-zinc-400" x-text="item.subtitle"></p>
              </div>
              <span class="shrink-0 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400" x-text="item.kind"></span>
            </button>
          </li>
        </template>
      </ul>

      <div class="flex items-center justify-between border-t border-zinc-200 px-4 py-2.5 font-mono text-[11px] text-zinc-500 dark:border-zinc-800">
        <span>↑↓ Navigate · ↵ Open</span>
        <span>shubash.me Quick Finder</span>
      </div>
    </div>
  </div>

  <!-- Lookbook Plate Lightbox & Zoom Modal -->
  <div
    x-show="lightboxOpen"
    x-cloak
    data-no-print
    role="dialog"
    aria-modal="true"
    :aria-label="lightboxProjectTitle ? lightboxProjectTitle + ' plate viewer' : 'Lookbook viewer'"
    @click.self="closeLightbox()"
    class="fixed inset-0 z-50 flex flex-col justify-between bg-zinc-950/95 p-4 sm:p-6 backdrop-blur-md"
  >
    <div class="flex flex-wrap items-center justify-between gap-3 text-white">
      <div class="min-w-0">
        <p class="truncate font-mono text-xs text-emerald-400" x-text="(lightboxIndex + 1) + ' / ' + lightboxItems.length + ' · ' + lightboxProjectTitle"></p>
        <p class="truncate text-sm text-zinc-300" x-text="activeLightboxItem ? activeLightboxItem.caption : ''"></p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="toggleLightboxZoom()"
          class="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-mono text-xs text-zinc-200 hover:border-emerald-500 hover:text-white transition-colors"
          x-text="lightboxZoomed ? 'Zoom 1.75x ✓' : 'Zoom 1x'"
        >Zoom 1x</button>
        <button
          id="lightbox-close-btn"
          type="button"
          @click="closeLightbox()"
          aria-label="Close plate viewer"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-zinc-500 hover:text-white"
        >✕</button>
      </div>
    </div>

    <div class="relative my-4 flex flex-1 items-center justify-center overflow-auto">
      <template x-if="lightboxItems.length > 1">
        <button
          type="button"
          @click="prevLightboxSlide()"
          aria-label="Previous plate"
          class="fixed left-4 top-1/2 z-10 -translate-y-1/2 rounded-xl border border-zinc-700 bg-zinc-900/90 px-3 py-2 font-mono text-sm text-white hover:border-emerald-500"
        >←</button>
      </template>

      <template x-if="activeLightboxItem">
        <picture @click="toggleLightboxZoom()" :class="lightboxZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'" class="flex max-h-full max-w-full items-center justify-center">
          <source :srcset="activeLightboxItem.webp || activeLightboxItem.src" type="image/webp">
          <img
            :src="activeLightboxItem.src"
            :alt="activeLightboxItem.alt"
            :class="lightboxZoomed ? 'max-h-none max-w-none w-[140vw] sm:w-[115vw]' : 'max-h-[78vh] max-w-[92vw]'"
            class="rounded-xl border border-zinc-800 object-contain shadow-2xl transition-all duration-200"
          >
        </picture>
      </template>

      <template x-if="lightboxItems.length > 1">
        <button
          type="button"
          @click="nextLightboxSlide()"
          aria-label="Next plate"
          class="fixed right-4 top-1/2 z-10 -translate-y-1/2 rounded-xl border border-zinc-700 bg-zinc-900/90 px-3 py-2 font-mono text-sm text-white hover:border-emerald-500"
        >→</button>
      </template>
    </div>

    <div class="text-center font-mono text-[11px] text-zinc-400">
      Click image or press Z to zoom · ← → to switch plates · ESC to close
    </div>
  </div>

  <!-- Floating Back-to-Top Button -->
  <button
    type="button"
    x-show="showBackToTop"
    x-cloak
    x-transition:enter="transition ease-out duration-150"
    x-transition:enter-start="opacity-0 translate-y-2"
    x-transition:enter-end="opacity-100 translate-y-0"
    x-transition:leave="transition ease-in duration-100"
    x-transition:leave-start="opacity-100 translate-y-0"
    x-transition:leave-end="opacity-0 translate-y-2"
    @click="scrollToTop()"
    aria-label="Back to top"
    class="fixed right-5 bottom-5 z-30 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white/95 text-zinc-800 shadow-lg backdrop-blur-sm hover:border-emerald-500 hover:text-emerald-600 dark:border-zinc-800 dark:bg-[#11141A]/95 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-400 transition-colors"
  >
    <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
    </svg>
  </button>
</body>
</html>
`;
}

function pageHeaderBand(indexLabel, title, subtitle, rightMeta) {
  return `        <section class="relative overflow-hidden border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div class="pointer-events-none absolute inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_90%_80%_at_70%_20%,#000_45%,transparent_100%)]" aria-hidden="true"></div>
          <div class="relative flex flex-col justify-between gap-6 px-6 py-12 sm:px-10 sm:py-14 xl:flex-row xl:items-end xl:px-12 dark:bg-[#0B0D10]/70">
            <div>
              <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">${indexLabel}</p>
              <h1 class="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl xl:text-5xl dark:text-white">${title}</h1>
              <p class="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">${subtitle}</p>
            </div>
            <div class="font-mono text-xs text-zinc-500 dark:text-zinc-400">${rightMeta}</div>
          </div>
        </section>`;
}

const PAGES = [
  {
    file: "index.html",
    id: "overview",
    title: "Shubash Kumar Biswas — Fashion & Textile Designer · Overview",
    description: "Portfolio overview of Shubash Kumar Biswas, Fashion and Textile Designer (M.Des, B.Des) specializing in CLO3D, Blender, Substance Suite, and garment craftsmanship.",
    content: `        <!-- 00 / Hero Bento Matrix -->
        <section id="hero" class="relative overflow-hidden border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div class="pointer-events-none absolute inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_90%_75%_at_60%_20%,#000_50%,transparent_100%)]" aria-hidden="true"></div>
          <div class="pointer-events-none absolute -top-24 right-1/4 h-72 w-[36rem] rounded-full bg-emerald-500/10 blur-3xl animate-subtle-pulse" aria-hidden="true"></div>

          <div class="relative grid grid-cols-1 gap-px bg-zinc-200/80 dark:bg-zinc-800/80 xl:grid-cols-12">
            <div class="bg-zinc-50/90 px-6 py-14 sm:px-10 sm:py-16 xl:col-span-8 xl:px-12 xl:py-20 dark:bg-[#0B0D10]/90">
              <div class="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 font-mono text-[11px] font-medium text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">
                <span class="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true"></span>
                <span>00 / FASHION &amp; TEXTILE DESIGNER · 3D GARMENT SPECIALIST</span>
              </div>

              <h1 class="mt-6 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl xl:text-6xl 2xl:text-[4.25rem] 2xl:leading-[1.04] dark:text-white">
                Shubash Kumar Biswas<br>
                <span class="text-zinc-500 dark:text-zinc-400">Heritage craft meets 3D fashion.</span>
              </h1>

              <p class="mt-6 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
                Master’s in Design (Fashion &amp; Textiles) from <strong class="font-semibold text-zinc-900 dark:text-zinc-100">Amity University</strong> and Bachelor’s from <strong class="font-semibold text-zinc-900 dark:text-zinc-100">LPU, Punjab</strong>. Combining garment craftsmanship and hand-weaving heritage with <strong class="font-semibold text-zinc-900 dark:text-zinc-100">CLO3D</strong>, <strong class="font-semibold text-zinc-900 dark:text-zinc-100">Blender</strong>, <strong class="font-semibold text-zinc-900 dark:text-zinc-100">Substance Suite</strong>, and <strong class="font-semibold text-zinc-900 dark:text-zinc-100">Adobe Creative Suite</strong>.
              </p>

              <div class="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="/projects/"
                  class="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white transition-colors"
                >
                  <span>Explore Projects</span>
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </a>

                <a
                  :href="cvViewUrl"
                  href="/assets/files/my-cv.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="View Shubash Kumar Biswas CV in a new browser tab"
                  class="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <span>View CV</span>
                </a>

                <a
                  :href="cvDownloadUrl"
                  href="/assets/files/my-cv.pdf"
                  :download="config.cv.downloadFilename"
                  download="Shubash-Kumar-Biswas-CV.pdf"
                  aria-label="Download Shubash Kumar Biswas CV as PDF"
                  class="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors"
                >
                  <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  <span>Download CV</span>
                </a>

                <button
                  type="button"
                  @click="copyToClipboard(config.email, 'Email address')"
                  class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 font-mono text-xs text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white transition-colors"
                >
                  <span x-text="copiedText === config.email ? 'Copied: ' + config.email : config.email">shubashkumar@live.com</span>
                </button>
              </div>

              <!-- Live Works & Social Links Strip -->
              <div class="mt-7 flex flex-wrap items-center gap-2 text-xs font-mono">
                <a href="https://turnto.tech/" target="_blank" rel="noopener noreferrer" class="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">turnto.tech ↗</a>
                <a href="https://suisuto.com/" target="_blank" rel="noopener noreferrer" class="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">suisuto.com ↗</a>
                <a href="https://scholarsjournal.net/" target="_blank" rel="noopener noreferrer" class="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300">scholarsjournal.net ↗</a>
                <a href="https://www.behance.net/shubash" target="_blank" rel="noopener noreferrer" class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Behance ↗</a>
                <a href="https://www.linkedin.com/in/designershubash/" target="_blank" rel="noopener noreferrer" class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">LinkedIn ↗</a>
                <a href="https://www.instagram.com/_shubash_/" target="_blank" rel="noopener noreferrer" class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Instagram ↗</a>
                <a href="https://www.facebook.com/ShubashKrBiswas" target="_blank" rel="noopener noreferrer" class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Facebook ↗</a>
              </div>
            </div>

            <div class="flex flex-col justify-between bg-white/90 p-6 sm:p-8 xl:col-span-4 dark:bg-[#0E1116]/95">
              <div class="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                <span>DESIGNER.PROFILE</span>
                <span class="text-emerald-600 dark:text-emerald-400">BANGLADESH · BD</span>
              </div>

              <div class="my-6 flex justify-center">
                ${renderPicture("/assets/images/profile.jpg", "Studio portrait of Shubash Kumar Biswas", {
                  loading: "eager",
                  fetchpriority: "high",
                  imgClass: "aspect-square w-full max-w-[260px] rounded-2xl border border-zinc-200 bg-white object-cover object-top dark:border-zinc-800",
                })}
              </div>

              <dl class="grid grid-cols-2 gap-3 border-t border-zinc-200 pt-4 font-mono text-xs dark:border-zinc-800">
                <div>
                  <dt class="text-[10px] uppercase text-zinc-500">Highest Degree</dt>
                  <dd class="mt-0.5 font-medium text-zinc-900 dark:text-zinc-200">M.Des · Amity Univ.</dd>
                </div>
                <div>
                  <dt class="text-[10px] uppercase text-zinc-500">Core Specialty</dt>
                  <dd class="mt-0.5 font-medium text-emerald-600 dark:text-emerald-400">CLO3D &amp; Textiles</dd>
                </div>
              </dl>
            </div>
          </div>

          <dl class="grid grid-cols-2 gap-px border-t border-zinc-200/80 bg-zinc-200/80 sm:grid-cols-4 dark:border-zinc-800/80 dark:bg-zinc-800/80">
            <div class="bg-zinc-50 px-6 py-4 sm:px-8 dark:bg-[#0B0D10]">
              <dt class="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Academic Path</dt>
              <dd class="mt-1 text-base font-semibold text-zinc-950 dark:text-white">M.Des · B.Des · Diploma</dd>
            </div>
            <div class="bg-zinc-50 px-6 py-4 sm:px-8 dark:bg-[#0B0D10]">
              <dt class="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Runway Showcase</dt>
              <dd class="mt-1 text-base font-semibold text-emerald-600 dark:text-emerald-400">Delhi Times Fashion Week</dd>
            </div>
            <div class="bg-zinc-50 px-6 py-4 sm:px-8 dark:bg-[#0B0D10]">
              <dt class="font-mono text-[11px] uppercase tracking-wider text-zinc-500">3D &amp; Creative Stack</dt>
              <dd class="mt-1 text-base font-semibold text-zinc-950 dark:text-white">CLO3D · Blender · Adobe</dd>
            </div>
            <div class="bg-zinc-50 px-6 py-4 sm:px-8 dark:bg-[#0B0D10]">
              <dt class="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Languages</dt>
              <dd class="mt-1 text-base font-semibold text-zinc-950 dark:text-white">Bengali · English · Hindi</dd>
            </div>
          </dl>
        </section>

        <!-- 01 / Executive Summary & Leadership -->
        <section class="border-b border-zinc-200/80 px-6 py-14 sm:px-10 xl:px-12 dark:border-zinc-800/80">
          <div data-reveal="hidden" class="grid gap-10 xl:grid-cols-12">
            <div class="xl:col-span-4">
              <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">01 / About &amp; Leadership</p>
              <h2 class="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
                Blending heritage textiles with modern 3D design.
              </h2>
              <dl class="mt-5 space-y-2 border-t border-zinc-200 pt-4 font-mono text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                <div class="flex justify-between gap-2">
                  <dt class="text-zinc-500">NATIONALITY</dt>
                  <dd class="text-zinc-900 dark:text-zinc-200">Bangladeshi</dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-zinc-500">DATE OF BIRTH</dt>
                  <dd class="text-zinc-900 dark:text-zinc-200">17 / 09 / 1993</dd>
                </div>
                <div class="flex justify-between gap-2">
                  <dt class="text-zinc-500">LANGUAGES</dt>
                  <dd class="text-zinc-900 dark:text-zinc-200">Bengali · English · Hindi (Speaking)</dd>
                </div>
              </dl>
              <a href="/about/" class="mt-5 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400">
                <span>Full Profile &amp; Bio</span>
                <span aria-hidden="true">→</span>
              </a>
            </div>

            <div class="xl:col-span-4 space-y-4 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-300">
              <p>
                I am a fashion and textile designer with a Master’s in Design (Fashion and Textiles) from <strong class="font-semibold text-zinc-950 dark:text-white">Amity University, Noida</strong>, and a Bachelor’s in Fashion Design from <strong class="font-semibold text-zinc-950 dark:text-white">Lovely Professional University, Punjab</strong>.
              </p>
              <p class="text-zinc-600 dark:text-zinc-400">
                My experience spans merchandiser and assistant designer trainings in garment manufacturing units and design studios across India and Bangladesh—leading teams for <strong class="font-medium text-zinc-800 dark:text-zinc-200">Delhi Times Fashion Week</strong>, documenting traditional hand-weaving, and conducting public workshops on <strong class="font-medium text-zinc-800 dark:text-zinc-200">CLO3D</strong>.
              </p>
            </div>

            <div class="xl:col-span-4 grid gap-3">
              <div class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                <div class="flex items-center justify-between font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  <span>FREELANCE 3D DESIGNER</span><span>[ORG-01]</span>
                </div>
                <p class="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">Technical digital design and garment prototyping in CLO3D for fashion technology workflows.</p>
              </div>
              <div class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                <div class="flex items-center justify-between font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  <span>TEAM LEADER OF COLLECTION</span><span>[ORG-02]</span>
                </div>
                <p class="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">Planning and executing design strategy, product vision, and final runway garment alignment.</p>
              </div>
              <div class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                <div class="flex items-center justify-between font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  <span>PUBLIC CLO3D WORKSHOPS</span><span>[ORG-03]</span>
                </div>
                <p class="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">3D garment renderings and animations for presentations, marketing, and e-commerce.</p>
              </div>
            </div>
          </div>
        </section>

        <!-- 02 / Core Competencies & Software Matrix -->
        <section class="border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div data-reveal="hidden" class="flex flex-col gap-3 border-b border-zinc-200/80 px-6 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-10 xl:px-12 dark:border-zinc-800/80">
            <div>
              <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">02 / Core Skills &amp; Software</p>
              <h2 class="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
                3D garment tools, creative suite &amp; production.
              </h2>
            </div>
            <a href="/skills/" class="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400">
              <span>Full Skills &amp; Language Breakdown</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <div data-reveal="hidden" class="grid gap-px bg-zinc-200/80 sm:grid-cols-2 xl:grid-cols-4 dark:bg-zinc-800/80">
            <div class="bg-zinc-50 p-6 sm:p-7 dark:bg-[#0B0D10]">
              <h3 class="text-sm font-semibold text-zinc-950 dark:text-white">3D &amp; Digital Fashion</h3>
              <ul class="mt-4 flex flex-wrap gap-1.5">
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">CLO 3D</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Blender</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Substance Suite</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">3D Prototyping</li>
              </ul>
            </div>
            <div class="bg-zinc-50 p-6 sm:p-7 dark:bg-[#0B0D10]">
              <h3 class="text-sm font-semibold text-zinc-950 dark:text-white">Creative Suite &amp; AI</h3>
              <ul class="mt-4 flex flex-wrap gap-1.5">
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Adobe Photoshop</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Illustrator</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">AI Tools</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Flat Sketching</li>
              </ul>
            </div>
            <div class="bg-zinc-50 p-6 sm:p-7 dark:bg-[#0B0D10]">
              <h3 class="text-sm font-semibold text-zinc-950 dark:text-white">Textile &amp; Manufacturing</h3>
              <ul class="mt-4 flex flex-wrap gap-1.5">
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Embroidery</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Hand-Weaving</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Knitting &amp; Dyeing</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Merchandising</li>
              </ul>
            </div>
            <div class="bg-zinc-50 p-6 sm:p-7 dark:bg-[#0B0D10]">
              <h3 class="text-sm font-semibold text-zinc-950 dark:text-white">Languages &amp; Office</h3>
              <ul class="mt-4 flex flex-wrap gap-1.5">
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Bengali (Native)</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">English</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Hindi (Speaking)</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">MS Office</li>
              </ul>
            </div>
          </div>
        </section>

        <!-- 03 / Featured Projects & Live Platforms -->
        <section class="border-b border-zinc-200/80 px-6 py-14 sm:px-10 xl:px-12 dark:border-zinc-800/80">
          <div data-reveal="hidden" class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">03 / Selected Work &amp; Collections</p>
              <h2 class="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-white">
                3D fashion, runway capsules &amp; live platforms.
              </h2>
            </div>
            <a href="/projects/" class="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white transition-colors">
              <span>View All ${PROJECTS.length} Projects &amp; Filter</span>
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <div data-reveal="hidden" class="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
${PROJECTS.filter((p) =>
  [
    "sukku-skullstudios",
    "ss24-streetwear-lineup",
    "kumbh-mela-confluence",
    "clouds-of-black-romance",
    "rupokar-turnto-tech",
    "sui-suto-bangladesh",
  ].includes(p.id)
)
  .map(
    (project) => `            <article class="group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-[#11141A] dark:hover:border-zinc-700">
              <a href="${escapeHtml(project.pageUrl)}" class="block overflow-hidden border-b border-zinc-200 bg-zinc-950 dark:border-zinc-800">
                ${renderPicture(project.image, project.imageAlt, {
                  thumb: true,
                  loading: "lazy",
                  imgClass: "aspect-[16/10] w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none",
                })}
              </a>
              <div class="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div class="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span class="uppercase tracking-wider text-emerald-600 dark:text-emerald-400">${escapeHtml(project.categoryLabel)}</span>
                    <span class="text-zinc-500">${escapeHtml(project.year)}</span>
                  </div>
                  <h3 class="mt-2 text-lg font-semibold text-zinc-950 dark:text-white">
                    <a href="${escapeHtml(project.pageUrl)}" class="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">${escapeHtml(project.title)}</a>
                  </h3>
                  <p class="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">${escapeHtml(project.summary)}</p>
                </div>
                <div class="mt-5 flex items-center justify-between border-t border-zinc-200 pt-3.5 text-xs font-medium dark:border-zinc-800">
                  <a href="${escapeHtml(project.pageUrl)}" class="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-600 dark:text-emerald-400">
                    <span>Open Case Study</span>
                    <span aria-hidden="true">→</span>
                  </a>
                  <a href="${escapeHtml(project.primaryUrl)}" target="_blank" rel="noopener noreferrer" class="font-mono text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
                    ${escapeHtml(project.primaryLabel)} ↗
                  </a>
                </div>
              </div>
            </article>`
  )
  .join("\n")}
          </div>
        </section>

        <!-- 04 / Work Experience & 05 / Education Snapshot -->
        <div class="grid gap-px border-b border-zinc-200/80 bg-zinc-200/80 xl:grid-cols-12 dark:border-zinc-800/80 dark:bg-zinc-800/80">
          <!-- Work Experience -->
          <section class="bg-zinc-50 p-6 sm:p-10 xl:col-span-6 xl:p-12 dark:bg-[#0B0D10]">
            <div data-reveal="hidden">
              <div class="flex items-center justify-between gap-2">
                <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">04 / Work Experience</p>
                <a href="/experience/" class="font-mono text-xs text-emerald-600 hover:underline dark:text-emerald-400">Full Details →</a>
              </div>
              <h2 class="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">Industry &amp; Studio Experience</h2>

              <ol class="mt-6 space-y-3">
                <li class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                  <div class="flex items-center justify-between gap-2">
                    <h3 class="text-sm font-semibold text-zinc-950 dark:text-white">Industrial Training · RR Design Studio</h3>
                    <span class="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">06/2022 – 07/2022</span>
                  </div>
                  <p class="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Itanagar, India — Collaborated on design techniques and a fashion-show capsule collection.</p>
                </li>
                <li class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                  <div class="flex items-center justify-between gap-2">
                    <h3 class="text-sm font-semibold text-zinc-950 dark:text-white">Design Collection · LPU (Delhi Times Fashion Week)</h3>
                    <span class="font-mono text-[11px] text-zinc-500">01/2019 – 05/2019</span>
                  </div>
                  <p class="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Punjab, India — Completed 6 ensembles and embroidery ideations for Delhi Times Fashion Week.</p>
                </li>
                <li class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                  <div class="flex items-center justify-between gap-2">
                    <h3 class="text-sm font-semibold text-zinc-950 dark:text-white">Industrial Training · Shakti Hosiery Works</h3>
                    <span class="font-mono text-[11px] text-zinc-500">05/2017 – 07/2017</span>
                  </div>
                  <p class="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Gurgaon, India — Knitting, dyeing, inspection, cutting, and production operations.</p>
                </li>
                <li class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                  <div class="flex items-center justify-between gap-2">
                    <h3 class="text-sm font-semibold text-zinc-950 dark:text-white">Craft Documentation · Akaa Creations</h3>
                    <span class="font-mono text-[11px] text-zinc-500">12/2016 – 01/2017</span>
                  </div>
                  <p class="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Itanagar, India — Traditional hand-weaving techniques documentation.</p>
                </li>
                <li class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                  <div class="flex items-center justify-between gap-2">
                    <h3 class="text-sm font-semibold text-zinc-950 dark:text-white">Industrial Training · Cotton Club BD Limited</h3>
                    <span class="font-mono text-[11px] text-zinc-500">05/2013 – 08/2013</span>
                  </div>
                  <p class="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Dhaka, Bangladesh — End-to-end garment manufacturing unit operations; plus 2018 Graduating Show Coordinator.</p>
                </li>
              </ol>
            </div>
          </section>

          <!-- Education -->
          <section class="bg-zinc-50 p-6 sm:p-10 xl:col-span-6 xl:p-12 dark:bg-[#0B0D10]">
            <div data-reveal="hidden">
              <div class="flex items-center justify-between gap-2">
                <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">05 / Education &amp; Credentials</p>
                <a href="/education/" class="font-mono text-xs text-emerald-600 hover:underline dark:text-emerald-400">Full Details →</a>
              </div>
              <h2 class="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">Academic Background</h2>

              <div class="mt-6 space-y-3">
                <div class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                  <div class="flex items-center justify-between font-mono text-xs">
                    <span class="text-emerald-600 dark:text-emerald-400">2021 – 2023</span>
                    <span class="text-zinc-500">CGPA 7.21</span>
                  </div>
                  <h3 class="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">Masters in Design (Fashion and Textiles)</h3>
                  <p class="text-xs text-zinc-600 dark:text-zinc-400">Amity University, Noida · India</p>
                </div>

                <div class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                  <div class="flex items-center justify-between font-mono text-xs">
                    <span class="text-zinc-500">2016 – 2019</span>
                    <span class="text-zinc-500">CGPA 6.99</span>
                  </div>
                  <h3 class="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">Bachelors in Design</h3>
                  <p class="text-xs text-zinc-600 dark:text-zinc-400">Lovely Professional University · Punjab, India</p>
                </div>

                <div class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                  <div class="flex items-center justify-between font-mono text-xs">
                    <span class="text-zinc-500">2009 – 2013</span>
                    <span class="text-zinc-500">CGPA 3.28</span>
                  </div>
                  <h3 class="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">Diploma in Textile</h3>
                  <p class="text-xs text-zinc-600 dark:text-zinc-400">City Polytechnic Institute · Khulna, Bangladesh</p>
                </div>

                <div class="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#11141A]">
                  <div class="flex items-center justify-between font-mono text-xs">
                    <span class="text-zinc-500">2008 – 2009</span>
                    <span class="text-zinc-500">GPA 3.56</span>
                  </div>
                  <h3 class="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">Secondary School Certificate · Maheshpur High School</h3>
                  <p class="text-xs text-zinc-600 dark:text-zinc-400">Languages: Bengali (Mother tongue) · English · Hindi (Speaking)</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <!-- 06 / CV & 07 / Direct Recruitment Contact Band -->
        <section class="bg-zinc-100/70 px-6 py-14 sm:px-10 xl:px-12 dark:bg-[#0E1116]">
          <div data-reveal="hidden" class="grid gap-8 xl:grid-cols-12">
            <!-- CV Card -->
            <div class="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 xl:col-span-6 dark:border-zinc-800 dark:bg-[#11141A]">
              <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">06 / Curriculum Vitae</p>
              <h2 class="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">View or download my CV.</h2>
              <p class="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Complete academic and industry summary in PDF format—ready for instant browser preview or offline recruitment review.
              </p>

              <div class="mt-6 flex flex-wrap gap-3">
                <a
                  :href="cvViewUrl"
                  href="/assets/files/my-cv.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <span>View CV ↗</span>
                </a>
                <a
                  :href="cvDownloadUrl"
                  href="/assets/files/my-cv.pdf"
                  :download="config.cv.downloadFilename"
                  download="Shubash-Kumar-Biswas-CV.pdf"
                  class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors"
                >
                  <span>Download CV (.PDF)</span>
                </a>
                <a
                  href="/cv/"
                  class="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 px-4 py-2.5 font-mono text-xs text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
                >
                  <span>Inline Viewer →</span>
                </a>
              </div>
            </div>

            <!-- Direct Recruitment Contact Card -->
            <div class="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 xl:col-span-6 dark:border-zinc-800 dark:bg-[#11141A]">
              <div class="flex items-center justify-between gap-2">
                <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">07 / Direct Contact</p>
                <a href="/contact/" class="font-mono text-xs text-emerald-600 hover:underline dark:text-emerald-400">All Channels →</a>
              </div>
              <h2 class="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">Ready to connect.</h2>

              <dl class="mt-5 grid gap-3 sm:grid-cols-2 font-mono text-xs">
                <div class="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <dt class="text-[10px] uppercase text-zinc-500">Email</dt>
                  <dd class="mt-1">
                    <a href="mailto:shubashkumar@live.com" class="text-zinc-900 hover:text-emerald-600 dark:text-zinc-200 dark:hover:text-emerald-400">shubashkumar@live.com</a>
                  </dd>
                </div>
                <div class="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <dt class="text-[10px] uppercase text-zinc-500">Phone / WhatsApp</dt>
                  <dd class="mt-1">
                    <a href="https://wa.me/8801308058580" target="_blank" rel="noopener noreferrer" class="text-emerald-600 hover:underline dark:text-emerald-400">(+880) 1308058580 ↗</a>
                  </dd>
                </div>
                <div class="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <dt class="text-[10px] uppercase text-zinc-500">LinkedIn &amp; Behance</dt>
                  <dd class="mt-1 flex gap-3">
                    <a href="https://www.linkedin.com/in/designershubash/" target="_blank" rel="noopener noreferrer" class="text-zinc-900 hover:text-emerald-600 dark:text-zinc-200">LinkedIn ↗</a>
                    <a href="https://www.behance.net/shubash" target="_blank" rel="noopener noreferrer" class="text-zinc-900 hover:text-emerald-600 dark:text-zinc-200">Behance ↗</a>
                  </dd>
                </div>
                <div class="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  <dt class="text-[10px] uppercase text-zinc-500">Location</dt>
                  <dd class="mt-1 text-zinc-900 dark:text-zinc-200">Jhenaidah, Bangladesh</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>`,
  },
  {
    file: "about/index.html",
    id: "about",
    title: "About Myself — Shubash Kumar Biswas",
    description: "Biography, personal details, organisational leadership, volunteering, and hobbies of Shubash Kumar Biswas.",
    content: `${pageHeaderBand(
      "01 / About Myself",
      "Blending heritage textiles with modern 3D design.",
      "Fashion and textile designer combining traditional hand-weaving knowledge and garment unit training with contemporary digital prototyping in CLO3D and Adobe Creative Suite.",
      "NATIONALITY: BANGLADESHI · DOB: 17/09/1993"
    )}

        <section class="border-b border-zinc-200/80 px-6 py-14 sm:px-10 xl:px-12 dark:border-zinc-800/80">
          <div class="grid gap-10 xl:grid-cols-12">
            <div class="xl:col-span-7 space-y-5 text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
              <p>
                I am a fashion and textile designer with a Master’s in Design (Fashion and Textiles) from <strong class="font-semibold text-zinc-950 dark:text-white">Amity University, Noida</strong>, and a Bachelor’s in Fashion Design from <strong class="font-semibold text-zinc-950 dark:text-white">Lovely Professional University, Punjab</strong>. With a strong foundation in garment design and textile craftsmanship, I combine creativity with digital expertise in tools like CLO3D and Adobe Creative Suite.
              </p>
              <p class="text-zinc-600 dark:text-zinc-400">
                My professional experiences include internships as a merchandiser and assistant designer at garment manufacturing units and design studios in India and Bangladesh.
              </p>
              <p class="text-zinc-600 dark:text-zinc-400">
                I have successfully led design teams, created ensembles for fashion shows like Delhi Times Fashion Week, and conducted public workshops on CLO3D, showcasing my commitment to innovation in fashion technology. My interests in teaching, traveling, and exploring traditional crafts fuel a holistic approach to the fashion industry, blending heritage techniques with modern digital design.
              </p>
            </div>

            <div class="xl:col-span-5">
              <div class="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#11141A]">
                <h2 class="font-mono text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Personal Profile</h2>
                <dl class="mt-4 space-y-3 text-sm">
                  <div class="flex justify-between gap-4 border-b border-zinc-200/70 pb-2.5 dark:border-zinc-800">
                    <dt class="text-zinc-500">Full Name</dt>
                    <dd class="font-medium text-zinc-950 dark:text-white">Shubash Kumar Biswas</dd>
                  </div>
                  <div class="flex justify-between gap-4 border-b border-zinc-200/70 pb-2.5 dark:border-zinc-800">
                    <dt class="text-zinc-500">Nationality</dt>
                    <dd class="font-medium text-zinc-950 dark:text-white">Bangladeshi</dd>
                  </div>
                  <div class="flex justify-between gap-4 border-b border-zinc-200/70 pb-2.5 dark:border-zinc-800">
                    <dt class="text-zinc-500">Date of Birth</dt>
                    <dd class="font-mono text-zinc-950 dark:text-white">17/09/1993</dd>
                  </div>
                  <div class="flex justify-between gap-4 border-b border-zinc-200/70 pb-2.5 dark:border-zinc-800">
                    <dt class="text-zinc-500">Home Base</dt>
                    <dd class="text-right text-zinc-950 dark:text-white">Mahespur, 7340 Jhenaidah, Bangladesh</dd>
                  </div>
                  <div class="flex justify-between gap-4">
                    <dt class="text-zinc-500">Hobbies &amp; Interests</dt>
                    <dd class="text-right text-zinc-950 dark:text-white">Cooking · Travelling · Teaching · Reading</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        <!-- Organisational Skills & Leadership -->
        <section class="border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div class="border-b border-zinc-200/80 px-6 py-7 sm:px-10 xl:px-12 dark:border-zinc-800/80">
            <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Organisational Skills</p>
            <h2 class="mt-1.5 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">Leadership, Freelance &amp; Workshops</h2>
          </div>

          <div class="grid gap-px bg-zinc-200/80 xl:grid-cols-3 dark:bg-zinc-800/80">
            <div class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <span class="font-mono text-xs text-emerald-600 dark:text-emerald-400">[ORG-01]</span>
              <h3 class="mt-3 text-lg font-semibold text-zinc-950 dark:text-white">Freelance 3D Fashion Designer</h3>
              <p class="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Enhanced technical design skills with CLO3D, preparing for a career in fashion technology, digital design, and garment prototyping within the fashion industry.
              </p>
            </div>

            <div class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <span class="font-mono text-xs text-emerald-600 dark:text-emerald-400">[ORG-02]</span>
              <h3 class="mt-3 text-lg font-semibold text-zinc-950 dark:text-white">Team Leader of Design Collection</h3>
              <p class="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Leading the Design Team for planning and executing the design strategy for a product, including defining the product vision, communicating, and ensuring the team’s work meets the final design.
              </p>
            </div>

            <div class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <span class="font-mono text-xs text-emerald-600 dark:text-emerald-400">[ORG-03]</span>
              <h3 class="mt-3 text-lg font-semibold text-zinc-950 dark:text-white">Public Workshop on CLO3D</h3>
              <p class="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Conducted public workshops and created visually compelling 3D renderings and animations for presentations, marketing, and e-commerce purposes.
              </p>
            </div>
          </div>
        </section>`,
  },
  {
    file: "skills/index.html",
    id: "skills",
    title: "Skills & Tools — Shubash Kumar Biswas",
    description: "Digital skills (CLO3D, Blender, Substance Suite, Adobe Creative Suite), textile production competencies, and multilingual communication (Bengali, English, Hindi).",
    content: `${pageHeaderBand(
      "02 / Skills & Tools",
      "3D garment technology, creative suite & textile craft.",
      "Technical proficiency across 3D fashion prototyping, surface material authoring, visual communication, garment manufacturing units, and multilingual collaboration.",
      "CLO3D · BLENDER · ADOBE · TEXTILES"
    )}

        <section class="border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div class="grid gap-px bg-zinc-200/80 sm:grid-cols-2 xl:grid-cols-4 dark:bg-zinc-800/80">
            <div class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between">
                <h2 class="text-base font-semibold text-zinc-950 dark:text-white">3D &amp; Digital Fashion</h2>
                <span class="font-mono text-xs text-emerald-600 dark:text-emerald-400">[01]</span>
              </div>
              <p class="mt-1 text-xs text-zinc-500">Garment Prototyping &amp; Simulation</p>
              <ul class="mt-5 flex flex-wrap gap-2">
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">CLO 3D</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Blender</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Substance Suite</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">3D Renderings</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">3D Animations</li>
              </ul>
            </div>

            <div class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between">
                <h2 class="text-base font-semibold text-zinc-950 dark:text-white">Creative Suite &amp; AI</h2>
                <span class="font-mono text-xs text-emerald-600 dark:text-emerald-400">[02]</span>
              </div>
              <p class="mt-1 text-xs text-zinc-500">Illustration, Editing &amp; Ideation</p>
              <ul class="mt-5 flex flex-wrap gap-2">
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Adobe Photoshop</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Adobe Illustrator</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">AI Tools</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Capsule Ideation</li>
              </ul>
            </div>

            <div class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between">
                <h2 class="text-base font-semibold text-zinc-950 dark:text-white">Textile &amp; Production</h2>
                <span class="font-mono text-xs text-emerald-600 dark:text-emerald-400">[03]</span>
              </div>
              <p class="mt-1 text-xs text-zinc-500">Factory Units &amp; Craftsmanship</p>
              <ul class="mt-5 flex flex-wrap gap-2">
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Embroidery</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Hand-Weaving</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Knitting &amp; Dyeing</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Inspection &amp; Cutting</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Merchandising</li>
              </ul>
            </div>

            <div class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between">
                <h2 class="text-base font-semibold text-zinc-950 dark:text-white">Office &amp; Productivity</h2>
                <span class="font-mono text-xs text-emerald-600 dark:text-emerald-400">[04]</span>
              </div>
              <p class="mt-1 text-xs text-zinc-500">Specifications &amp; Presentations</p>
              <ul class="mt-5 flex flex-wrap gap-2">
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Microsoft Word</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Microsoft Excel</li>
                <li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">Microsoft PowerPoint</li>
              </ul>
            </div>
          </div>
        </section>

        <!-- Language Skills -->
        <section class="px-6 py-14 sm:px-10 xl:px-12">
          <div class="grid gap-8 xl:grid-cols-12">
            <div class="xl:col-span-4">
              <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Language Skills</p>
              <h2 class="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">Bengali, English &amp; Hindi</h2>
              <p class="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
                Multilingual communication across design studios, academic institutions, and garment manufacturing units in Bangladesh and India.
              </p>
            </div>

            <div class="xl:col-span-8 grid gap-4 sm:grid-cols-3">
              <div class="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#11141A]">
                <span class="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-700 dark:text-emerald-400">MOTHER TONGUE</span>
                <h3 class="mt-4 text-lg font-semibold text-zinc-950 dark:text-white">Bengali</h3>
                <p class="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">Native fluency in reading, writing, and speaking.</p>
              </div>

              <div class="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#11141A]">
                <span class="rounded-md border border-zinc-300 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">PROFESSIONAL</span>
                <h3 class="mt-4 text-lg font-semibold text-zinc-950 dark:text-white">English</h3>
                <p class="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">Academic and studio communication across design and production teams.</p>
              </div>

              <div class="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#11141A]">
                <span class="rounded-md border border-zinc-300 bg-zinc-50 px-2.5 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">SPEAKING</span>
                <h3 class="mt-4 text-lg font-semibold text-zinc-950 dark:text-white">Hindi</h3>
                <p class="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">Conversational speaking proficiency from academic and studio work in India.</p>
              </div>
            </div>
          </div>
        </section>`,
  },
  {
    file: "projects/index.html",
    id: "projects",
    title: "Projects & Collections — Shubash Kumar Biswas",
    description: "2024 Design Portfolio, Delhi Times Fashion Week 6-ensemble collection, CLO3D public workshops, and traditional hand-weaving craft documentation.",
    content: `${pageHeaderBand(
      "03 / Works, Projects &amp; Collections",
      "Live platforms, 3D fashion &amp; runway work.",
      "Explore my live digital works (turnto.tech, suisuto.com, scholarsjournal.net) alongside Behance 3D fashion showcases, CLO3D workshops, and Delhi Times Fashion Week ensembles.",
      "TURNTO.TECH · SUISUTO · SCHOLARSJOURNAL · BEHANCE"
    )}

        <section
          id="projects"
          x-data="projectShowcase()"
          @keydown.escape.window="if (activeProject) closeModal()"
          class="px-6 py-12 sm:px-10 xl:px-12"
        >
          <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <p class="font-mono text-xs text-zinc-500">
              SHOWING <strong class="text-zinc-900 dark:text-zinc-100" x-text="filteredProjects.length">9</strong> FEATURED WORKS
            </p>

            <div role="group" aria-label="Filter projects by category" class="inline-flex flex-wrap gap-1.5 rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-[#11141A]">
              <template x-for="cat in categories" :key="cat.id">
                <button
                  type="button"
                  @click="setCategory(cat.id)"
                  :aria-pressed="(selectedCategory === cat.id).toString()"
                  :class="selectedCategory === cat.id
                    ? 'bg-zinc-900 text-white dark:bg-emerald-500 dark:text-zinc-950 font-semibold'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'"
                  class="rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors"
                  x-text="cat.label"
                ></button>
              </template>
            </div>
          </div>

          <div class="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            <template x-for="(project, index) in filteredProjects" :key="project.id">
              <article
                :class="(index === 0 && (filteredProjects.length === 1 || filteredProjects.length >= 3))
                  ? 'md:col-span-2 xl:col-span-3 xl:grid xl:grid-cols-12'
                  : 'flex flex-col'"
                class="group overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-all duration-200 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-[#11141A] dark:hover:border-zinc-700"
              >
                <a
                  :href="project.pageUrl"
                  :class="(index === 0 && (filteredProjects.length === 1 || filteredProjects.length >= 3))
                    ? 'xl:col-span-7 border-b xl:border-b-0 xl:border-r'
                    : 'border-b'"
                  class="block overflow-hidden border-zinc-200 bg-zinc-950 dark:border-zinc-800"
                >
                  <picture>
                    <source :srcset="project.thumbWebp || project.webp || project.image" type="image/webp">
                    <img
                      :src="project.image"
                      :alt="project.imageAlt"
                      :width="project.thumbWidth || 720"
                      :height="project.thumbHeight || 450"
                      loading="lazy"
                      decoding="async"
                      class="h-full w-full aspect-[16/10] object-cover object-top transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transform-none"
                    >
                  </picture>
                </a>

                <div
                  :class="(index === 0 && (filteredProjects.length === 1 || filteredProjects.length >= 3))
                    ? 'xl:col-span-5 xl:p-8'
                    : ''"
                  class="flex flex-1 flex-col justify-between p-6"
                >
                  <div>
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-mono text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400" x-text="project.categoryLabel"></span>
                      <span class="font-mono text-xs text-zinc-500" x-text="project.year"></span>
                    </div>

                    <h2 class="mt-2 text-xl font-semibold text-zinc-950 dark:text-white">
                      <a :href="project.pageUrl" class="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors" x-text="project.title"></a>
                    </h2>
                    <p class="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400" x-text="project.summary"></p>

                    <p class="mt-4 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300" x-text="project.metrics"></p>

                    <ul class="mt-4 flex flex-wrap gap-1.5">
                      <template x-for="tech in project.stack" :key="tech">
                        <li class="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300" x-text="tech"></li>
                      </template>
                    </ul>
                  </div>

                  <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                    <div class="flex items-center gap-4 text-xs font-medium">
                      <a
                        :href="project.pageUrl"
                        class="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors"
                      >
                        <span>Open Project Page</span>
                        <span aria-hidden="true">→</span>
                      </a>
                      <a
                        :href="project.primaryUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-flex items-center gap-1 text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
                      >
                        <span x-text="project.primaryLabel">External</span>
                        <span aria-hidden="true">↗</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      @click="openModal(project, $el)"
                      class="rounded-md border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Quick View
                    </button>
                  </div>
                </div>
              </article>
            </template>
          </div>

          <!-- Accessible Project Details Modal -->
          <div
            x-show="activeProject !== null"
            x-cloak
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            class="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div @click="closeModal()" class="fixed inset-0 bg-zinc-950/75 backdrop-blur-xs" aria-hidden="true"></div>
            <div
              x-show="activeProject !== null"
              x-transition:enter="transition ease-out duration-150"
              x-transition:enter-start="opacity-0 scale-95"
              x-transition:enter-end="opacity-100 scale-100"
              class="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#11141A]"
            >
              <div class="flex items-start justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
                <div>
                  <p class="font-mono text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400" x-text="activeProject?.categoryLabel + ' · ' + activeProject?.year"></p>
                  <h3 id="project-modal-title" class="mt-1 text-xl font-semibold text-zinc-950 dark:text-white" x-text="activeProject?.title"></h3>
                </div>
                <button
                  id="project-modal-close"
                  type="button"
                  @click="closeModal()"
                  aria-label="Close project details"
                  class="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
                >
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div class="space-y-5 p-6">
                <div>
                  <h4 class="font-mono text-xs uppercase tracking-wider text-zinc-500">Process &amp; Approach</h4>
                  <p class="mt-2 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300" x-text="activeProject?.architecture"></p>
                </div>

                <div>
                  <h4 class="font-mono text-xs uppercase tracking-wider text-zinc-500">Key Highlights</h4>
                  <ul class="mt-2 space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
                    <template x-for="item in (activeProject?.highlights || [])" :key="item">
                      <li class="flex items-start gap-2">
                        <span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true"></span>
                        <span x-text="item"></span>
                      </li>
                    </template>
                  </ul>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                  <span class="font-mono text-xs text-emerald-600 dark:text-emerald-400" x-text="activeProject?.metrics"></span>
                  <div class="flex items-center gap-3">
                    <a
                      :href="activeProject?.secondaryUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      x-text="(activeProject?.secondaryLabel || 'Link') + ' ↗'"
                    ></a>
                    <a
                      :href="activeProject?.primaryUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
                      x-text="(activeProject?.primaryLabel || 'Open') + ' ↗'"
                    ></a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>`,
  },
  {
    file: "experience/index.html",
    id: "experience",
    title: "Work Experience & Volunteering — Shubash Kumar Biswas",
    description: "Work experience across garment manufacturing units and design studios in India and Bangladesh, plus volunteering history.",
    content: `${pageHeaderBand(
      "04 / Work Experience & Volunteering",
      "Studios, fashion weeks & garment manufacturing.",
      "Hands-on experience across design studios, fashion-week collections, traditional hand-weaving documentation, and full-cycle garment manufacturing units in India and Bangladesh.",
      "2013 – 2022 · 5 TRAININGS · 2 EVENTS"
    )}

        <section class="border-b border-zinc-200/80 dark:border-zinc-800/80">
          <ol class="grid gap-px bg-zinc-200/80 md:grid-cols-2 xl:grid-cols-3 dark:bg-zinc-800/80">
            <li class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between gap-2">
                <span class="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">06/2022 – 07/2022</span>
                <span class="font-mono text-xs text-zinc-500">Itanagar, India</span>
              </div>
              <h2 class="mt-4 text-lg font-semibold text-zinc-950 dark:text-white">Industrial Training</h2>
              <p class="text-sm font-medium text-emerald-700 dark:text-emerald-400">RR Design Studio, Itanagar</p>
              <p class="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Learned various techniques to design and worked with co-workers to make a design capsule for a fashion show.
              </p>
            </li>

            <li class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between gap-2">
                <span class="rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-400">01/2019 – 05/2019</span>
                <span class="font-mono text-xs text-zinc-500">Punjab, India</span>
              </div>
              <h2 class="mt-4 text-lg font-semibold text-zinc-950 dark:text-white">Design Collection</h2>
              <p class="text-sm font-medium text-emerald-700 dark:text-emerald-400">Lovely Professional University (LPU)</p>
              <p class="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Learned various embroidery functions, designs, and new ideations, and completed 6 ensembles for the Delhi Times Fashion Week.
              </p>
            </li>

            <li class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between gap-2">
                <span class="rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-400">05/2017 – 07/2017</span>
                <span class="font-mono text-xs text-zinc-500">Gurgaon, India</span>
              </div>
              <h2 class="mt-4 text-lg font-semibold text-zinc-950 dark:text-white">Industrial Training</h2>
              <p class="text-sm font-medium text-emerald-700 dark:text-emerald-400">Shakti Hosiery Works</p>
              <p class="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Learned about the functions of all manufacturing departments like knitting, dyeing, inspection, cutting, and production.
              </p>
            </li>

            <li class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between gap-2">
                <span class="rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-400">12/2016 – 01/2017</span>
                <span class="font-mono text-xs text-zinc-500">Itanagar, India</span>
              </div>
              <h2 class="mt-4 text-lg font-semibold text-zinc-950 dark:text-white">Craft Documentation</h2>
              <p class="text-sm font-medium text-emerald-700 dark:text-emerald-400">Akaa Creations</p>
              <p class="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Gained knowledge of techniques of hand-weaving in the traditional clothes industry.
              </p>
            </li>

            <li class="bg-zinc-50 p-6 sm:p-8 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between gap-2">
                <span class="rounded-md border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-400">05/2013 – 08/2013</span>
                <span class="font-mono text-xs text-zinc-500">Dhaka, Bangladesh</span>
              </div>
              <h2 class="mt-4 text-lg font-semibold text-zinc-950 dark:text-white">Industrial Training</h2>
              <p class="text-sm font-medium text-emerald-700 dark:text-emerald-400">Cotton Club BD Limited</p>
              <p class="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                Learned about the various functions of all the departments of the manufacturing unit by working with the workforce.
              </p>
            </li>

            <li class="bg-zinc-100/70 p-6 sm:p-8 dark:bg-[#0E1116]">
              <div class="flex items-center justify-between gap-2">
                <span class="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">VOLUNTEERING</span>
                <span class="font-mono text-xs text-zinc-500">Punjab, India</span>
              </div>
              <h2 class="mt-4 text-lg font-semibold text-zinc-950 dark:text-white">Academic &amp; Runway Events</h2>
              <ul class="mt-4 space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
                <li class="border-b border-zinc-200/80 pb-2.5 dark:border-zinc-800">
                  <p class="font-medium text-zinc-900 dark:text-zinc-200">Coordinator — Annual Graduating Show</p>
                  <p class="font-mono text-xs text-zinc-500">2018 · Punjab, India</p>
                </li>
                <li>
                  <p class="font-medium text-zinc-900 dark:text-zinc-200">Participant — Design Workshop</p>
                  <p class="font-mono text-xs text-zinc-500">2017 · Punjab, India</p>
                </li>
              </ul>
            </li>
          </ol>
        </section>`,
  },
  {
    file: "education/index.html",
    id: "education",
    title: "Education & Training — Shubash Kumar Biswas",
    description: "Academic degrees and diplomas across Amity University, Lovely Professional University, City Polytechnic Institute, and Maheshpur High School.",
    content: `${pageHeaderBand(
      "05 / Education & Training",
      "Academic degrees & textile credentials.",
      "Formal academic foundation spanning Secondary School, Textile Engineering Diploma, Bachelor’s in Design, and Master’s in Fashion and Textiles.",
      "2008 – 2023 · INDIA & BANGLADESH"
    )}

        <section class="border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div class="grid gap-px bg-zinc-200/80 md:grid-cols-2 dark:bg-zinc-800/80">
            <article class="bg-zinc-50 p-6 sm:p-10 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between font-mono text-xs">
                <span class="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-700 dark:text-emerald-400">2021 – 2023</span>
                <span class="text-zinc-500">CGPA: 7.21</span>
              </div>
              <h2 class="mt-4 text-xl font-semibold text-zinc-950 dark:text-white">Masters in Design (Fashion and Textiles)</h2>
              <p class="mt-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">Amity University, Noida · India</p>
              <a href="https://www.amity.edu/" target="_blank" rel="noopener noreferrer" class="mt-4 inline-flex items-center gap-1 font-mono text-xs text-zinc-600 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400">
                <span>https://www.amity.edu/ ↗</span>
              </a>
            </article>

            <article class="bg-zinc-50 p-6 sm:p-10 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between font-mono text-xs">
                <span class="rounded-md border border-zinc-300 bg-white px-2.5 py-0.5 text-zinc-600 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-400">2016 – 2019</span>
                <span class="text-zinc-500">CGPA: 6.99</span>
              </div>
              <h2 class="mt-4 text-xl font-semibold text-zinc-950 dark:text-white">Bachelors in Design</h2>
              <p class="mt-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">Lovely Professional University · Punjab, India</p>
              <a href="https://www.lpu.in/" target="_blank" rel="noopener noreferrer" class="mt-4 inline-flex items-center gap-1 font-mono text-xs text-zinc-600 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-400">
                <span>https://www.lpu.in/ ↗</span>
              </a>
            </article>

            <article class="bg-zinc-50 p-6 sm:p-10 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between font-mono text-xs">
                <span class="rounded-md border border-zinc-300 bg-white px-2.5 py-0.5 text-zinc-600 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-400">2009 – 2013</span>
                <span class="text-zinc-500">CGPA: 3.28</span>
              </div>
              <h2 class="mt-4 text-xl font-semibold text-zinc-950 dark:text-white">Diploma in Textile</h2>
              <p class="mt-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">City Polytechnic Institute · Khulna, Bangladesh</p>
              <p class="mt-4 font-mono text-xs text-zinc-500">Foundational textile engineering &amp; garment unit training</p>
            </article>

            <article class="bg-zinc-50 p-6 sm:p-10 dark:bg-[#0B0D10]">
              <div class="flex items-center justify-between font-mono text-xs">
                <span class="rounded-md border border-zinc-300 bg-white px-2.5 py-0.5 text-zinc-600 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-400">2008 – 2009</span>
                <span class="text-zinc-500">GPA: 3.56</span>
              </div>
              <h2 class="mt-4 text-xl font-semibold text-zinc-950 dark:text-white">Secondary School Certificate</h2>
              <p class="mt-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">Maheshpur High School · Maheshpur, Bangladesh</p>
              <p class="mt-4 font-mono text-xs text-zinc-500">Secondary academic qualification</p>
            </article>
          </div>
        </section>`,
  },
  {
    file: "cv/index.html",
    id: "cv",
    title: "CV / Resume — Shubash Kumar Biswas",
    description: "View or download the PDF CV of Shubash Kumar Biswas, Fashion and Textile Designer.",
    content: `${pageHeaderBand(
      "06 / Curriculum Vitae",
      "View or download my full resume.",
      "Inspect the embedded PDF resume below, open it in a dedicated browser tab, or download a copy directly for offline review.",
      "FORMAT: PDF · INLINE &amp; DOWNLOAD"
    )}

        <section class="px-6 py-12 sm:px-10 xl:px-12">
          <div class="grid gap-8 xl:grid-cols-12">
            <!-- Controls & Metadata -->
            <div class="xl:col-span-4 space-y-6">
              <div class="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-[#11141A]">
                <h2 class="font-mono text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Resume Actions</h2>
                <p class="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  Includes full academic credentials, India &amp; Bangladesh industry trainings, CLO3D skills, and contact channels.
                </p>

                <dl class="mt-5 space-y-3 border-t border-zinc-200 pt-4 font-mono text-xs dark:border-zinc-800">
                  <div class="flex justify-between gap-2">
                    <dt class="text-zinc-500">FILENAME</dt>
                    <dd class="truncate font-semibold text-zinc-900 dark:text-zinc-100" x-text="config.cv.downloadFilename">Shubash-Kumar-Biswas-CV.pdf</dd>
                  </div>
                  <div class="flex justify-between gap-2">
                    <dt class="text-zinc-500">SOURCE PATH</dt>
                    <dd class="text-zinc-700 dark:text-zinc-300" x-text="config.cv.path">assets/files/my-cv.pdf</dd>
                  </div>
                </dl>

                <div class="mt-6 flex flex-col gap-3">
                  <a
                    :href="cvViewUrl"
                    href="/assets/files/my-cv.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-sm font-semibold text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <span>View CV in New Tab ↗</span>
                  </a>

                  <a
                    :href="cvDownloadUrl"
                    href="/assets/files/my-cv.pdf"
                    :download="config.cv.downloadFilename"
                    download="Shubash-Kumar-Biswas-CV.pdf"
                    class="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors"
                  >
                    <span>Download CV (.PDF)</span>
                  </a>

                  <button
                    type="button"
                    data-no-print
                    @click="printCurrentPage()"
                    class="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <span>Print / Save A4 View</span>
                  </button>

                  <a
                    href="https://drive.google.com/file/d/1u7UeZoAM3VdZY3-KqqwjEyEtvp03WvXS/view?usp=drive_link"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 font-mono text-xs text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <span>Open M.Des Portfolio PDF (Drive) ↗</span>
                  </a>

                  <a
                    href="https://www.behance.net/shubash"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 font-mono text-xs text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <span>View Behance Portfolio ↗</span>
                  </a>

                  <a
                    href="https://1drv.ms/b/s!ArGt9IbicJ5HiIpu4t0OjMDWZTUukQ?e=zI70Ne"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 font-mono text-xs text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <span>Open 2024 Design Portfolio (OneDrive) ↗</span>
                  </a>
                </div>
              </div>
            </div>

            <!-- Embedded Inline PDF Viewer -->
            <div class="xl:col-span-8">
              <div class="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#11141A]">
                <div class="flex items-center justify-between border-b border-zinc-200 px-5 py-3 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                  <span>INLINE PREVIEW · assets/files/my-cv.pdf</span>
                  <a href="/assets/files/my-cv.pdf" target="_blank" rel="noopener noreferrer" class="text-emerald-600 hover:underline dark:text-emerald-400">Open Fullscreen ↗</a>
                </div>
                <iframe
                  src="/assets/files/my-cv.pdf"
                  title="Shubash Kumar Biswas CV PDF"
                  class="h-[720px] w-full bg-zinc-100 dark:bg-zinc-950"
                ></iframe>
              </div>
            </div>
          </div>
        </section>`,
  },
  {
    file: "contact/index.html",
    id: "contact",
    title: "Contact — Shubash Kumar Biswas",
    description: "Contact information for Shubash Kumar Biswas: email, phone, WhatsApp, Facebook, website, OneDrive portfolio, and address.",
    content: `${pageHeaderBand(
      "07 / Contact",
      "Direct channels & availability.",
      "Reach out directly for fashion & textile design opportunities, CLO3D 3D garment prototyping, collection leadership, or workshops.",
      "JHENAIDAH, BANGLADESH · +880 1308058580"
    )}

        <section class="px-6 py-14 sm:px-10 xl:px-12">
          <div class="grid gap-10 xl:grid-cols-12">
            <div class="xl:col-span-5 space-y-6">
              <h2 class="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                Let’s collaborate on fashion, textiles &amp; 3D prototyping.
              </h2>
              <p class="text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
                Use email, phone, or WhatsApp for direct communication—no contact forms or third-party tracking scripts.
              </p>

              <div class="flex flex-wrap items-center gap-3">
                <a
                  :href="'mailto:' + config.email"
                  href="mailto:shubashkumar@live.com"
                  class="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white transition-colors"
                >
                  <span>Email Shubash</span>
                </a>

                <button
                  type="button"
                  @click="copyToClipboard(config.email, 'Email address')"
                  class="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 font-mono text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                >
                  <span x-text="copiedText === config.email ? 'Copied ✓' : 'Copy ' + config.email">Copy shubashkumar@live.com</span>
                </button>
              </div>
            </div>

            <dl class="xl:col-span-7 grid gap-px overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-200 sm:grid-cols-2 lg:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-800">
              <div class="bg-white p-6 dark:bg-[#11141A]">
                <dt class="font-mono text-[11px] uppercase text-zinc-500">Email</dt>
                <dd class="mt-2">
                  <a :href="'mailto:' + config.email" href="mailto:shubashkumar@live.com" class="font-mono text-xs text-zinc-900 hover:text-emerald-600 dark:text-zinc-200 dark:hover:text-emerald-400">shubashkumar@live.com</a>
                </dd>
              </div>

              <div class="bg-white p-6 dark:bg-[#11141A]">
                <dt class="font-mono text-[11px] uppercase text-zinc-500">Phone / WhatsApp</dt>
                <dd class="mt-2 space-y-1.5">
                  <a href="tel:+8801308058580" class="block font-mono text-xs text-zinc-900 hover:text-emerald-600 dark:text-zinc-200 dark:hover:text-emerald-400">(+880) 1308058580</a>
                  <a href="https://wa.me/8801308058580" target="_blank" rel="noopener noreferrer" class="block font-mono text-[11px] text-emerald-600 hover:underline dark:text-emerald-400">WhatsApp: 01308058580 ↗</a>
                </dd>
              </div>

              <div class="bg-white p-6 dark:bg-[#11141A]">
                <dt class="font-mono text-[11px] uppercase text-zinc-500">Behance</dt>
                <dd class="mt-2">
                  <a href="https://www.behance.net/shubash" target="_blank" rel="noopener noreferrer" class="font-mono text-xs text-zinc-900 hover:text-emerald-600 dark:text-zinc-200 dark:hover:text-emerald-400">behance.net/shubash ↗</a>
                </dd>
              </div>

              <div class="bg-white p-6 dark:bg-[#11141A]">
                <dt class="font-mono text-[11px] uppercase text-zinc-500">LinkedIn</dt>
                <dd class="mt-2">
                  <a href="https://www.linkedin.com/in/designershubash/" target="_blank" rel="noopener noreferrer" class="font-mono text-xs text-zinc-900 hover:text-emerald-600 dark:text-zinc-200 dark:hover:text-emerald-400">in/designershubash ↗</a>
                </dd>
              </div>

              <div class="bg-white p-6 dark:bg-[#11141A]">
                <dt class="font-mono text-[11px] uppercase text-zinc-500">Instagram</dt>
                <dd class="mt-2">
                  <a href="https://www.instagram.com/_shubash_/" target="_blank" rel="noopener noreferrer" class="font-mono text-xs text-zinc-900 hover:text-emerald-600 dark:text-zinc-200 dark:hover:text-emerald-400">@_shubash_ ↗</a>
                </dd>
              </div>

              <div class="bg-white p-6 dark:bg-[#11141A]">
                <dt class="font-mono text-[11px] uppercase text-zinc-500">Facebook</dt>
                <dd class="mt-2">
                  <a href="https://www.facebook.com/ShubashKrBiswas" target="_blank" rel="noopener noreferrer" class="font-mono text-xs text-zinc-900 hover:text-emerald-600 dark:text-zinc-200 dark:hover:text-emerald-400">/ShubashKrBiswas ↗</a>
                </dd>
              </div>

              <div class="bg-white p-6 dark:bg-[#11141A]">
                <dt class="font-mono text-[11px] uppercase text-zinc-500">Live Works</dt>
                <dd class="mt-2 space-y-1 font-mono text-xs">
                  <a href="https://turnto.tech/" target="_blank" rel="noopener noreferrer" class="block text-emerald-600 hover:underline dark:text-emerald-400">turnto.tech ↗</a>
                  <a href="https://suisuto.com/" target="_blank" rel="noopener noreferrer" class="block text-emerald-600 hover:underline dark:text-emerald-400">suisuto.com ↗</a>
                  <a href="https://scholarsjournal.net/" target="_blank" rel="noopener noreferrer" class="block text-emerald-600 hover:underline dark:text-emerald-400">scholarsjournal.net ↗</a>
                </dd>
              </div>

              <div class="bg-white p-6 dark:bg-[#11141A]">
                <dt class="font-mono text-[11px] uppercase text-zinc-500">Personal Website</dt>
                <dd class="mt-2">
                  <a href="https://shubash.me/" target="_blank" rel="noopener noreferrer" class="font-mono text-xs text-zinc-900 hover:text-emerald-600 dark:text-zinc-200 dark:hover:text-emerald-400">https://shubash.me/ ↗</a>
                </dd>
              </div>

              <div class="bg-white p-6 dark:bg-[#11141A]">
                <dt class="font-mono text-[11px] uppercase text-zinc-500">Home Address</dt>
                <dd class="mt-2 text-xs leading-relaxed text-zinc-900 dark:text-zinc-200">
                  Nosti, Shoshtar Bazar Mahespur, 7340 Jhenaidah (Bangladesh)
                </dd>
              </div>
            </dl>
          </div>
        </section>`,
  },
];

function renderProjectDetailPage(project, index, allProjects) {
  const prevProject = allProjects[(index - 1 + allProjects.length) % allProjects.length];
  const nextProject = allProjects[(index + 1) % allProjects.length];
  const stackHtml = project.stack
    .map(
      (tech) =>
        `<li class="rounded-md border border-zinc-200 bg-white px-2.5 py-1 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300">${escapeHtml(tech)}</li>`
    )
    .join("\n                ");
  const highlightsHtml = project.highlights
    .map(
      (item) =>
        `<li class="flex items-start gap-2.5"><span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true"></span><span>${escapeHtml(item)}</span></li>`
    )
    .join("\n                ");
  const galleryItems = project.gallery && project.gallery.length
    ? project.gallery
    : [{ src: project.image, alt: project.imageAlt, caption: project.title }];
  const galleryHtml = galleryItems
    .map(
      (item, idx) => `            <figure class="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#11141A]">
              <button
                type="button"
                @click="openProjectPlate('${escapeHtml(project.id)}', ${idx}, $el)"
                aria-label="Inspect plate ${idx + 1}: ${escapeHtml(item.caption)}"
                class="group relative block w-full overflow-hidden border-b border-zinc-200 bg-zinc-950 text-left focus:outline-none dark:border-zinc-800"
              >
                ${renderPicture(item.src, item.alt, {
                  loading: idx === 0 ? "eager" : "lazy",
                  imgClass: "w-full aspect-[16/10] object-cover object-top transition-transform duration-300 group-hover:scale-[1.015] motion-reduce:transform-none",
                })}
                <span class="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-950/85 px-2.5 py-1 font-mono text-[11px] text-zinc-100 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                  <span>Inspect / Zoom</span>
                  <span aria-hidden="true">↗</span>
                </span>
              </button>
              <figcaption class="px-5 py-3.5 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                <span class="text-emerald-600 dark:text-emerald-400">[0${idx + 1}]</span> ${escapeHtml(item.caption)}
              </figcaption>
            </figure>`
    )
    .join("\n");

  const content = `        <!-- Breadcrumb & Project Header -->
        <section class="relative overflow-hidden border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div class="pointer-events-none absolute inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_90%_80%_at_70%_20%,#000_45%,transparent_100%)]" aria-hidden="true"></div>
          <div class="relative px-6 py-10 sm:px-10 sm:py-12 xl:px-12 dark:bg-[#0B0D10]/70">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <nav aria-label="Breadcrumb" class="flex items-center gap-2 font-mono text-xs text-zinc-500">
                <a href="/projects/" class="hover:text-emerald-600 dark:hover:text-emerald-400">03 / Projects</a>
                <span aria-hidden="true">/</span>
                <span class="text-zinc-900 dark:text-zinc-200">${escapeHtml(project.categoryLabel)}</span>
              </nav>

              <a href="/projects/" class="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 font-mono text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#11141A] dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white transition-colors">
                <span aria-hidden="true">←</span>
                <span>All Projects</span>
              </a>
            </div>

            <div class="mt-7 grid gap-8 xl:grid-cols-12 xl:items-end">
              <div class="xl:col-span-8">
                <div class="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                  <span>CASE STUDY 0${index + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>${escapeHtml(project.year)}</span>
                </div>
                <h1 class="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl xl:text-5xl dark:text-white">
                  ${escapeHtml(project.title)}
                </h1>
                <p class="mt-4 max-w-3xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                  ${escapeHtml(project.summary)}
                </p>
              </div>

              <div class="xl:col-span-4 flex flex-wrap gap-3 xl:justify-end">
                <a
                  href="${escapeHtml(project.primaryUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors"
                >
                  <span>${escapeHtml(project.primaryLabel)}</span>
                  <span aria-hidden="true">↗</span>
                </a>
                <a
                  href="${escapeHtml(project.secondaryUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <span>${escapeHtml(project.secondaryLabel)}</span>
                  <span aria-hidden="true">↗</span>
                </a>
                <button
                  type="button"
                  data-no-print
                  @click="copyToClipboard('${SITE_ORIGIN}${escapeHtml(project.pageUrl)}', 'Case study link')"
                  class="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 py-3 font-mono text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
                >
                  <span x-text="copiedText === '${SITE_ORIGIN}${escapeHtml(project.pageUrl)}' ? 'Link Copied ✓' : 'Copy Link'">Copy Link</span>
                </button>
              </div>
            </div>

            <!-- Spec Strip -->
            <dl class="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-zinc-200 bg-zinc-200 sm:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-800">
              <div class="bg-white px-5 py-4 dark:bg-[#11141A]">
                <dt class="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Role</dt>
                <dd class="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">${escapeHtml(project.role || project.categoryLabel)}</dd>
              </div>
              <div class="bg-white px-5 py-4 dark:bg-[#11141A]">
                <dt class="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Deliverables</dt>
                <dd class="mt-1 text-sm font-semibold text-zinc-950 dark:text-white">${escapeHtml(project.deliverables || project.metrics)}</dd>
              </div>
              <div class="bg-white px-5 py-4 dark:bg-[#11141A]">
                <dt class="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Scope &amp; Reference</dt>
                <dd class="mt-1 font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400">${escapeHtml(project.metrics)}</dd>
              </div>
            </dl>
          </div>
        </section>

        <!-- Process, Highlights & Tools -->
        <section class="border-b border-zinc-200/80 px-6 py-12 sm:px-10 xl:px-12 dark:border-zinc-800/80">
          <div class="grid gap-10 xl:grid-cols-12">
            <div class="xl:col-span-6 space-y-4">
              <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Design Process &amp; Architecture</p>
              <h2 class="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">Concept, workflow &amp; execution.</h2>
              <p class="text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-300">
                ${escapeHtml(project.architecture)}
              </p>

              <div class="pt-3">
                <p class="font-mono text-xs uppercase tracking-wider text-zinc-500">Tools &amp; Disciplines</p>
                <ul class="mt-3 flex flex-wrap gap-2">
                ${stackHtml}
                </ul>
              </div>
            </div>

            <div class="xl:col-span-6 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-[#11141A]">
              <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Key Highlights</p>
              <ul class="mt-4 space-y-3 text-sm leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-300">
                ${highlightsHtml}
              </ul>
            </div>
          </div>
        </section>

        <!-- Project Lookbook & Visual Boards -->
        <section class="border-b border-zinc-200/80 px-6 py-12 sm:px-10 xl:px-12 dark:border-zinc-800/80">
          <div class="flex items-center justify-between gap-4">
            <div>
              <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Visual Showcase</p>
              <h2 class="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 dark:text-white">Boards, renders &amp; deliverables.</h2>
            </div>
            <span class="font-mono text-xs text-zinc-500">${galleryItems.length} PLATE${galleryItems.length > 1 ? "S" : ""}</span>
          </div>

          <div class="mt-8 grid gap-6 ${galleryItems.length > 1 ? "xl:grid-cols-2" : ""}">
${galleryHtml}
          </div>
        </section>

        <!-- Previous / Next Project Pager -->
        <section class="grid gap-px bg-zinc-200/80 sm:grid-cols-2 dark:bg-zinc-800/80">
          <a href="${escapeHtml(prevProject.pageUrl)}" class="group bg-zinc-50 p-6 sm:p-8 hover:bg-white dark:bg-[#0B0D10] dark:hover:bg-[#11141A] transition-colors">
            <span class="font-mono text-xs text-zinc-500">← PREVIOUS PROJECT</span>
            <p class="mt-2 text-base font-semibold text-zinc-950 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400 transition-colors">${escapeHtml(prevProject.title)}</p>
          </a>
          <a href="${escapeHtml(nextProject.pageUrl)}" class="group bg-zinc-50 p-6 sm:p-8 text-left sm:text-right hover:bg-white dark:bg-[#0B0D10] dark:hover:bg-[#11141A] transition-colors">
            <span class="font-mono text-xs text-zinc-500">NEXT PROJECT →</span>
            <p class="mt-2 text-base font-semibold text-zinc-950 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400 transition-colors">${escapeHtml(nextProject.title)}</p>
          </a>
        </section>`;

  return renderPage({
    id: "projects",
    file: `projects/${project.id}/index.html`,
    title: `${project.title} — Shubash Kumar Biswas`,
    description: project.summary,
    ogImage: project.image,
    project,
    content,
  });
}

// Remove legacy flat HTML files in src/ (except src/index.html and src/404.html)
for (const entry of readdirSync(srcDir)) {
  if (entry.endsWith(".html") && entry !== "index.html" && entry !== "404.html") {
    rmSync(resolve(srcDir, entry), { force: true });
  }
}

for (const page of PAGES) {
  const outPath = resolve(srcDir, page.file);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, renderPage(page), "utf8");
  console.log(`Generated src/${page.file}`);
}

ENRICHED_PROJECTS.forEach((project, idx) => {
  const relFile = `projects/${project.id}/index.html`;
  const outPath = resolve(srcDir, relFile);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, renderProjectDetailPage(project, idx, ENRICHED_PROJECTS), "utf8");
  console.log(`Generated src/${relFile}`);
});

// Generate custom 404.html
const notFoundHtml = renderPage({
  id: "not-found",
  file: "404.html",
  title: "404 Page Not Found — Shubash Kumar Biswas",
  description: "The requested portfolio page or case study could not be found.",
  noindex: true,
  content: `        <section class="relative overflow-hidden border-b border-zinc-200/80 dark:border-zinc-800/80">
          <div class="pointer-events-none absolute inset-0 bg-grid-pattern [mask-image:radial-gradient(ellipse_90%_80%_at_70%_20%,#000_45%,transparent_100%)]" aria-hidden="true"></div>
          <div class="relative px-6 py-20 sm:px-10 sm:py-28 xl:px-12 dark:bg-[#0B0D10]/70">
            <p class="font-mono text-xs uppercase tracking-widest text-emerald-600 dark:text-emerald-400">ERROR · 404</p>
            <h1 class="mt-3 text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl dark:text-white">
              Route not found on shubash.me
            </h1>
            <p class="mt-4 max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              The page or case study URL you requested does not exist or may have moved. Jump back to the full overview or open Quick Search (<kbd class="font-mono text-xs">⌘K</kbd>).
            </p>
            <div class="mt-8 flex flex-wrap gap-3">
              <a href="/" class="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 transition-colors">
                <span>Back to Overview</span>
                <span aria-hidden="true">→</span>
              </a>
              <a href="/projects/" class="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-3 text-sm font-semibold text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-100 dark:hover:bg-zinc-800 transition-colors">
                <span>Browse Projects</span>
              </a>
              <button type="button" @click="openPalette($el)" class="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-3 font-mono text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-[#11141A] dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors">
                <span>Quick Search (⌘K)</span>
              </button>
            </div>
          </div>
        </section>`,
});
writeFileSync(resolve(srcDir, "404.html"), notFoundHtml, "utf8");
console.log("Generated src/404.html");

// Generate sitemap.xml and robots.txt for shubash.me
const todayIso = new Date().toISOString().slice(0, 10);
const allRoutes = [
  ...PAGES.map((p) => (p.file === "index.html" ? "/" : `/${p.file.slice(0, -"index.html".length)}`)),
  ...ENRICHED_PROJECTS.map((p) => p.pageUrl),
];
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allRoutes
  .map(
    (route) => `  <url>
    <loc>${SITE_ORIGIN}${route}</loc>
    <lastmod>${todayIso}</lastmod>
  </url>`
  )
  .join("\n")}
</urlset>
`;
writeFileSync(resolve(srcDir, "sitemap.xml"), sitemapXml, "utf8");
console.log(`Generated src/sitemap.xml (${allRoutes.length} routes)`);

const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
writeFileSync(resolve(srcDir, "robots.txt"), robotsTxt, "utf8");
console.log("Generated src/robots.txt");
