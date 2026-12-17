import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../brand/tokens.css'
import './cafe.css'
import './hero/hero.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
