import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { SiFalla } from './Caido'

// El administrador (`#admin`) se carga aparte: los clientes no lo descargan.
const Admin = lazy(() => import('./admin/Admin'))
const esAdmin = (): boolean => location.hash === '#admin'

function Raiz() {
  return esAdmin() ? (
    <Suspense fallback={null}>
      <Admin />
    </Suspense>
  ) : (
    <App />
  )
}

// Entrar o salir de `#admin` cambia de página completa.
let antes = esAdmin()
window.addEventListener('hashchange', () => {
  if (esAdmin() !== antes) {
    antes = esAdmin()
    location.reload()
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SiFalla>
      <Raiz />
    </SiFalla>
  </StrictMode>
)
