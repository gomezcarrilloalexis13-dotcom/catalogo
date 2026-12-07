import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { SiFalla } from './Caido'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SiFalla>
      <App />
    </SiFalla>
  </StrictMode>
)
