import { Wordmark } from '../components/Wordmark'
import { Menu } from './sections/Menu'
import { SunClock } from './sections/SunClock'

export function App() {
  return (
    <>
      <header className="topbar">
        <Wordmark className="topbar-logo" />
        <nav>
          <a href="#menu">Menu</a>
          <a href="#hours">Hours</a>
          <a href="./play/" className="play-link" aria-label="M:ARU Play mini games">
            🥯☕ Play
          </a>
        </nav>
      </header>

      <main>
        {/* TODO: replace with the scroll-scrub entrance film (Higgsfield) */}
        <section className="hero">
          <p className="eyebrow">Bagels & Signature Lattes</p>
          <h1>
            <Wordmark />
          </h1>
          <p className="lede">A sunlit room, a wooden floor, a really good latte.</p>
          <p className="scroll-hint">Scroll to step inside ↓</p>
        </section>

        <section className="story">
          <h2>Korean latte craft, fresh-baked bagels</h2>
          <p>
            Maru is the warm wooden floor of a traditional Korean home — the spot where light
            pools in the morning. We brought that feeling, and the latte craft of Korea’s cafes,
            to a bright little bagel house.
          </p>
        </section>

        <section className="signature">
          <p className="eyebrow">Signature</p>
          <h2>M:ARU Cream Latte</h2>
          <p>House sweet cream over a silky, carefully pulled latte.</p>
        </section>

        <Menu />

        {/* TODO: Build-your-own bagel sandwich (drag & stack) */}
        <section className="builder placeholder">
          <h2>Build your bagel</h2>
          <p>Coming soon — stack your favorite fillings and we’ll match you to a sandwich.</p>
        </section>

        <SunClock />
      </main>

      <footer className="footer">
        <Wordmark />
        <a href="./play/">Play with your food →</a>
      </footer>
    </>
  )
}
