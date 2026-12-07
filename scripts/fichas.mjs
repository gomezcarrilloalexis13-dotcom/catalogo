// Después de compilar: una página chica por equipo en dist/p/<id>/index.html.
//
// Sirve para la vista previa al compartir un link por WhatsApp o Facebook: esos
// sitios no ejecutan JavaScript, solo leen las etiquetas og:* del HTML. Cada
// página lleva la foto, el nombre y el precio del equipo y, en el navegador,
// abre la ficha en el catálogo (#/p/<id>).
//
// El inventario cambia en vivo; GitHub Actions vuelve a publicar cada 30 min
// (ver .github/workflows/publicar.yml). Un equipo recién dado de alta que aún
// no tiene página cae en 404.html, que también abre su ficha (sin vista previa).
//
// Si no se puede leer el catálogo, no falla la publicación: solo avisa.

import { mkdir, writeFile } from 'node:fs/promises'

const URL_CATALOGO =
  process.env.VITE_CATALOGO_URL ?? 'https://kdoxcdypcwzxhzbdmnor.functions.supabase.co/catalogo'
const SITIO = process.env.SITIO_URL ?? 'https://solucionesentunegociogroup.github.io/catalogo/'
const DIST = new URL('../dist/', import.meta.url)

const dinero = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 0
})

const esc = (t) =>
  String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function nombre(p) {
  if (!p.marca) return p.modelo
  return p.modelo.toLowerCase().startsWith(p.marca.toLowerCase()) ? p.modelo : `${p.marca} ${p.modelo}`
}

/** Solo ids seguros como carpeta (los de la caja son UUID). */
const idValido = (id) => typeof id === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(id)

export function paginaFicha(p, negocio) {
  const titulo = nombre(p)
  const precio = p.precio !== null && p.precio !== undefined ? dinero.format(p.precio) : null
  const detalle = [p.procesador, p.memoriaRAM, p.almacenamiento, p.gpu].filter(Boolean).join(' · ')
  const descripcion = [precio, detalle, p.condicion].filter(Boolean).join(' · ')
  const foto = p.fotos?.[0]?.url ?? p.foto ?? `${SITIO}banner.jpg`
  const url = `${SITIO}p/${p.id}/`
  const destino = `../../#/p/${encodeURIComponent(p.id)}`
  const tienda = negocio?.nombre || 'Soluciones en tu Negocio'
  return `<!doctype html>
<html lang="es-MX">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(titulo)}${precio ? ` · ${esc(precio)}` : ''} · ${esc(tienda)}</title>
<meta name="description" content="${esc(descripcion)}" />
<meta property="og:type" content="product" />
<meta property="og:site_name" content="${esc(tienda)}" />
<meta property="og:title" content="${esc(titulo)}${precio ? ` · ${esc(precio)}` : ''}" />
<meta property="og:description" content="${esc(descripcion)}" />
<meta property="og:image" content="${esc(foto)}" />
<meta property="og:url" content="${esc(url)}" />
<meta property="og:locale" content="es_MX" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" type="image/png" href="../../simbolo.png" />
<script>location.replace(${JSON.stringify(destino)})</script>
</head>
<body style="font-family:system-ui,sans-serif;text-align:center;padding:40px;color:#17324d">
<p>Abriendo <a href="${esc(destino)}">${esc(titulo)}</a>…</p>
</body>
</html>
`
}

async function main() {
  let catalogo
  try {
    const res = await fetch(URL_CATALOGO, { headers: { accept: 'application/json' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    catalogo = await res.json()
  } catch (e) {
    console.warn(`fichas: no se pudo leer el catálogo (${e.message}); se publica sin vistas previas.`)
    return
  }
  const productos = (catalogo.productos ?? []).filter((p) => idValido(p.id))
  for (const p of productos) {
    const carpeta = new URL(`p/${p.id}/`, DIST)
    await mkdir(carpeta, { recursive: true })
    await writeFile(new URL('index.html', carpeta), paginaFicha(p, catalogo.negocio))
  }
  console.log(`fichas: ${productos.length} páginas para compartir.`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
