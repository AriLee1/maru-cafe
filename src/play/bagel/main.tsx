import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../../brand/tokens.css'
import './bagel.css'
import { BagelApp } from './BagelApp'

// Entry for play/bagel/index.html — the only page that pulls in three / @react-three/*.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BagelApp />
  </StrictMode>,
)
