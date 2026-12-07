import { Component, type ErrorInfo, type ReactNode } from 'react'

const WA =
  'https://wa.me/526861670071?text=' + encodeURIComponent('¡Hola! Quiero ver los equipos disponibles.')

/** El letrero de «catálogo caído» (el mismo que trae index.html si la página no arranca). */
export function LetreroCaido(): React.JSX.Element {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f4f7fb] px-6 text-center text-marino">
      <img src="./logo.png" alt="Soluciones en tu Negocio" width={220} />
      <h1 className="mt-2 max-w-lg font-display text-2xl font-extrabold leading-tight">
        El catálogo no está disponible en este momento
      </h1>
      <p className="max-w-md text-base text-[#4a5d70]">
        Estamos arreglándolo. Mientras tanto, con gusto te atendemos por WhatsApp.
      </p>
      <a
        href={WA}
        className="mt-2 rounded-full bg-[#25D366] px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-[#25D366]/30"
      >
        Escríbenos por WhatsApp
      </a>
      <button
        type="button"
        onClick={() => location.reload()}
        className="rounded-full border border-[#c9d4e0] bg-white px-5 py-2.5 text-sm"
      >
        Volver a intentar
      </button>
      <small className="mt-2 text-[13px] text-[#6b7c8d]">
        686 167 0071 · Epatlán 3857, Valle de Puebla, Mexicali, B.C.
      </small>
    </div>
  )
}

/** Si algo de la página falla, en vez de quedar en blanco sale el letrero. */
export class SiFalla extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false }

  static getDerivedStateFromError(): { fallo: boolean } {
    return { fallo: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('El catálogo falló:', error, info.componentStack)
  }

  render(): ReactNode {
    return this.state.fallo ? <LetreroCaido /> : this.props.children
  }
}
