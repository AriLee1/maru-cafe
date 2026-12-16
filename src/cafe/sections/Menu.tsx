import { formatPrice, visibleMenu } from '../../data/menu'

export function Menu() {
  const sections = visibleMenu()
  return (
    <section id="menu" className="menu">
      <h2>Menu</h2>
      <div className="menu-grid">
        {sections.map((s) => (
          <div key={s.id} className={`menu-section ${s.months ? 'seasonal' : ''}`}>
            <h3>{s.title}</h3>
            {s.note && <p className="menu-note">{s.note}</p>}
            <ul>
              {s.items.map((item) => (
                <li key={item.name} className={item.signature ? 'signature-item' : ''}>
                  <span className="item-name">{item.name}</span>
                  <span className="item-price">{formatPrice(item.price)}</span>
                  {item.note && <span className="item-note">{item.note}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
