import { Wordmark } from '../components/Wordmark'
import { cafeNow } from '../lib/cafeTime'
import { Hero } from './hero/Hero'
import { Menu } from './sections/Menu'
import { Visit } from './sections/Visit'

export function App() {
  const { isOpen } = cafeNow()
  return (
    <>
      <header className="topbar">
        <Wordmark className="topbar-logo" />
        <nav>
          <a href="#menu">Menu</a>
          <a href="#hours" className={`open-pill ${isOpen ? 'is-open' : ''}`}>
            {isOpen ? 'Open now' : 'Closed'}
          </a>
          <a href="./play/" className="play-link" aria-label="M:ARU Play mini games">
            🥯☕ Play
          </a>
        </nav>
      </header>

      <main>
        <Hero />

        <section className="signature">
          <p className="eyebrow">Signature</p>
          <h2>M:ARU Cream Latte</h2>
          <p>House sweet cream over a silky, carefully pulled latte — Korean cafe craft in every cup.</p>
        </section>

        <Menu />

        {/* TODO: Build-your-own bagel sandwich (drag & stack) */}
        <section className="builder placeholder">
          <h2>Build your bagel</h2>
          <p>Coming soon — stack your favorite fillings and we’ll match you to a sandwich.</p>
        </section>

        <Visit />
      </main>

      <footer className="footer">
        <Wordmark />
        <a href="./play/">Play with your food →</a>
      </footer>
    </>
  )
}
