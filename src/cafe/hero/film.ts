// The hero's scroll-scrubbed entrance film (made with Higgsfield).
// Until the film exists, `ready` stays false and the hero shows a drawn placeholder room.
// Files are made by scripts/encode-film.sh from film-src/entrance-raw.mp4.
const base = import.meta.env.BASE_URL // '/maru-cafe/'

export const film = {
  ready: true,
  desktop: `${base}assets/film/entrance.mp4`,
  mobile: `${base}assets/film/entrance-mobile.mp4`,
  poster: `${base}assets/film/entrance-poster.jpg`,
  mobilePoster: `${base}assets/film/entrance-mobile-poster.jpg`,
}

/**
 * Share of the hero's scroll (0–1) spent on the logo intro, before the film starts moving.
 * The hero is 750vh tall (650vh of scroll), so this is ~65vh on the still first frame;
 * the 15 s film then plays over the remaining ~585vh (~39vh of scroll per second).
 */
export const FILM_INTRO = 0.1

/** Scroll progress at which the film reaches `fraction` (0–1) of its length. */
export const filmAt = (fraction: number) => FILM_INTRO + fraction * (1 - FILM_INTRO)

/**
 * Chapters that read over the film, keyed to scroll progress (0–1).
 * The 15 s film pulls back: latte & bagel close-up on the marble bar (0–3 s),
 * sunlit windows and the bar seats (3–6.5 s), then the wide room under the M:ARU sign (7 s on).
 * "M:ARU" inside a title is drawn with <Wordmark />.
 */
export const chapters = [
  {
    at: 0,
    title: null, // the wordmark itself
    body: 'Signature lattes and bagels, baked fresh every morning.',
  },
  {
    at: filmAt(3 / 15),
    title: 'Slow mornings, warm light',
    body: 'Sun through tall windows, a seat by the glass. Stay as long as you like.',
  },
  {
    at: filmAt(7 / 15),
    title: 'Welcome to M:ARU',
    body: 'Your latte is waiting.',
    cta: { label: 'See the menu', href: '#menu' },
  },
] as const
