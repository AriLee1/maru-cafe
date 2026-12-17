// The hero's scroll-scrubbed entrance film (made with Higgsfield).
// Until the film exists, `ready` stays false and the hero shows a drawn placeholder room.
// When the files are in public/assets/film/, flip `ready` to true.
const base = import.meta.env.BASE_URL // '/maru-cafe/'

export const film = {
  ready: false,
  desktop: `${base}assets/film/entrance.mp4`,
  mobile: `${base}assets/film/entrance-mobile.mp4`,
  poster: `${base}assets/film/entrance-poster.jpg`,
  mobilePoster: `${base}assets/film/entrance-mobile-poster.jpg`,
}

/** Chapters that read over the film, keyed to scroll progress (0–1). */
export const chapters = [
  {
    at: 0,
    title: null, // the wordmark itself
    body: 'Bagels & Signature Lattes',
  },
  {
    at: 0.28,
    title: 'Morning light on the maru',
    body: 'Pale oak floors, white walls, and a little hanok in the shadows.',
  },
  {
    at: 0.55,
    title: 'Baked this morning',
    body: 'Chewy, glossy bagels and Korean latte craft, side by side.',
  },
  {
    at: 0.8,
    title: 'Your cream latte is ready.',
    body: 'Come in, stay a while.',
    cta: { label: 'See the menu', href: '#menu' },
  },
] as const
