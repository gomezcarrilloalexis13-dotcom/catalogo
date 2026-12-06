import { useCallback, useEffect, useRef, useState } from 'react'
import type { Catalogo } from './logica'

/** La función pública de Supabase. `?demo` usa datos de ejemplo (solo para probar el diseño). */
const URL_CATALOGO =
  import.meta.env.VITE_CATALOGO_URL ?? 'https://kdoxcdypcwzxhzbdmnor.functions.supabase.co/catalogo'
const CADA_MS = 15_000

export interface EstadoCatalogo {
  catalogo: Catalogo | null
  error: string | null
  /** Cuándo se confirmó que lo que se ve es lo último. */
  revisado: Date | null
  /** Ids que aparecieron en la última actualización (para resaltarlos). */
  nuevos: Set<string>
}

/**
 * Trae el catálogo y lo vuelve a pedir cada 15 s y al volver a la pestaña: lo
 * vendido desaparece y lo nuevo aparece sin recargar. Con ETag, si nada cambió
 * la respuesta va vacía y no se redibuja nada.
 */
export function useCatalogo(): EstadoCatalogo {
  const [estado, setEstado] = useState<EstadoCatalogo>({
    catalogo: null,
    error: null,
    revisado: null,
    nuevos: new Set()
  })
  const etag = useRef<string | null>(null)
  const actual = useRef<Catalogo | null>(null)

  const traer = useCallback(async () => {
    const demo = new URLSearchParams(location.search).has('demo')
    try {
      const res = await fetch(demo ? './demo.json' : URL_CATALOGO, {
        headers: etag.current && !demo ? { 'If-None-Match': etag.current } : {},
        cache: 'no-cache'
      })
      if (res.status === 304) {
        setEstado((e) => ({ ...e, error: null, revisado: new Date() }))
        return
      }
      if (!res.ok) throw new Error(String(res.status))
      const datos = (await res.json()) as Catalogo & { ok?: boolean }
      etag.current = res.headers.get('ETag')
      const antes = new Set(actual.current?.productos.map((p) => p.id) ?? [])
      const nuevos = actual.current
        ? new Set(datos.productos.filter((p) => !antes.has(p.id)).map((p) => p.id))
        : new Set<string>()
      actual.current = datos
      setEstado({ catalogo: datos, error: null, revisado: new Date(), nuevos })
    } catch {
      setEstado((e) => ({
        ...e,
        error: e.catalogo
          ? 'Sin conexión: mostrando lo último que se cargó.'
          : 'No se pudo cargar el catálogo. Revisa tu conexión.'
      }))
    }
  }, [])

  useEffect(() => {
    void traer()
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') void traer()
    }, CADA_MS)
    const alVolver = (): void => {
      if (document.visibilityState === 'visible') void traer()
    }
    document.addEventListener('visibilitychange', alVolver)
    window.addEventListener('online', alVolver)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', alVolver)
      window.removeEventListener('online', alVolver)
    }
  }, [traer])

  return estado
}
