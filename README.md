# M:ARU — Bagels & Signature Lattes

A dream-cafe website: a sunlit, white-wood bagel & coffee house with Korean latte craft
(and a 5% touch of hanok — maru floors, lattice shadows, hanji, baekja white).

- **Cafe site** (`/`) — entrance film, story, signature latte, menu, build-your-bagel, sun clock + hours
- **M:ARU Play** (`/play/`) — mini games: Chewy Bagel (3D squish) and Latte Art

Live: https://arilee1.github.io/maru-cafe/

## Stack

| | |
|---|---|
| Build | Vite + React 19 + TypeScript (multi-page: `index.html`, `play/index.html`) |
| 3D | Three.js via React Three Fiber (Play) |
| Motion | Motion (drag / springs) |
| Assets | Made with Higgsfield → `public/assets/` |
| Deploy | GitHub Pages via GitHub Actions (every push to `main`) |

## Develop

```bash
npm install
npm run dev        # http://localhost:5173/maru-cafe/
npm run build      # outputs dist/
npm run preview
```

## Layout

```
index.html            cafe entry
play/index.html       M:ARU Play entry
src/brand/            shared tokens (colors, type) + wordmark
src/data/menu.ts      menu & prices (seasonal sections switch by month)
src/data/hours.ts     opening hours (America/Chicago)
src/lib/cafeTime.ts   "is it open?" + sun position from cafe local time
src/cafe/             cafe site sections
src/play/             mini games
public/assets/        Higgsfield media (film, images, 3D models)
```

## Workflow

- `git pull` before you start.
- Claude works on `claude/*` branches and opens PRs; review and merge into `main`.
- Merging to `main` deploys automatically.

## Editing the menu or hours

- Prices/items: `src/data/menu.ts` (prices are placeholder USD).
- Seasonal: `months` on a section — Winter (Dec–Feb) shows Bungeoppang, Summer (Jun–Aug) shows Bingsu.
- Hours: `src/data/hours.ts` (both the table and `hoursSummary`).
