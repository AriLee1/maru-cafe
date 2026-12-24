import { useState } from 'react'
import { Wordmark } from '../components/Wordmark'
import { Hero } from './hero/Hero'
import { Menu } from './sections/Menu'
import { Visit } from './sections/Visit'

export function App() {
  // The corner logo waits until the hero's big M:ARU has scrolled by.
  const [showLogo, setShowLogo] = useState(false)
  return (
    <>
      <header className={`topbar ${showLogo ? 'show-logo' : ''}`}>
        <Wordmark className="topbar-logo" />
        <nav>
          <a href="./play/" className="play-link" aria-label="M:ARU Play mini games">
            🥯☕ Play
          </a>
        </nav>
      </header>

      <main>
        <Hero onWordmarkPassed={setShowLogo} />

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
