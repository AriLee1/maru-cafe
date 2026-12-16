# M:ARU — notes for Claude

- Site copy is **English only**. Prices are placeholder USD.
- Look: 95% sunlit warm white + pale oak + potted plants; 5% hanok (maru floor, lattice-window shadows, hanji texture, baekja white). Never heavy or "traditional theme park".
- Wordmark is `M:ARU` — the colon is an accent (oak color); use `<Wordmark />`.
- All colors/fonts come from `src/brand/tokens.css`. Don't hard-code new brand colors in components.
- Opening hours are evaluated in **America/Chicago**, not the visitor's time zone (`src/lib/cafeTime.ts`).
- Two pages, one Vite build: cafe (`index.html`) and Play (`play/index.html`). Heavy 3D/WebGL lives only in Play.
- Hosted on GitHub Pages under `/maru-cafe/` (see `base` in `vite.config.ts`). Use relative links between pages.
- Work on a `claude/*` branch and open a PR; the owner merges to `main` (which auto-deploys).
- Media from Higgsfield goes in `public/assets/`; keep files small (< ~25 MB).
