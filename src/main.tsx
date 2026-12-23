import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/tokens.css'
import './styles/global.css'
import './styles/components.css'
import './styles/reader.css'
import './styles/shop.css'
import './styles/legal.css'
import './styles/editorial-v2.css'
import './styles/about.css'
import './styles/product-ia.css'
import './styles/reading.css'
import './styles/spi-explainer.css'
import './styles/plus.css'
import './styles/home.css'
import './styles/brand-glyph.css'
import './styles/shell.css'
import './styles/standalone-controls.css'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Root element #root not found. Did you update index.html?')
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
