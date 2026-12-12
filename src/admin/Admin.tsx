import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  ImagePlus,
  LoaderCircle,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  X
} from 'lucide-react'
import {
  SesionVencida,
  guardarSesion,
  leerSesion,
  nubeDemo,
  nubeReal,
  type CambiosEquipo,
  type EquipoAdmin,
  type Foto,
  type Nube,
  type Sesion
} from './nube'
import { reducirFoto } from './reducirFoto'

const MAX_FOTOS = 5
const CONDICIONES = ['', 'Nuevo', 'Usado', 'Reacondicionado']
const esDemo = new URLSearchParams(location.search).has('demo')

const dinero = (n: number): string =>
  n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
const nombreDe = (e: Pick<EquipoAdmin, 'marca' | 'modelo'>): string =>
  [e.marca, e.modelo].filter(Boolean).join(' ') || 'Equipo sin nombre'

/** Datos de ejemplo para `?demo` (los del catálogo de demostración). */
async function equiposDemo(): Promise<EquipoAdmin[]> {
  const r = await fetch('./demo.json')
  const d = (await r.json()) as { productos: Record<string, unknown>[] }
  return d.productos.map((p, i) => ({
    id: String(p.id),
    marca: String(p.marca ?? ''),
    modelo: String(p.modelo ?? ''),
    procesador: String(p.procesador ?? ''),
    memoriaRAM: String(p.memoriaRAM ?? ''),
    almacenamiento: String(p.almacenamiento ?? ''),
    gpu: String(p.gpu ?? ''),
    color: String(p.color ?? ''),
    categoria: String(p.categoria ?? ''),
    condicion: String(p.condicion ?? ''),
    accesoriosIncluidos: ((p.accesorios as string[]) ?? []).join(', '),
    precioVenta: Number(p.precio ?? 0),
    fotos: i === 2 ? [] : ((p.fotos as Foto[]) ?? []),
    oculto: i === 1,
    manual: false,
    enCatalogo: false
  }))
}

/**
 * Modo administrador del catálogo (`#admin`): entrar con el usuario de la app,
 * subir o quitar equipos, editar sus datos y fotos, y dar de alta equipos
 * nuevos. Todo se guarda en la nube y llega solo a la app de escritorio.
 */
export default function Admin() {
  const [nube, setNube] = useState<Nube | null>(esDemo ? null : nubeReal)
  const [sesion, setSesion] = useState<Sesion | null>(() => (esDemo ? null : leerSesion()))

  useEffect(() => {
    if (esDemo) void equiposDemo().then((e) => setNube(nubeDemo(e)))
  }, [])

  function salir(): void {
    guardarSesion(null)
    setSesion(null)
  }

  if (!nube) return <Cargando />
  return sesion ? (
    <Panel nube={nube} sesion={sesion} onSalir={salir} />
  ) : (
    <Entrar
      nube={nube}
      onEntrar={(s) => {
        if (!esDemo) guardarSesion(s)
        setSesion(s)
      }}
    />
  )
}

function Cargando() {
  return (
    <div className="flex min-h-dvh items-center justify-center text-marino/60">
      <LoaderCircle className="h-6 w-6 animate-spin" />
    </div>
  )
}

const campo =
  'w-full rounded-xl border border-marino/15 bg-white px-3.5 py-2.5 text-[15px] text-marino outline-none transition focus:border-acero focus:ring-4 focus:ring-acero/15'
const etiquetaCampo = 'mb-1 block text-xs font-bold uppercase tracking-wide text-marino/60'
const botonPrimario =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-naranja px-4 py-2.5 font-semibold text-white shadow-lg shadow-naranja/25 transition hover:bg-naranja-oscuro disabled:cursor-not-allowed disabled:opacity-50'
const botonSecundario =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-marino/15 bg-white px-4 py-2.5 font-semibold text-marino transition hover:bg-marino/5 disabled:opacity-50'

function Entrar({ nube, onEntrar }: { nube: Nube; onEntrar: (s: Sesion) => void }) {
  const [usuario, setUsuario] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [entrando, setEntrando] = useState(false)

  async function enviar(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setEntrando(true)
    setError(null)
    try {
      onEntrar(await nube.entrar(usuario, password))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo entrar.')
    } finally {
      setEntrando(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <form
        onSubmit={enviar}
        className="vidrio-fuerte w-full max-w-sm space-y-4 rounded-3xl p-7"
        aria-label="Entrar al administrador"
      >
        <img src="./logo.png" alt="Soluciones en tu Negocio" className="mx-auto h-14 w-auto" />
        <div className="text-center">
          <h1 className="font-display text-xl font-bold">Administrar catálogo</h1>
          <p className="mt-1 text-sm text-marino/65">
            Entra con tu usuario y contraseña de la app.
            {esDemo && ' (Demostración: cualquier usuario sirve.)'}
          </p>
        </div>
        <label className="block">
          <span className={etiquetaCampo}>Usuario</span>
          <input
            className={campo}
            autoComplete="username"
            autoCapitalize="none"
            value={usuario}
            onChange={(e) => setUsuario(e.target.value)}
            required={!esDemo}
          />
        </label>
        <label className="block">
          <span className={etiquetaCampo}>Contraseña</span>
          <input
            className={campo}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required={!esDemo}
          />
        </label>
        {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={entrando} className={`${botonPrimario} w-full`}>
          {entrando && <LoaderCircle className="h-4 w-4 animate-spin" />}
          Entrar
        </button>
        <a href="./" className="block text-center text-sm text-acero hover:underline">
          Volver al catálogo
        </a>
      </form>
    </div>
  )
}

type Filtro = 'todos' | 'visibles' | 'fuera'

function Panel({ nube, sesion, onSalir }: { nube: Nube; sesion: Sesion; onSalir: () => void }) {
  const [equipos, setEquipos] = useState<EquipoAdmin[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [editando, setEditando] = useState<{ equipo: EquipoAdmin; nuevo: boolean } | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)

  function manejar(err: unknown): void {
    if (err instanceof SesionVencida) return onSalir()
    setError(err instanceof Error ? err.message : 'Algo salió mal.')
  }

  async function cargar(): Promise<void> {
    try {
      setEquipos(await nube.equipos(sesion))
      setError(null)
    } catch (err) {
      manejar(err)
    }
  }

  useEffect(() => {
    void cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 3500)
    return () => clearTimeout(t)
  }, [aviso])

  function poner(e: EquipoAdmin): void {
    setEquipos((lista) => {
      const sin = (lista ?? []).filter((x) => x.id !== e.id)
      return [...sin, e]
    })
  }

  async function cambiarVisible(e: EquipoAdmin, visible: boolean): Promise<void> {
    setOcupado(e.id)
    try {
      const r = await nube.guardar(sesion, e.id, { enCatalogo: visible })
      if (r) poner(r)
      setAviso(
        !visible
          ? `${nombreDe(e)} ya no sale en el catálogo.`
          : e.fotos.length === 0
            ? `Agrégale fotos a ${nombreDe(e)} para que salga.`
            : `${nombreDe(e)} ya sale en el catálogo.`
      )
    } catch (err) {
      manejar(err)
    } finally {
      setOcupado(null)
    }
  }

  const lista = useMemo(() => {
    const palabras = busqueda
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .split(/\s+/)
      .filter(Boolean)
    return (equipos ?? [])
      .filter((e) => {
        if (filtro === 'visibles' && !e.enCatalogo) return false
        if (filtro === 'fuera' && e.enCatalogo) return false
        const texto = [e.marca, e.modelo, e.procesador, e.memoriaRAM, e.almacenamiento]
          .join(' ')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
        return palabras.every((p) => texto.includes(p))
      })
      .sort((a, b) => nombreDe(a).localeCompare(nombreDe(b), 'es'))
  }, [equipos, busqueda, filtro])

  const visibles = (equipos ?? []).filter((e) => e.enCatalogo).length

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-marino/10 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <img src="./simbolo.png" alt="" className="h-9 w-9" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold leading-tight">Administrar catálogo</p>
            <p className="truncate text-xs text-marino/60">
              {sesion.nombre}
              {esDemo && ' · demostración, nada se guarda'}
            </p>
          </div>
          <a href="./" target="_blank" rel="noreferrer" className={`${botonSecundario} px-3`}>
            <ExternalLink className="h-4 w-4" />
            <span className="hidden sm:inline">Ver catálogo</span>
          </a>
          <button type="button" onClick={onSalir} className={`${botonSecundario} px-3`}>
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Equipos a la venta</h1>
            <p className="text-sm text-marino/65">
              {equipos
                ? `${visibles} de ${equipos.length} salen en el catálogo. Para salir necesitan fotos.`
                : 'Cargando…'}
            </p>
          </div>
          <button
            type="button"
            className={botonPrimario}
            onClick={() =>
              setEditando({
                nuevo: true,
                equipo: {
                  id: crypto.randomUUID(),
                  marca: '',
                  modelo: '',
                  procesador: '',
                  memoriaRAM: '',
                  almacenamiento: '',
                  gpu: '',
                  color: '',
                  categoria: 'Laptop',
                  condicion: 'Usado',
                  accesoriosIncluidos: '',
                  precioVenta: 0,
                  fotos: [],
                  oculto: false,
                  manual: true,
                  enCatalogo: false
                }
              })
            }
          >
            <Plus className="h-5 w-5" /> Agregar equipo
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-marino/40" />
            <input
              type="search"
              aria-label="Buscar"
              placeholder="Buscar por marca, modelo, procesador…"
              className={`${campo} pl-9`}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </label>
          {(
            [
              ['todos', 'Todos'],
              ['visibles', 'En catálogo'],
              ['fuera', 'Fuera']
            ] as const
          ).map(([id, texto]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filtro === id}
              onClick={() => setFiltro(id)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                filtro === id
                  ? 'bg-marino text-white'
                  : 'border border-marino/15 bg-white text-marino hover:bg-marino/5'
              }`}
            >
              {texto}
            </button>
          ))}
        </div>

        {error && (
          <div className="flex items-start justify-between gap-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button type="button" onClick={() => void cargar()} className="font-semibold underline">
              Reintentar
            </button>
          </div>
        )}

        {!equipos && !error && <Cargando />}
        {equipos && lista.length === 0 && (
          <p className="py-16 text-center text-marino/60">
            {equipos.length === 0 ? 'No hay equipos a la venta.' : 'Sin resultados.'}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((e) => (
            <article
              key={e.id}
              data-testid="admin-equipo"
              className={`vidrio flex flex-col overflow-hidden rounded-2xl transition ${e.enCatalogo ? '' : 'opacity-75'}`}
            >
              <button
                type="button"
                onClick={() => setEditando({ equipo: e, nuevo: false })}
                className="relative aspect-[4/3] bg-marino/5"
                aria-label={`Editar ${nombreDe(e)}`}
              >
                {e.fotos[0] ? (
                  <img
                    src={e.fotos[0].miniatura || e.fotos[0].url}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full flex-col items-center justify-center gap-1 text-sm text-marino/50">
                    <ImagePlus className="h-7 w-7" /> Sin fotos
                  </span>
                )}
              </button>
              <div className="flex flex-1 flex-col gap-1 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display font-bold leading-snug">{nombreDe(e)}</h2>
                  <span className="whitespace-nowrap font-display font-bold text-naranja">
                    {dinero(e.precioVenta)}
                  </span>
                </div>
                <p className="line-clamp-2 text-sm text-marino/60">
                  {[e.procesador.replace(/\s*\(.*\)/, ''), e.memoriaRAM, e.almacenamiento]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <span
                    className={`text-xs font-bold ${e.enCatalogo ? 'text-emerald-600' : 'text-marino/50'}`}
                  >
                    {e.enCatalogo
                      ? e.manual
                        ? 'En catálogo · a mano'
                        : 'En catálogo'
                      : e.oculto
                        ? 'Oculto'
                        : 'Sin fotos'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditando({ equipo: e, nuevo: false })}
                      className="rounded-full p-2 text-marino/70 hover:bg-marino/5"
                      aria-label={`Editar ${nombreDe(e)}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <Interruptor
                      encendido={!e.oculto && (e.enCatalogo || e.manual)}
                      ocupado={ocupado === e.id}
                      etiqueta={`Mostrar ${nombreDe(e)} en el catálogo`}
                      onCambiar={(v) => void cambiarVisible(e, v)}
                    />
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>

      {editando && (
        <Editor
          key={editando.equipo.id}
          nube={nube}
          sesion={sesion}
          equipo={editando.equipo}
          nuevo={editando.nuevo}
          onCerrar={() => setEditando(null)}
          onError={manejar}
          onGuardado={(e, texto) => {
            poner(e)
            setEditando(null)
            setAviso(texto)
          }}
        />
      )}

      {aviso && (
        <div
          role="status"
          className="aparece fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-marino px-5 py-3 text-sm font-semibold text-white shadow-xl"
        >
          {aviso}
        </div>
      )}
    </div>
  )
}

function Interruptor({
  encendido,
  ocupado,
  etiqueta,
  onCambiar
}: {
  encendido: boolean
  ocupado?: boolean
  etiqueta: string
  onCambiar: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={encendido}
      aria-label={etiqueta}
      disabled={ocupado}
      onClick={() => onCambiar(!encendido)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition ${encendido ? 'bg-naranja' : 'bg-marino/20'} ${ocupado ? 'opacity-60' : ''}`}
    >
      <span
        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${encendido ? 'left-[22px]' : 'left-0.5'}`}
      />
    </button>
  )
}

type Formulario = Omit<EquipoAdmin, 'id' | 'oculto' | 'manual' | 'enCatalogo' | 'precioVenta'> & {
  precio: string
  visible: boolean
}

const CAMPOS: { campo: keyof Formulario; texto: string; ejemplo: string; ancho?: boolean }[] = [
  { campo: 'marca', texto: 'Marca', ejemplo: 'Dell, HP, Lenovo, Apple…' },
  { campo: 'modelo', texto: 'Modelo', ejemplo: 'Latitude 5430' },
  {
    campo: 'procesador',
    texto: 'Procesador',
    ejemplo: 'Intel Core i5-1235U (12ª gen, 10 núcleos / 12 hilos, hasta 4.4 GHz)',
    ancho: true
  },
  { campo: 'memoriaRAM', texto: 'Memoria RAM', ejemplo: '16 GB DDR4 3200 MHz' },
  { campo: 'almacenamiento', texto: 'Almacenamiento', ejemplo: '256 GB SSD NVMe' },
  { campo: 'gpu', texto: 'Gráficos', ejemplo: 'Intel Iris Xe (integrada)' },
  { campo: 'color', texto: 'Color', ejemplo: 'Gris' },
  { campo: 'categoria', texto: 'Categoría', ejemplo: 'Laptop' }
]

function Editor({
  nube,
  sesion,
  equipo,
  nuevo,
  onCerrar,
  onGuardado,
  onError
}: {
  nube: Nube
  sesion: Sesion
  equipo: EquipoAdmin
  nuevo: boolean
  onCerrar: () => void
  onGuardado: (e: EquipoAdmin, aviso: string) => void
  onError: (err: unknown) => void
}) {
  const inicial: Formulario = {
    marca: equipo.marca,
    modelo: equipo.modelo,
    procesador: equipo.procesador,
    memoriaRAM: equipo.memoriaRAM,
    almacenamiento: equipo.almacenamiento,
    gpu: equipo.gpu,
    color: equipo.color,
    categoria: equipo.categoria,
    condicion: equipo.condicion,
    accesoriosIncluidos: equipo.accesoriosIncluidos,
    fotos: equipo.fotos,
    precio: equipo.precioVenta ? String(equipo.precioVenta) : '',
    visible: nuevo || (!equipo.oculto && (equipo.enCatalogo || equipo.manual))
  }
  const [f, setF] = useState<Formulario>(inicial)
  const [guardando, setGuardando] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const poner = <K extends keyof Formulario>(k: K, v: Formulario[K]): void =>
    setF((p) => ({ ...p, [k]: v }))
  const precio = Number(f.precio.replace(/[$,\s]/g, ''))
  const precioValido = f.precio.trim() !== '' && Number.isFinite(precio) && precio >= 0
  const puedeGuardar =
    !guardando && !subiendo && precioValido && (f.marca.trim() !== '' || f.modelo.trim() !== '')

  useEffect(() => {
    const alTecla = (e: KeyboardEvent): void => {
      if (e.key === 'Escape' && !guardando && !subiendo) onCerrar()
    }
    window.addEventListener('keydown', alTecla)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', alTecla)
      document.body.style.overflow = ''
    }
  }, [guardando, subiendo, onCerrar])

  async function guardar(): Promise<void> {
    setGuardando(true)
    setError(null)
    // Solo lo que cambió (en un alta, todo).
    const cambios: CambiosEquipo = {}
    for (const { campo } of CAMPOS) {
      const v = (f[campo] as string).trim()
      if (nuevo || v !== (inicial[campo] as string).trim()) {
        ;(cambios as Record<string, unknown>)[campo] = v
      }
    }
    if (nuevo || f.condicion !== inicial.condicion) cambios.condicion = f.condicion
    if (nuevo || f.accesoriosIncluidos.trim() !== inicial.accesoriosIncluidos.trim()) {
      cambios.accesoriosIncluidos = f.accesoriosIncluidos
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .join(', ')
    }
    if (nuevo || precio !== equipo.precioVenta) cambios.precioVenta = precio
    if (nuevo || JSON.stringify(f.fotos) !== JSON.stringify(equipo.fotos)) cambios.fotos = f.fotos
    if (!nuevo && f.visible !== inicial.visible) cambios.enCatalogo = f.visible
    try {
      const r = await nube.guardar(sesion, equipo.id, cambios, nuevo)
      const final = r ?? equipo
      onGuardado(
        final,
        nuevo
          ? f.fotos.length > 0
            ? `${nombreDe(final)} ya sale en el catálogo.`
            : `${nombreDe(final)} guardado. Agrégale fotos para que salga.`
          : 'Cambios guardados.'
      )
    } catch (err) {
      if (err instanceof SesionVencida) return onError(err)
      setError(err instanceof Error ? err.message : 'No se pudo guardar.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={nuevo ? 'Agregar equipo' : `Editar ${nombreDe(equipo)}`}
      className="velo fixed inset-0 z-40 flex items-end justify-center bg-marino-profundo/45 backdrop-blur-md sm:items-center sm:p-6"
      onClick={() => !guardando && !subiendo && onCerrar()}
    >
      <div
        className="vidrio-fuerte aparece flex max-h-[94dvh] w-full max-w-2xl flex-col rounded-t-3xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-marino/10 px-5 py-4 sm:px-7">
          <h2 className="font-display text-lg font-bold">
            {nuevo ? 'Agregar equipo al catálogo' : `Editar ${nombreDe(equipo)}`}
          </h2>
          <button
            type="button"
            onClick={onCerrar}
            disabled={guardando || subiendo}
            aria-label="Cerrar"
            className="rounded-full p-2 hover:bg-marino/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
          <EditorFotos
            nube={nube}
            sesion={sesion}
            equipoId={equipo.id}
            fotos={f.fotos}
            onCambiar={(fotos) => poner('fotos', fotos)}
            onOcupado={setSubiendo}
            onError={onError}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            {CAMPOS.map(({ campo: c, texto, ejemplo, ancho }) => (
              <label key={c} className={`block ${ancho ? 'sm:col-span-2' : ''}`}>
                <span className={etiquetaCampo}>{texto}</span>
                <input
                  className={campo}
                  value={f[c] as string}
                  placeholder={ejemplo}
                  onChange={(e) => poner(c, e.target.value as never)}
                />
              </label>
            ))}
            <label className="block">
              <span className={etiquetaCampo}>Condición</span>
              <select
                className={campo}
                value={f.condicion}
                onChange={(e) => poner('condicion', e.target.value)}
              >
                {CONDICIONES.map((c) => (
                  <option key={c} value={c}>
                    {c || 'Sin especificar'}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={etiquetaCampo}>Precio (MXN)</span>
              <input
                className={campo}
                inputMode="decimal"
                placeholder="4500"
                value={f.precio}
                onChange={(e) => poner('precio', e.target.value)}
              />
              {f.precio.trim() !== '' && !precioValido && (
                <span className="mt-1 block text-xs text-red-600">Escribe solo el número.</span>
              )}
            </label>
            <label className="block sm:col-span-2">
              <span className={etiquetaCampo}>Incluye (separado por comas)</span>
              <textarea
                className={`${campo} min-h-[84px]`}
                placeholder='Pantalla 14", Windows 11, Teclado retroiluminado, Cargador original'
                value={f.accesoriosIncluidos}
                onChange={(e) => poner('accesoriosIncluidos', e.target.value)}
              />
            </label>
          </div>

          {!nuevo && (
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-marino/5 px-4 py-3">
              <div>
                <p className="font-semibold">Mostrar en el catálogo</p>
                <p className="text-sm text-marino/60">
                  {f.fotos.length === 0
                    ? 'Necesita al menos una foto para salir.'
                    : 'Apágalo para ocultarlo sin borrarlo del inventario.'}
                </p>
              </div>
              <Interruptor
                encendido={f.visible}
                etiqueta="Mostrar en el catálogo"
                onCambiar={(v) => poner('visible', v)}
              />
            </div>
          )}

          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        </div>

        <div className="flex gap-3 border-t border-marino/10 px-5 py-4 sm:px-7">
          <button
            type="button"
            className={`${botonSecundario} flex-1`}
            onClick={onCerrar}
            disabled={guardando || subiendo}
          >
            Cancelar
          </button>
          <button
            type="button"
            className={`${botonPrimario} flex-1`}
            disabled={!puedeGuardar}
            onClick={() => void guardar()}
          >
            {guardando && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {subiendo ? 'Subiendo fotos…' : nuevo ? 'Agregar al catálogo' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </div>
  )
}

function EditorFotos({
  nube,
  sesion,
  equipoId,
  fotos,
  onCambiar,
  onOcupado,
  onError
}: {
  nube: Nube
  sesion: Sesion
  equipoId: string
  fotos: Foto[]
  onCambiar: (f: Foto[]) => void
  onOcupado: (v: boolean) => void
  onError: (err: unknown) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const lugares = MAX_FOTOS - fotos.length

  async function agregar(archivos: File[]): Promise<void> {
    const imagenes = archivos.filter((a) => a.type.startsWith('image/'))
    const tomadas = imagenes.slice(0, Math.max(0, lugares))
    setError(
      imagenes.length > tomadas.length
        ? `Caben ${MAX_FOTOS} fotos por equipo; se tomaron las primeras.`
        : null
    )
    if (tomadas.length === 0) return
    setSubiendo(tomadas.length)
    onOcupado(true)
    let actuales = fotos
    try {
      for (const archivo of tomadas) {
        const [grande, miniatura] = await Promise.all([
          reducirFoto(archivo, { maximo: 1280, calidad: 0.8, limite: 230_000 }),
          reducirFoto(archivo, { maximo: 480, calidad: 0.72, limite: 45_000 })
        ])
        const foto = await nube.subirFoto(sesion, equipoId, grande, miniatura)
        actuales = [...actuales, foto]
        onCambiar(actuales)
        setSubiendo((n) => n - 1)
      }
    } catch (err) {
      if (err instanceof SesionVencida) onError(err)
      else setError(err instanceof Error ? err.message : 'No se pudo subir la foto.')
    } finally {
      setSubiendo(0)
      onOcupado(false)
      if (input.current) input.current.value = ''
    }
  }

  function mover(i: number, delta: number): void {
    const j = i + delta
    if (j < 0 || j >= fotos.length) return
    const nuevas = [...fotos]
    ;[nuevas[i], nuevas[j]] = [nuevas[j]!, nuevas[i]!]
    onCambiar(nuevas)
  }

  const flecha =
    'flex h-7 w-7 items-center justify-center rounded-full bg-marino-profundo/70 text-white disabled:opacity-30'

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        void agregar([...e.dataTransfer.files])
      }}
    >
      <p className={etiquetaCampo}>Fotos · la primera es la portada</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {fotos.map((foto, i) => (
          <div
            key={foto.url}
            className="group relative aspect-square overflow-hidden rounded-xl bg-marino/5"
          >
            <img src={foto.miniatura || foto.url} alt="" className="h-full w-full object-cover" />
            {i === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded-full bg-naranja px-2 py-0.5 text-[11px] font-bold text-white">
                Portada
              </span>
            )}
            <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between">
              <button
                type="button"
                className={flecha}
                aria-label="Mover a la izquierda"
                disabled={i === 0}
                onClick={() => mover(i, -1)}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                className={flecha}
                aria-label="Quitar foto"
                onClick={() => onCambiar(fotos.filter((_, k) => k !== i))}
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                className={flecha}
                aria-label="Mover a la derecha"
                disabled={i === fotos.length - 1}
                onClick={() => mover(i, 1)}
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        {Array.from({ length: subiendo }, (_, i) => (
          <div
            key={`s${i}`}
            className="flex aspect-square items-center justify-center rounded-xl bg-marino/5"
          >
            <LoaderCircle className="h-6 w-6 animate-spin text-acero" />
          </div>
        ))}
        {lugares - subiendo > 0 && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={subiendo > 0}
            className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-marino/20 text-xs font-semibold text-marino/60 transition hover:border-acero hover:text-acero"
          >
            <ImagePlus className="h-6 w-6" />
            Agregar
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => void agregar([...(e.target.files ?? [])])}
      />
      <p className="mt-1.5 text-xs text-marino/50">
        {fotos.length} de {MAX_FOTOS} · se reducen solas antes de subir.
      </p>
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  )
}
