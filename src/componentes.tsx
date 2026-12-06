import {
  Cable,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Gamepad2,
  Laptop,
  Monitor,
  Package,
  Printer,
  Smartphone,
  Tablet,
  Watch,
  type LucideIcon
} from 'lucide-react'
import { useState } from 'react'
import { botonesPagina, dinero, nombreProducto, type Producto } from './logica'

const ICONOS: Record<string, LucideIcon> = {
  laptop: Laptop,
  celular: Smartphone,
  tablet: Tablet,
  monitor: Monitor,
  'computadora de escritorio': Cpu,
  'todo en uno': Monitor,
  accesorio: Cable,
  refacción: Cpu,
  consola: Gamepad2,
  impresora: Printer,
  smartwatch: Watch
}

export function iconoDe(categoria: string | null): LucideIcon {
  return (categoria && ICONOS[categoria.toLowerCase()]) || Package
}

/** La foto del equipo; sin foto (o si no carga), un panel de marca con el ícono de la categoría. */
export function ImagenProducto({ p, grande = false }: { p: Producto; grande?: boolean }) {
  const Icono = iconoDe(p.categoria)
  const [fallo, setFallo] = useState(false)
  const conFoto = Boolean(p.foto) && !fallo
  const forma = grande ? 'aspect-[4/3] rounded-2xl' : 'aspect-[4/3]'
  if (conFoto) {
    return (
      <div className={`relative overflow-hidden bg-white ${forma}`}>
        {/* Detrás de la foto mientras baja; la foto siempre es visible (no depende de
            que el navegador avise que cargó: en algunos se quedaba invisible). */}
        <div className="absolute inset-0 animate-pulse bg-marino/6" />
        <img
          src={p.foto!}
          alt={nombreProducto(p)}
          loading={grande ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFallo(true)}
          className={`foto relative h-full w-full ${grande ? 'object-contain' : 'object-cover group-hover:scale-[1.06]'}`}
        />
      </div>
    )
  }
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-marino to-acero ${forma}`}
    >
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
      <div className="absolute -bottom-10 -left-6 h-28 w-28 rounded-full bg-naranja/25" />
      <Icono
        className={`${grande ? 'h-24 w-24' : 'h-14 w-14'} text-white/90 transition duration-500 group-hover:scale-110`}
        strokeWidth={1.4}
      />
      {p.marca && (
        <span className="absolute bottom-3 left-4 font-display text-xs font-bold uppercase tracking-[0.18em] text-white/80">
          {p.marca}
        </span>
      )}
    </div>
  )
}

export function Etiqueta({
  children,
  tono = 'neutro'
}: {
  children: React.ReactNode
  tono?: 'neutro' | 'naranja' | 'verde'
}) {
  const estilos = {
    neutro: 'bg-marino/8 text-marino',
    naranja: 'bg-naranja/12 text-naranja-oscuro',
    verde: 'bg-emerald-600/10 text-emerald-700'
  }[tono]
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${estilos}`}
    >
      {children}
    </span>
  )
}

export function Disponibilidad({ piezas }: { piezas: number }) {
  if (piezas <= 2)
    return <Etiqueta tono="naranja">{piezas === 1 ? 'Última pieza' : 'Últimas piezas'}</Etiqueta>
  return <Etiqueta tono="verde">Disponible</Etiqueta>
}

export function Precio({ precio, grande = false }: { precio: number | null; grande?: boolean }) {
  if (precio === null)
    return (
      <span className={`font-display font-bold text-acero ${grande ? 'text-xl' : 'text-base'}`}>
        Cotizar
      </span>
    )
  return (
    <span
      className={`font-display font-extrabold tracking-tight text-marino ${grande ? 'text-3xl' : 'text-xl'}`}
    >
      {dinero.format(precio)}
    </span>
  )
}

export function TarjetaProducto({
  p,
  recien,
  indice,
  onVer,
  onCotizar
}: {
  p: Producto
  recien: boolean
  indice: number
  onVer: () => void
  onCotizar: () => void
}) {
  const resumen = [p.procesador, p.memoriaRAM, p.almacenamiento].filter(Boolean).join(' · ')
  return (
    <article
      className={`vidrio tarjeta entra group flex flex-col overflow-hidden rounded-2xl ${
        recien ? 'recien' : ''
      }`}
      style={{ animationDelay: `${Math.min(indice, 12) * 35}ms` }}
    >
      <button
        type="button"
        onClick={onVer}
        className="text-left"
        aria-label={`Ver ${nombreProducto(p)}`}
      >
        <ImagenProducto p={p} />
      </button>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap gap-1.5">
          {p.condicion && <Etiqueta>{p.condicion}</Etiqueta>}
          <Disponibilidad piezas={p.piezas} />
        </div>
        <button type="button" onClick={onVer} className="text-left">
          <h3 className="font-display text-base font-bold leading-snug text-marino group-hover:text-acero">
            {nombreProducto(p)}
          </h3>
        </button>
        {resumen && <p className="text-sm text-slate-500">{resumen}</p>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <Precio precio={p.precio} />
          <button
            type="button"
            onClick={onCotizar}
            className="rounded-full bg-naranja px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-naranja-oscuro focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-naranja"
          >
            Cotizar
          </button>
        </div>
      </div>
    </article>
  )
}

/** Anterior · 1 … 4 5 6 … 12 · Siguiente (en celular: Anterior · 5 de 12 · Siguiente). */
export function Paginacion({
  pagina,
  paginas,
  onIr
}: {
  pagina: number
  paginas: number
  onIr: (n: number) => void
}) {
  if (paginas <= 1) return null
  const flecha =
    'vidrio flex h-10 items-center gap-1 rounded-full px-3 text-sm font-semibold transition hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-40'
  return (
    <nav aria-label="Páginas" className="mt-8 flex items-center justify-center gap-1.5">
      <button
        type="button"
        onClick={() => onIr(pagina - 1)}
        disabled={pagina === 1}
        className={flecha}
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="hidden sm:inline">Anterior</span>
      </button>
      <span className="px-2 text-sm font-semibold sm:hidden">
        {pagina} de {paginas}
      </span>
      <div className="hidden items-center gap-1.5 sm:flex">
        {botonesPagina(pagina, paginas).map((n, i) =>
          n === '…' ? (
            <span key={`s${i}`} className="w-6 text-center text-slate-400">
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              onClick={() => onIr(n)}
              aria-current={n === pagina ? 'page' : undefined}
              aria-label={`Página ${n}`}
              className={`h-10 min-w-10 rounded-full px-3 text-sm font-bold transition ${
                n === pagina
                  ? 'bg-marino text-white shadow-lg shadow-marino/25'
                  : 'vidrio hover:-translate-y-0.5'
              }`}
            >
              {n}
            </button>
          )
        )}
      </div>
      <button
        type="button"
        onClick={() => onIr(pagina + 1)}
        disabled={pagina === paginas}
        className={flecha}
      >
        <span className="hidden sm:inline">Siguiente</span>
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  )
}
