/** Lo que entrega la función pública `catalogo` (ver supabase/functions/catalogo/core.ts). */
export interface Producto {
  id: string
  marca: string
  modelo: string
  categoria: string | null
  condicion: string | null
  sku: string | null
  precio: number | null
  piezas: number
  procesador: string | null
  memoriaRAM: string | null
  almacenamiento: string | null
  gpu: string | null
  color: string | null
  accesorios: string[]
  alta: string | null
  /** La foto principal en chico (la de la tarjeta), o null si el equipo no tiene. */
  foto?: string | null
  /** Hasta 5 fotos: grande para la ficha y miniatura. */
  fotos?: { url: string; miniatura: string }[]
}

/** Las fotos de la ficha (grande + miniatura); con solo la foto anterior, esa. */
export function fotosDe(p: Producto): { url: string; miniatura: string }[] {
  if (p.fotos && p.fotos.length > 0) return p.fotos
  return p.foto ? [{ url: p.foto, miniatura: p.foto }] : []
}

export interface Servicio {
  id: string
  nombre: string
  precio: number | null
}

export interface Catalogo {
  negocio: { nombre: string; telefono: string; domicilio: string; correo: string }
  productos: Producto[]
  servicios: Servicio[]
  version: string
}

export const dinero = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 0
})

/** «Lenovo ThinkPad T480» (sin repetir la marca si el modelo ya la trae). */
export function nombreProducto(p: Pick<Producto, 'marca' | 'modelo'>): string {
  if (!p.marca) return p.modelo
  return p.modelo.toLowerCase().startsWith(p.marca.toLowerCase())
    ? p.modelo
    : `${p.marca} ${p.modelo}`
}

/**
 * La versión corta de una característica para la tarjeta: sin el detalle entre
 * paréntesis del final («Intel Core i5-1135G7 (11ª gen, 4 núcleos…)» → «Intel
 * Core i5-1135G7»). La ficha muestra el texto completo.
 */
export function resumen(texto: string): string {
  const corto = texto.replace(/\s*\([^()]*\)\s*$/, '').trim()
  return corto || texto
}

/** Las características que SÍ están capturadas (no se inventa ninguna). */
export function especificaciones(p: Producto): [string, string][] {
  const filas: [string, string | null][] = [
    ['Procesador', p.procesador],
    ['Memoria RAM', p.memoriaRAM],
    ['Almacenamiento', p.almacenamiento],
    ['Tarjeta gráfica', p.gpu],
    ['Color', p.color],
    ['Condición', p.condicion],
    ['Código', p.sku]
  ]
  return filas.filter((f): f is [string, string] => f[1] !== null)
}

function sinAcentos(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
}

export type Orden = 'recientes' | 'menor' | 'mayor'

export interface Filtros {
  texto: string
  categoria: string | null
  condicion: string | null
  marca: string | null
  precioMax: number | null
  orden: Orden
}

export const filtrosVacios: Filtros = {
  texto: '',
  categoria: null,
  condicion: null,
  marca: null,
  precioMax: null,
  orden: 'recientes'
}

/** Busca por nombre, marca, modelo, código, categoría, procesador, capacidad… */
export function filtrar(productos: Producto[], f: Filtros): Producto[] {
  const palabras = sinAcentos(f.texto).split(/\s+/).filter(Boolean)
  const lista = productos.filter((p) => {
    if (f.categoria && p.categoria !== f.categoria) return false
    if (f.condicion && p.condicion !== f.condicion) return false
    if (f.marca && p.marca !== f.marca) return false
    if (f.precioMax !== null && (p.precio === null || p.precio > f.precioMax)) return false
    if (palabras.length === 0) return true
    const todo = sinAcentos(
      [
        p.marca,
        p.modelo,
        p.sku,
        p.categoria,
        p.condicion,
        p.procesador,
        p.memoriaRAM,
        p.almacenamiento,
        p.gpu
      ]
        .filter(Boolean)
        .join(' ')
    )
    const junto = todo.replace(/\s+/g, '')
    return palabras.every((w) => todo.includes(w) || junto.includes(w))
  })
  if (f.orden === 'recientes') return lista
  const signo = f.orden === 'menor' ? 1 : -1
  // Sin precio al final, en los dos órdenes.
  return [...lista].sort((a, b) => {
    if (a.precio === null) return 1
    if (b.precio === null) return -1
    return (a.precio - b.precio) * signo
  })
}

/** Valores distintos con cuántos hay de cada uno (para chips y filtros). */
export function conteo(
  productos: Producto[],
  campo: 'categoria' | 'condicion' | 'marca'
): [string, number][] {
  const m = new Map<string, number>()
  for (const p of productos) {
    const v = p[campo]
    if (v) m.set(v, (m.get(v) ?? 0) + 1)
  }
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
}

/** Número para wa.me: México con 52 si viene a 10 dígitos. Vacío si no sirve. */
export function numeroWhatsApp(telefono: string): string {
  const d = telefono.replace(/\D/g, '')
  if (d.length === 10) return `52${d}`
  if (d.length === 12 && d.startsWith('52')) return d
  if (d.length === 13 && d.startsWith('521')) return `52${d.slice(3)}`
  return ''
}

export interface Renglon {
  producto: Producto
  cantidad: number
}

/** Mensaje de cotización: producto, modelo, precio y enlace de cada renglón. */
export function mensajeCotizacion(
  renglones: Renglon[],
  comentario: string,
  enlaceDe: (p: Producto) => string
): string {
  const lineas = ['¡Hola! Me gustaría cotizar:', '']
  for (const { producto: p, cantidad } of renglones) {
    const precio = p.precio !== null ? ` — ${dinero.format(p.precio)} c/u` : ''
    lineas.push(`• ${cantidad} × ${nombreProducto(p)}${p.sku ? ` (código ${p.sku})` : ''}${precio}`)
    lineas.push(`  ${enlaceDe(p)}`)
  }
  const total = renglones.reduce((a, r) => a + (r.producto.precio ?? 0) * r.cantidad, 0)
  if (total > 0 && renglones.every((r) => r.producto.precio !== null)) {
    lineas.push('', `Total aproximado: ${dinero.format(total)}`)
  }
  if (comentario.trim()) lineas.push('', `Comentarios: ${comentario.trim()}`)
  return lineas.join('\n')
}

export function mensajeProducto(p: Producto, enlace: string): string {
  const precio = p.precio !== null ? ` (${dinero.format(p.precio)})` : ''
  return `¡Hola! Me interesa ${nombreProducto(p)}${precio}. ¿Sigue disponible?\n${enlace}`
}

export function urlWhatsApp(numero: string, mensaje: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`
}

export const POR_PAGINA = 50

export interface Pagina<T> {
  items: T[]
  /** 1, 2, 3… (ya ajustada si se pidió una que no existe). */
  pagina: number
  paginas: number
  /** Posición del primero y del último que se ven (1-based); 0 si no hay. */
  desde: number
  hasta: number
  total: number
}

/** Corta la lista en páginas. Si la página pedida ya no existe (se vendieron equipos), va a la última. */
export function paginar<T>(lista: T[], pagina: number, porPagina = POR_PAGINA): Pagina<T> {
  const total = lista.length
  const paginas = Math.max(1, Math.ceil(total / porPagina))
  const actual = Math.min(Math.max(1, Math.floor(pagina) || 1), paginas)
  const inicio = (actual - 1) * porPagina
  const items = lista.slice(inicio, inicio + porPagina)
  return {
    items,
    pagina: actual,
    paginas,
    desde: total === 0 ? 0 : inicio + 1,
    hasta: inicio + items.length,
    total
  }
}

/**
 * Botones de página a mostrar: siempre la primera, la última y las vecinas de
 * la actual; '…' donde se saltan. Ej.: 1 … 4 5 6 … 12.
 */
export function botonesPagina(actual: number, paginas: number): (number | '…')[] {
  const set = new Set([1, paginas, actual - 1, actual, actual + 1])
  const nums = [...set].filter((n) => n >= 1 && n <= paginas).sort((a, b) => a - b)
  const res: (number | '…')[] = []
  for (const n of nums) {
    const previo = res[res.length - 1]
    if (typeof previo === 'number' && n - previo === 2) res.push(previo + 1)
    else if (typeof previo === 'number' && n - previo > 2) res.push('…')
    res.push(n)
  }
  return res
}

/** Para la portada: los equipos con foto de mayor precio (los más llamativos). */
export function destacados(productos: Producto[], n = 3): Producto[] {
  return productos
    .filter((p) => fotosDe(p).length > 0)
    .sort((a, b) => (b.precio ?? 0) - (a.precio ?? 0))
    .slice(0, n)
}

/** El precio más bajo publicado (para «desde $…»), o null si no hay precios. */
export function precioDesde(productos: Producto[]): number | null {
  const precios = productos.map((p) => p.precio).filter((x): x is number => x !== null && x > 0)
  return precios.length > 0 ? Math.min(...precios) : null
}

export type TipoServicio =
  | 'diagnostico'
  | 'sistema'
  | 'programas'
  | 'limpieza'
  | 'virus'
  | 'datos'
  | 'pantalla'
  | 'teclado'
  | 'bateria'
  | 'disco'
  | 'memoria'
  | 'ventilador'
  | 'carga'
  | 'bisagras'
  | 'tarjeta'
  | 'red'
  | 'otro'

/** De qué trata un servicio (por su nombre), para ponerle su ícono. */
export function tipoServicio(nombre: string): TipoServicio {
  const n = nombre.toLowerCase()
  const reglas: [RegExp, TipoServicio][] = [
    [/diagn/, 'diagnostico'],
    [/virus/, 'virus'],
    [/respaldo|recupera/, 'datos'],
    [/limpieza|pasta/, 'limpieza'],
    [/programa/, 'programas'],
    [/windows|macos|formate|sistema/, 'sistema'],
    [/pantalla|display/, 'pantalla'],
    [/teclado/, 'teclado'],
    [/bater/, 'bateria'],
    [/disco|ssd/, 'disco'],
    [/memoria|ram/, 'memoria'],
    [/ventilador/, 'ventilador'],
    [/carga/, 'carga'],
    [/bisagra/, 'bisagras'],
    [/tarjeta madre|placa/, 'tarjeta'],
    [/red|impresora|wifi/, 'red']
  ]
  return reglas.find(([r]) => r.test(n))?.[1] ?? 'otro'
}
