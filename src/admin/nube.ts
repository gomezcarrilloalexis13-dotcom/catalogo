/**
 * Cómo habla el modo administrador con la nube: las mismas Edge Functions que
 * la app (`login`, `api`, `fotos`), con el usuario y la contraseña de siempre.
 * Ninguna llave viaja al navegador: el permiso es el pase (JWT de 12 h) que da
 * `login`, guardado solo en esta pestaña (sessionStorage).
 *
 * `?demo` usa una nube de mentira en memoria para probar sin tocar nada real.
 */

export interface Foto {
  url: string
  miniatura: string
}

export interface EquipoAdmin {
  id: string
  marca: string
  modelo: string
  procesador: string
  memoriaRAM: string
  almacenamiento: string
  gpu: string
  color: string
  categoria: string
  condicion: string
  accesoriosIncluidos: string
  precioVenta: number
  fotos: Foto[]
  oculto: boolean
  manual: boolean
  /** Sale en el catálogo ahora mismo (no oculto y con fotos). */
  enCatalogo: boolean
}

export type CambiosEquipo = Partial<
  Omit<EquipoAdmin, 'id' | 'oculto' | 'manual' | 'enCatalogo'> & { enCatalogo: boolean }
>

export interface Sesion {
  token: string
  nombre: string
  expira: number
}

export interface Nube {
  entrar(usuario: string, password: string): Promise<Sesion>
  equipos(s: Sesion): Promise<EquipoAdmin[]>
  guardar(
    s: Sesion,
    id: string,
    cambios: CambiosEquipo,
    nuevo?: boolean
  ): Promise<EquipoAdmin | null>
  subirFoto(s: Sesion, equipoId: string, grande: Blob, miniatura: Blob): Promise<Foto>
}

export class SesionVencida extends Error {
  constructor() {
    super('Tu sesión venció. Vuelve a entrar.')
  }
}

const BASE =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ??
  'https://kdoxcdypcwzxhzbdmnor.supabase.co'
const TIEMPO_MS = 30_000
const TIEMPO_FOTO_MS = 90_000
const CLAVE = 'catalogo-admin-sesion'

async function llamar(
  funcion: 'login' | 'api' | 'fotos',
  cuerpo: unknown,
  token?: string
): Promise<Record<string, unknown>> {
  const esForm = cuerpo instanceof FormData
  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), esForm ? TIEMPO_FOTO_MS : TIEMPO_MS)
  let res: Response
  try {
    res = await fetch(`${BASE}/functions/v1/${funcion}`, {
      method: 'POST',
      headers: {
        ...(esForm ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: esForm ? cuerpo : JSON.stringify(cuerpo),
      signal: control.signal
    })
  } catch {
    throw new Error('Sin conexión con la nube. Revisa tu internet e inténtalo de nuevo.')
  } finally {
    clearTimeout(reloj)
  }
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (res.status === 401 && funcion !== 'login') throw new SesionVencida()
  if (!res.ok || json.ok === false) {
    throw new Error(typeof json.error === 'string' ? json.error : `Error ${res.status}`)
  }
  return json
}

export const nubeReal: Nube = {
  async entrar(usuario, password) {
    const r = await llamar('login', { nombreUsuario: usuario.trim(), password })
    const u = (r.usuario ?? {}) as Record<string, unknown>
    if (u.rol === 'Técnico') throw new Error('Tu usuario no puede editar el catálogo.')
    return {
      token: String(r.token),
      nombre: String(u.nombreCompleto || u.nombreUsuario || usuario),
      expira: Date.now() + 12 * 3600 * 1000
    }
  },
  async equipos(s) {
    const r = await llamar('api', { accion: 'catalogo:equipos' }, s.token)
    return (r.equipos as EquipoAdmin[]) ?? []
  },
  async guardar(s, id, cambios, nuevo = false) {
    const r = await llamar(
      'api',
      { accion: 'catalogo:guardar', datos: { id, nuevo, cambios } },
      s.token
    )
    return (r.equipo as EquipoAdmin) ?? null
  },
  async subirFoto(s, equipoId, grande, miniatura) {
    const form = new FormData()
    form.set('accion', 'subir')
    form.set('equipoId', equipoId)
    form.set('grande', grande, 'grande.jpg')
    form.set('miniatura', miniatura, 'miniatura.jpg')
    const r = await llamar('fotos', form, s.token)
    return { url: String(r.url), miniatura: String(r.miniatura) }
  }
}

export function leerSesion(): Sesion | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null') as Sesion | null
    return s && s.token && s.expira > Date.now() + 60_000 ? s : null
  } catch {
    return null
  }
}

export function guardarSesion(s: Sesion | null): void {
  if (s) sessionStorage.setItem(CLAVE, JSON.stringify(s))
  else sessionStorage.removeItem(CLAVE)
}

/** Lo que se ve de un equipo según sus datos (igual que decide la función `catalogo`). */
export function recalcular(e: EquipoAdmin): EquipoAdmin {
  return { ...e, enCatalogo: !e.oculto && e.fotos.length > 0 }
}

/** Nube de mentira para `?demo`: nada sale del navegador. */
export function nubeDemo(inicial: EquipoAdmin[]): Nube {
  const tabla = new Map(inicial.map((e) => [e.id, recalcular(e)]))
  const espera = (): Promise<void> => new Promise((r) => setTimeout(r, 250))
  return {
    async entrar(usuario) {
      await espera()
      return { token: 'demo', nombre: usuario || 'Demo', expira: Date.now() + 3600_000 }
    },
    async equipos() {
      await espera()
      return [...tabla.values()]
    },
    async guardar(_s, id, cambios, nuevo) {
      await espera()
      const previo = tabla.get(id)
      if (nuevo && previo) throw new Error('Ese equipo ya existe.')
      if (!nuevo && !previo) throw new Error('Ese equipo ya no está a la venta.')
      const base: EquipoAdmin = previo ?? {
        id,
        marca: '',
        modelo: '',
        procesador: '',
        memoriaRAM: '',
        almacenamiento: '',
        gpu: '',
        color: '',
        categoria: '',
        condicion: '',
        accesoriosIncluidos: '',
        precioVenta: 0,
        fotos: [],
        oculto: false,
        manual: true,
        enCatalogo: false
      }
      const { enCatalogo, ...resto } = cambios
      const e: EquipoAdmin = { ...base, ...resto }
      if (enCatalogo === true) Object.assign(e, { manual: true, oculto: false })
      if (enCatalogo === false) Object.assign(e, { manual: false, oculto: true })
      const final = recalcular(e)
      tabla.set(id, final)
      return final
    },
    async subirFoto(_s, _id, grande, miniatura) {
      await espera()
      return { url: URL.createObjectURL(grande), miniatura: URL.createObjectURL(miniatura) }
    }
  }
}
