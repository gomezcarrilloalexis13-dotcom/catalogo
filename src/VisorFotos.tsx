import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'

const MAX = 4
const DOBLE = 2.5

interface Vista {
  escala: number
  x: number
  y: number
}
const NORMAL: Vista = { escala: 1, x: 0, y: 0 }

/**
 * Fotos a pantalla completa con acercamiento:
 * - Celular: pellizcar para acercar, arrastrar para moverse, doble toque para
 *   acercar/alejar y deslizar de lado (sin zoom) para cambiar de foto.
 * - Computadora: clic o rueda del mouse para acercar, arrastrar para moverse,
 *   flechas del teclado para cambiar y Esc para cerrar.
 */
export function VisorFotos({
  fotos,
  inicial,
  titulo,
  onCerrar
}: {
  fotos: string[]
  inicial: number
  titulo: string
  onCerrar: () => void
}) {
  const [i, setI] = useState(inicial)
  const [vista, setVista] = useState<Vista>(NORMAL)
  const escenario = useRef<HTMLDivElement | null>(null)
  const dedos = useRef(new Map<number, { x: number; y: number }>())
  const gesto = useRef<{
    tipo: 'pellizco' | 'mover' | 'deslizar' | null
    inicio: { x: number; y: number }
    vista: Vista
    distancia: number
    centro: { x: number; y: number }
    movio: boolean
  }>({ tipo: null, inicio: { x: 0, y: 0 }, vista: NORMAL, distancia: 0, centro: { x: 0, y: 0 }, movio: false })
  const ultimoToque = useRef(0)

  // Hacia dónde se cambió (para que la foto nueva entre deslizándose de ese lado).
  // Se calcula antes de dar la vuelta: de la última, «siguiente» sigue siendo +1.
  const [direccion, setDireccion] = useState<1 | -1 | 0>(0)
  const ir = (n: number): void => {
    setDireccion(n > i ? 1 : -1)
    setI((n + fotos.length) % fotos.length)
    setVista(NORMAL)
  }

  // Que no se salga la foto de la pantalla al moverla.
  function limitar(v: Vista): Vista {
    const el = escenario.current
    if (!el || v.escala <= 1) return NORMAL
    const mx = ((v.escala - 1) * el.clientWidth) / 2
    const my = ((v.escala - 1) * el.clientHeight) / 2
    return {
      escala: Math.min(MAX, v.escala),
      x: Math.max(-mx, Math.min(mx, v.x)),
      y: Math.max(-my, Math.min(my, v.y))
    }
  }

  /** Acerca a `escala` manteniendo fijo el punto (px, py) de la pantalla. */
  function acercarEn(escala: number, px: number, py: number, base: Vista = vista): Vista {
    const el = escenario.current
    if (!el) return base
    const r = el.getBoundingClientRect()
    const cx = px - r.left - r.width / 2
    const cy = py - r.top - r.height / 2
    const f = escala / base.escala
    return limitar({ escala, x: cx - (cx - base.x) * f, y: cy - (cy - base.y) * f })
  }

  function alternar(px: number, py: number): void {
    setVista((v) => (v.escala > 1 ? NORMAL : acercarEn(DOBLE, px, py, v)))
  }

  // Teclado: Esc cierra (antes que la ficha), flechas cambian de foto.
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        onCerrar()
      } else if (e.key === 'ArrowRight') ir(i + 1)
      else if (e.key === 'ArrowLeft') ir(i - 1)
    }
    window.addEventListener('keydown', alTeclear, true)
    return () => window.removeEventListener('keydown', alTeclear, true)
  })

  // Rueda del mouse: acercar/alejar donde está el cursor (sin mover la página).
  useEffect(() => {
    const el = escenario.current
    if (!el) return
    const alRodar = (e: WheelEvent): void => {
      e.preventDefault()
      setVista((v) => acercarEn(Math.max(1, Math.min(MAX, v.escala * Math.exp(-e.deltaY / 300))), e.clientX, e.clientY, v))
    }
    el.addEventListener('wheel', alRodar, { passive: false })
    return () => el.removeEventListener('wheel', alRodar)
  })

  function abajo(e: React.PointerEvent): void {
    e.currentTarget.setPointerCapture(e.pointerId)
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const p = [...dedos.current.values()]
    if (p.length === 2) {
      gesto.current = {
        tipo: 'pellizco',
        inicio: p[0]!,
        vista,
        distancia: Math.hypot(p[0]!.x - p[1]!.x, p[0]!.y - p[1]!.y),
        centro: { x: (p[0]!.x + p[1]!.x) / 2, y: (p[0]!.y + p[1]!.y) / 2 },
        movio: true
      }
    } else if (p.length === 1) {
      gesto.current = {
        tipo: vista.escala > 1 ? 'mover' : 'deslizar',
        inicio: { x: e.clientX, y: e.clientY },
        vista,
        distancia: 0,
        centro: { x: 0, y: 0 },
        movio: false
      }
    }
  }

  function mover(e: React.PointerEvent): void {
    if (!dedos.current.has(e.pointerId)) return
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesto.current
    const dx = e.clientX - g.inicio.x
    const dy = e.clientY - g.inicio.y
    if (Math.hypot(dx, dy) > 6) g.movio = true
    if (g.tipo === 'pellizco') {
      const p = [...dedos.current.values()]
      if (p.length < 2) return
      const d = Math.hypot(p[0]!.x - p[1]!.x, p[0]!.y - p[1]!.y)
      const escala = Math.max(1, Math.min(MAX, (g.vista.escala * d) / g.distancia))
      setVista(acercarEn(escala, g.centro.x, g.centro.y, g.vista))
    } else if (g.tipo === 'mover') {
      setVista(limitar({ ...g.vista, x: g.vista.x + dx, y: g.vista.y + dy }))
    } else if (g.tipo === 'deslizar') {
      // La foto sigue al dedo de lado; al soltar decide si cambia.
      setVista({ escala: 1, x: dx, y: 0 })
    }
  }

  function arriba(e: React.PointerEvent): void {
    dedos.current.delete(e.pointerId)
    const g = gesto.current
    if (g.tipo === 'deslizar') {
      const dx = e.clientX - g.inicio.x
      if (Math.abs(dx) > 60 && fotos.length > 1) ir(i + (dx < 0 ? 1 : -1))
      else setVista(NORMAL)
      // Toque sin moverse: doble toque acerca/aleja; en computadora, un clic.
      if (!g.movio) {
        const ahora = Date.now()
        if (e.pointerType === 'mouse' || ahora - ultimoToque.current < 300) {
          alternar(e.clientX, e.clientY)
          ultimoToque.current = 0
        } else ultimoToque.current = ahora
      }
    } else if (g.tipo === 'mover' && !g.movio) {
      const ahora = Date.now()
      if (e.pointerType === 'mouse' || ahora - ultimoToque.current < 300) {
        setVista(NORMAL)
        ultimoToque.current = 0
      } else ultimoToque.current = ahora
    }
    // Al levantar un dedo del pellizco, sigue moviendo con el otro.
    const resto = [...dedos.current.values()]
    if (resto.length === 1) {
      gesto.current = {
        tipo: vista.escala > 1 ? 'mover' : 'deslizar',
        inicio: resto[0]!,
        vista,
        distancia: 0,
        centro: { x: 0, y: 0 },
        movio: true
      }
    } else if (resto.length === 0) gesto.current.tipo = null
  }

  const boton =
    'flex h-11 w-11 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/25'
  const enZoom = vista.escala > 1

  // En document.body: dentro de la ficha (que tiene desenfoque) «fixed» no cubriría la pantalla.
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Fotos de ${titulo}`}
      className="velo fixed inset-0 z-[70] flex flex-col bg-black text-white"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="min-w-0 truncate text-sm font-semibold">
          {titulo} · {i + 1} / {fotos.length}
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            aria-label={enZoom ? 'Alejar' : 'Acercar'}
            onClick={() => {
              const r = escenario.current?.getBoundingClientRect()
              if (r) alternar(r.left + r.width / 2, r.top + r.height / 2)
            }}
            className={boton}
          >
            {enZoom ? <ZoomOut className="h-5 w-5" /> : <ZoomIn className="h-5 w-5" />}
          </button>
          <button type="button" aria-label="Cerrar fotos" onClick={onCerrar} className={boton}>
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        ref={escenario}
        onPointerDown={abajo}
        onPointerMove={mover}
        onPointerUp={arriba}
        onPointerCancel={arriba}
        className={`relative flex-1 touch-none select-none overflow-hidden ${enZoom ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}
      >
        <img
          key={fotos[i]}
          src={fotos[i]}
          alt={`${titulo}, foto ${i + 1} de ${fotos.length}`}
          draggable={false}
          className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${
            direccion === 1
              ? 'foto-desde-derecha'
              : direccion === -1
                ? 'foto-desde-izquierda'
                : 'foto-aparece'
          }`}
          style={{
            transform: `translate(${vista.x}px, ${vista.y}px) scale(${vista.escala})`,
            transition: gesto.current.tipo ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        />
        {fotos.length > 1 && !enZoom && (
          <>
            <button
              type="button"
              aria-label="Foto anterior"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => ir(i - 1)}
              className={`${boton} absolute left-3 top-1/2 hidden -translate-y-1/2 sm:flex`}
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              aria-label="Foto siguiente"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => ir(i + 1)}
              className={`${boton} absolute right-3 top-1/2 hidden -translate-y-1/2 sm:flex`}
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      <p className="px-4 pb-1 pt-2 text-center text-xs text-white/50">
        {enZoom
          ? 'Arrastra para moverte · doble toque para alejar'
          : 'Pellizca o toca dos veces para acercar · desliza para ver más'}
      </p>
      {fotos.length > 1 && (
        <div className="flex justify-center gap-1.5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
          {fotos.map((f, n) => (
            <button
              key={f}
              type="button"
              aria-label={`Ver foto ${n + 1}`}
              onClick={() => ir(n)}
              className={`h-2 rounded-full transition-all ${n === i ? 'w-6 bg-naranja' : 'w-2 bg-white/40'}`}
            />
          ))}
        </div>
      )}
    </div>,
    document.body
  )
}
