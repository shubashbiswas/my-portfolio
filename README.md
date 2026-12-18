# Modern Lightweight Developer Portfolio

A fast, accessible, zero-bloat static developer portfolio built with **HTML5**, **Tailwind CSS v4**, **Alpine.js**, and **Vanilla JavaScript**, served via **Nginx Alpine** and routed through an existing **Traefik** reverse proxy.

## Architecture & Project Structure

```text
portfolio/
├── src/
│   ├── index.html               # Semantic HTML5 document and Alpine.js templates
│   ├── css/
│   │   └── input.css            # Tailwind v4 theme, grid utilities, and reduced-motion rules
│   ├── js/
│   │   ├── theme-init.js        # Pre-paint dark/light theme initializer (prevents FOUC)
│   │   └── main.js              # Central config, Alpine components, IntersectionObservers
│   └── assets/
│       ├── images/              # Lightweight SVG avatar & project preview diagrams
│       ├── icons/               # Vector favicon
│       ├── fonts/               # Optional self-hosted .woff2 fonts
│       └── files/
│           └── my-cv.pdf        # Local CV PDF served inline or as attachment
├── scripts/
│   ├── copy-vendor.mjs          # Copies self-hosted Alpine.js runtime from node_modules
│   └── build.mjs                # Copies static assets into dist/
├── dist/                        # Production build output (generated)
├── Dockerfile                   # Multi-stage Node builder -> nginx:alpine production image
├── docker-compose.yml           # Traefik labels, external network, and resource limits
├── nginx.conf                   # Gzip, security headers, caching, and PDF disposition rules
├── package.json                 # Minimal Tailwind CLI + Alpine.js dependencies
├── .dockerignore
├── .env.example
└── README.md
```

## Dependencies

- **`tailwindcss` & `@tailwindcss/cli`** (`devDependencies`): Compiles and minifies CSS during development and the Docker build stage. Not present in the production container.
- **`alpinejs`** (`dependencies`): ~18 KB gzipped reactive UI library copied locally into `js/alpine.min.js` so no external CDN requests are required.

## Local Development

1. Install dependencies (automatically syncs `src/js/alpine.min.js`):
   ```bash
   npm install
   ```
2. Start the Tailwind CSS watcher in one terminal:
   ```bash
   npm run dev:css
   ```
3. Serve `src/` with any static file server in a second terminal:
   ```bash
   python3 -m http.server 8080 --directory src
   ```
   Open `http://localhost:8080`.

## Production Build

Compile minified CSS and assemble the static `dist/` directory:

```bash
npm run build
```

This copies `src/index.html`, `src/js/`, and `src/assets/` into `dist/`, and outputs minified Tailwind CSS to `dist/css/styles.css`.

## Replacing or Updating the CV

1. Replace `src/assets/files/my-cv.pdf` with your own PDF resume.
2. Optionally update `PORTFOLIO_CONFIG.cv` in `src/js/main.js` (`path`, `downloadFilename`, `updatedLabel`, `formatLabel`) and the default `filename` inside `map $arg_download $pdf_disposition` in `nginx.conf`.
3. Rebuild (`npm run build` or `docker compose up -d --build`).

- **View CV** opens `/assets/files/my-cv.pdf` with `Content-Disposition: inline` in a new tab.
- **Download CV** requests `/assets/files/my-cv.pdf?download=1` (plus the HTML `download` attribute) so Nginx sends `Content-Disposition: attachment; filename="Kiran-Sato-CV.pdf"`.

## Docker Build & Traefik Deployment

### Prerequisites

Ensure your existing Traefik instance is running and connected to an external Docker network named `traefik`:

```bash
docker network ls | grep traefik
```

### Deploy with Docker Compose

1. Create your environment file from the example:
   ```bash
   cp .env.example .env
   ```
2. Edit `.env` with your domain and Traefik certificate resolver:
   ```env
   PORTFOLIO_DOMAIN=portfolio.yourdomain.com
   TRAEFIK_CERT_RESOLVER=letsencrypt
   ```
3. Build and start the container:
   ```bash
   docker compose up -d --build
   ```

### Standalone Docker Image Build

```bash
docker build -t developer-portfolio:latest .
```

The production image uses `nginx:1.27-alpine`, binds only on internal port `80` inside the `traefik` network, runs with a read-only root filesystem, and exposes no host ports directly to the public internet.
