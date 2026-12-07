import {
  AppWindow,
  BatteryCharging,
  CircuitBoard,
  DatabaseBackup,
  Fan,
  Keyboard,
  PlugZap,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  Wifi,
  Wrench,
  Maximize2,
  Cable,
  HardDrive,
  MemoryStick,
  MonitorPlay,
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
import { useRef, useState } from 'react'
import { VisorFotos } from './VisorFotos'
import {
  botonesPagina,
  dinero,
  fotosDe,
  nombreProducto,
  tipoServicio,
  type Producto,
  type TipoServicio
} from './logica'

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

const ICONOS_SERVICIO: Record<TipoServicio, LucideIcon> = {
  diagnostico: Stethoscope,
  sistema: Laptop,
  programas: AppWindow,
  limpieza: Sparkles,
  virus: ShieldAlert,
  datos: DatabaseBackup,
  pantalla: Monitor,
  teclado: Keyboard,
  bateria: BatteryCharging,
  disco: HardDrive,
  memoria: MemoryStick,
  ventilador: Fan,
  carga: PlugZap,
  bisagras: Laptop,
  tarjeta: CircuitBoard,
  red: Wifi,
  otro: Wrench
}

export function iconoServicio(nombre: string): LucideIcon {
  return ICONOS_SERVICIO[tipoServicio(nombre)]
}

export function iconoDe(categoria: string | null): LucideIcon {
  return (categoria && ICONOS[categoria.toLowerCase()]) || Package
}

/** La foto del equipo; sin foto (o si no carga), un panel de marca con el ícono de la categoría. */
export function ImagenProducto({ p, grande = false }: { p: Producto; grande?: boolean }) {
  const Icono = iconoDe(p.categoria)
  const [fallo, setFallo] = useState(false)
  // El parpadeo de «cargando» se apaga al llegar la foto (si no, seguía animándose
  // detrás de cada foto para siempre y pesaba en el scroll).
  const [cargada, setCargada] = useState(false)
  const conFoto = Boolean(p.foto) && !fallo
  const forma = grande ? 'aspect-[4/3] rounded-2xl' : 'aspect-[4/3]'
  if (conFoto) {
    return (
      <div className={`relative overflow-hidden bg-white ${forma}`}>
        {/* Detrás de la foto mientras baja; la foto siempre es visible (no depende de
            que el navegador avise que cargó: en algunos se quedaba invisible). */}
        {!cargada && <div className="absolute inset-0 animate-pulse bg-marino/6" />}
        <img
          ref={(img) => {
            if (img?.complete && img.naturalWidth > 0 && !cargada) setCargada(true)
          }}
          onLoad={() => setCargada(true)}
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

/**
 * Las fotos en la ficha: se desliza con el dedo (scroll-snap), con flechas y
 * miniaturas abajo. Con una sola foto (o ninguna) es la imagen de siempre.
 */
export function GaleriaProducto({ p }: { p: Producto }) {
  const fotos = fotosDe(p)
  const pista = useRef<HTMLDivElement | null>(null)
  const [actual, setActual] = useState(0)
  // Visor a pantalla completa con acercamiento (null = cerrado).
  const [verEn, setVerEn] = useState<number | null>(null)
  const visor =
    verEn !== null ? (
      <VisorFotos
        fotos={fotos.map((f) => f.url)}
        inicial={verEn}
        titulo={nombreProducto(p)}
        onCerrar={() => setVerEn(null)}
      />
    ) : null
  const ampliar = (
    <span className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-marino/75 px-2.5 py-1 text-xs font-semibold text-white">
      <Maximize2 className="h-3.5 w-3.5" /> Toca para ampliar
    </span>
  )
  if (fotos.length <= 1) {
    if (!fotos[0]) return <ImagenProducto p={p} grande />
    return (
      <>
        <button
          type="button"
          onClick={() => setVerEn(0)}
          aria-label={`Ampliar foto de ${nombreProducto(p)}`}
          className="relative block w-full cursor-zoom-in"
        >
          <ImagenProducto p={{ ...p, foto: fotos[0].url }} grande />
          {ampliar}
        </button>
        {visor}
      </>
    )
  }
  const ir = (i: number) => {
    const el = pista.current
    if (!el) return
    const destino = (i + fotos.length) % fotos.length
    el.scrollTo({ left: destino * el.clientWidth, behavior: 'smooth' })
    setActual(destino)
  }
  const flecha =
    'absolute top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-1.5 text-marino shadow-md transition hover:bg-white'
  return (
    <div>
      <div className="relative">
        <div
          ref={pista}
          onScroll={(e) => {
            const el = e.currentTarget
            setActual(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
          }}
          className="flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto rounded-2xl bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {fotos.map((f, i) => (
            <img
              key={f.url}
              src={f.url}
              alt={`${nombreProducto(p)}, foto ${i + 1} de ${fotos.length}`}
              loading={i === 0 ? 'eager' : 'lazy'}
              decoding="async"
              onClick={() => setVerEn(i)}
              className="h-full w-full flex-none cursor-zoom-in snap-center object-contain"
            />
          ))}
        </div>
        <button
          type="button"
          aria-label="Foto anterior"
          onClick={() => ir(actual - 1)}
          className={`${flecha} left-2`}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="Foto siguiente"
          onClick={() => ir(actual + 1)}
          className={`${flecha} right-2`}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
        <span className="absolute bottom-2 right-3 rounded-full bg-marino/70 px-2 py-0.5 text-xs font-semibold text-white">
          {actual + 1} / {fotos.length}
        </span>
        {ampliar}
      </div>
      {/* Las miniaturas se deslizan si no caben (en celular, 5 no caben a lo ancho). */}
      <div className="mt-2 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {fotos.map((f, i) => (
          <button
            key={f.miniatura}
            type="button"
            aria-label={`Ver foto ${i + 1}`}
            aria-current={i === actual}
            onClick={() => ir(i)}
            className={`h-14 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition ${i === actual ? 'border-naranja' : 'border-transparent opacity-70 hover:opacity-100'}`}
          >
            <img src={f.miniatura} alt="" loading="lazy" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      {visor}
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
  onCotizar,
  sinCondicion = false,
  sinPiezas = false
}: {
  p: Producto
  recien: boolean
  indice: number
  onVer: () => void
  onCotizar: () => void
  /** Si todos los equipos son de la misma condición, la etiqueta no dice nada: se oculta. */
  sinCondicion?: boolean
  /** Si todos tienen las mismas piezas (p. ej. todos «Última pieza»), tampoco. */
  sinPiezas?: boolean
}) {
  const conCondicion = Boolean(p.condicion) && !sinCondicion
  // Lo que más pregunta el cliente, con su ícono (procesador, RAM, disco y video).
  const datos = (
    [
      [Cpu, p.procesador],
      [MemoryStick, p.memoriaRAM],
      [HardDrive, p.almacenamiento],
      [MonitorPlay, p.gpu]
    ] as [LucideIcon, string | null][]
  ).filter((d): d is [LucideIcon, string] => Boolean(d[1]))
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
        {(conCondicion || !sinPiezas) && (
          <div className="flex flex-wrap gap-1.5">
            {conCondicion && <Etiqueta>{p.condicion}</Etiqueta>}
            {!sinPiezas && <Disponibilidad piezas={p.piezas} />}
          </div>
        )}
        <button type="button" onClick={onVer} className="text-left">
          <h3 className="font-display text-base font-bold leading-snug text-marino group-hover:text-acero">
            {nombreProducto(p)}
          </h3>
        </button>
        {datos.length > 0 && (
          <ul className="space-y-1 text-[13px] leading-snug text-slate-600">
            {datos.map(([Icono, texto]) => (
              <li key={texto} className="flex items-start gap-1.5">
                <Icono className="mt-0.5 h-3.5 w-3.5 shrink-0 text-acero" />
                <span className="min-w-0">{texto}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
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
