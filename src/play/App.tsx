import { Wordmark } from '../components/Wordmark'

const games = [
  {
    id: 'bagel',
    emoji: '🥯',
    title: 'Chewy Bagel',
    blurb: 'Press it, pull it, watch it bounce back. That’s the M:ARU chew.',
    // TODO: React Three Fiber scene with the Higgsfield 3D bagel (GLB) + soft-body squish
  },
  {
    id: 'latte',
    emoji: '☕',
    title: 'Latte Art',
    blurb: 'Pour the milk, draw a heart or a rosetta, save your cup.',
    // TODO: WebGL milk-flow canvas + score + save as PNG
  },
]

export function App() {
  return (
    <div className="play">
      <header className="play-top">
        <a href="../" className="back">← Back to the cafe</a>
        <span>
          <Wordmark /> Play
        </span>
      </header>
      <main className="play-grid">
        {games.map((g) => (
          <article key={g.id} className="game-card">
            <div className="game-emoji" aria-hidden>{g.emoji}</div>
            <h2>{g.title}</h2>
            <p>{g.blurb}</p>
            <span className="soon">Coming soon</span>
          </article>
        ))}
      </main>
    </div>
  )
}
