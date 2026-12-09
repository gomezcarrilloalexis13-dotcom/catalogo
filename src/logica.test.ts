import { describe, expect, it } from 'vitest'
import {
  resumen,
  botonesPagina,
  destacados,
  precioDesde,
  tipoServicio,
  conteo,
  especificaciones,
  filtrar,
  filtrosVacios,
  fotosDe,
  mensajeCotizacion,
  nombreProducto,
  numeroWhatsApp,
  paginar,
  type Producto
} from './logica'

function prod(id: string, extra: Partial<Producto> = {}): Producto {
  return {
    id,
    marca: 'Lenovo',
    modelo: 'ThinkPad T480',
    categoria: 'Laptop',
    condicion: 'Usado',
    sku: null,
    precio: 6500,
    piezas: 1,
    procesador: null,
    memoriaRAM: null,
    almacenamiento: null,
    gpu: null,
    color: null,
    accesorios: [],
    alta: null,
    ...extra
  }
}

describe('catálogo: lógica', () => {
  it('nombre sin repetir la marca', () => {
    expect(nombreProducto({ marca: 'Lenovo', modelo: 'ThinkPad' })).toBe('Lenovo ThinkPad')
    expect(nombreProducto({ marca: 'Apple', modelo: 'Apple iPhone 13' })).toBe('Apple iPhone 13')
    expect(nombreProducto({ marca: '', modelo: 'Cable' })).toBe('Cable')
  })

  it('solo muestra las características capturadas', () => {
    const filas = especificaciones(prod('a', { procesador: 'i5', condicion: null }))
    expect(filas).toEqual([['Procesador', 'i5']])
  })

  it('busca sin acentos, por varias palabras y por especificación', () => {
    const lista = [
      prod('a', { procesador: 'Intel Core i5', memoriaRAM: '8 GB' }),
      prod('b', {
        marca: 'Apple',
        modelo: 'MacBook Air',
        categoria: 'Laptop',
        condicion: 'Reacondicionado'
      }),
      prod('c', { marca: 'Steren', modelo: 'Cable HDMI', categoria: 'Accesorio', sku: '7501' })
    ]
    const ids = (texto: string) => filtrar(lista, { ...filtrosVacios, texto }).map((p) => p.id)
    expect(ids('core i5')).toEqual(['a'])
    expect(ids('8gb')).toEqual(['a'])
    expect(ids('MACBOOK')).toEqual(['b'])
    expect(ids('accesorió')).toEqual(['c'])
    expect(ids('7501')).toEqual(['c'])
    expect(ids('')).toEqual(['a', 'b', 'c'])
  })

  it('filtra por categoría, condición, marca y precio; ordena dejando "Cotizar" al final', () => {
    const lista = [
      prod('a', { precio: 900 }),
      prod('b', { precio: null }),
      prod('c', { precio: 300, condicion: 'Nuevo', marca: 'HP' })
    ]
    expect(filtrar(lista, { ...filtrosVacios, condicion: 'Nuevo' }).map((p) => p.id)).toEqual(['c'])
    expect(filtrar(lista, { ...filtrosVacios, marca: 'Lenovo' }).map((p) => p.id)).toEqual([
      'a',
      'b'
    ])
    expect(filtrar(lista, { ...filtrosVacios, precioMax: 500 }).map((p) => p.id)).toEqual(['c'])
    expect(filtrar(lista, { ...filtrosVacios, orden: 'menor' }).map((p) => p.id)).toEqual([
      'c',
      'a',
      'b'
    ])
    expect(filtrar(lista, { ...filtrosVacios, orden: 'mayor' }).map((p) => p.id)).toEqual([
      'a',
      'c',
      'b'
    ])
  })

  it('cuenta categorías de mayor a menor', () => {
    const lista = [prod('a'), prod('b'), prod('c', { categoria: 'Celular' })]
    expect(conteo(lista, 'categoria')).toEqual([
      ['Laptop', 2],
      ['Celular', 1]
    ])
  })

  it('número de WhatsApp de México', () => {
    expect(numeroWhatsApp('686 123 4567')).toBe('526861234567')
    expect(numeroWhatsApp('+52 1 686 123 4567')).toBe('526861234567')
    expect(numeroWhatsApp('123')).toBe('')
  })

  it('mensaje de cotización con total solo si todo tiene precio', () => {
    const enlace = (p: Producto) => `https://x/#/p/${p.id}`
    const con = mensajeCotizacion([{ producto: prod('a'), cantidad: 2 }], 'Para mañana', enlace)
    expect(con).toContain('2 × Lenovo ThinkPad T480')
    expect(con).toContain('https://x/#/p/a')
    expect(con).toMatch(/Total aproximado: \$13,000/)
    expect(con).toContain('Comentarios: Para mañana')
    const sin = mensajeCotizacion(
      [
        { producto: prod('a'), cantidad: 1 },
        { producto: prod('b', { precio: null }), cantidad: 1 }
      ],
      '',
      enlace
    )
    expect(sin).not.toContain('Total')
  })

  it('reparte en páginas de 50 y ajusta una página que ya no existe', () => {
    const lista = Array.from({ length: 254 }, (_, i) => i + 1)
    const p1 = paginar(lista, 1)
    expect([p1.items.length, p1.paginas, p1.desde, p1.hasta]).toEqual([50, 6, 1, 50])
    const ult = paginar(lista, 6)
    expect([ult.items.length, ult.desde, ult.hasta, ult.items[0]]).toEqual([4, 251, 254, 251])
    expect(paginar(lista, 99).pagina).toBe(6)
    expect(paginar(lista, 0).pagina).toBe(1)
    const vacia = paginar([], 3)
    expect([vacia.pagina, vacia.paginas, vacia.desde, vacia.hasta]).toEqual([1, 1, 0, 0])
  })

  it('botones de página con saltos', () => {
    expect(botonesPagina(1, 1)).toEqual([1])
    expect(botonesPagina(1, 6)).toEqual([1, 2, '…', 6])
    expect(botonesPagina(3, 6)).toEqual([1, 2, 3, 4, 5, 6])
    expect(botonesPagina(5, 12)).toEqual([1, '…', 4, 5, 6, '…', 12])
    expect(botonesPagina(6, 6)).toEqual([1, '…', 5, 6])
  })
})

describe('fotosDe', () => {
  const base: Producto = {
    id: 'a',
    marca: '',
    modelo: '',
    categoria: null,
    condicion: null,
    sku: null,
    precio: null,
    piezas: 1,
    procesador: null,
    memoriaRAM: null,
    almacenamiento: null,
    gpu: null,
    color: null,
    accesorios: [],
    alta: null
  }

  it('usa las fotos de Storage; si no hay, la foto anterior; si no, ninguna', () => {
    const fotos = [
      { url: 'g1', miniatura: 'm1' },
      { url: 'g2', miniatura: 'm2' }
    ]
    expect(fotosDe({ ...base, foto: 'm1', fotos })).toEqual(fotos)
    expect(fotosDe({ ...base, foto: 'vieja' })).toEqual([{ url: 'vieja', miniatura: 'vieja' }])
    expect(fotosDe({ ...base, foto: null, fotos: [] })).toEqual([])
  })
})

describe('portada y servicios', () => {
  const p = (id: string, precio: number | null, foto: string | null): Producto =>
    ({ id, marca: '', modelo: id, categoria: null, condicion: null, sku: null, precio, piezas: 1,
      procesador: null, memoriaRAM: null, almacenamiento: null, gpu: null, color: null,
      accesorios: [], alta: null, foto, fotos: [] }) as Producto
  it('destacados: los de mayor precio con foto; desde: el más barato', () => {
    const lista = [p('a', 3000, 'f'), p('b', 9000, null), p('c', 12000, 'f'), p('d', 5000, 'f')]
    expect(destacados(lista, 2).map((x) => x.id)).toEqual(['c', 'd'])
    expect(precioDesde(lista)).toBe(3000)
    expect(precioDesde([p('x', null, null)])).toBeNull()
  })
  it('cada servicio con su tipo (para el ícono)', () => {
    expect(tipoServicio('Formateo e instalación de Windows')).toBe('sistema')
    expect(tipoServicio('Instalación de programas')).toBe('programas')
    expect(tipoServicio('Limpieza interna y cambio de pasta térmica')).toBe('limpieza')
    expect(tipoServicio('Cambio de disco a SSD')).toBe('disco')
    expect(tipoServicio('Ampliación de memoria RAM')).toBe('memoria')
    expect(tipoServicio('Reparación de centro de carga')).toBe('carga')
    expect(tipoServicio('Reparación de tarjeta madre')).toBe('tarjeta')
    expect(tipoServicio('Configuración de red o impresora')).toBe('red')
    expect(tipoServicio('Recuperación de datos')).toBe('datos')
    expect(tipoServicio('Algo raro')).toBe('otro')
  })
})

describe('resumen', () => {
  it('quita el detalle entre paréntesis del final', () => {
    expect(resumen('Intel Core i5-1135G7 (11ª gen, 4 núcleos / 8 hilos, hasta 4.2 GHz)')).toBe(
      'Intel Core i5-1135G7'
    )
    expect(resumen('Intel Iris Xe (integrada)')).toBe('Intel Iris Xe')
    expect(resumen('8 GB (5.92 GB utilizables)')).toBe('8 GB')
  })
  it('deja igual lo que no trae paréntesis', () => {
    expect(resumen('16 GB DDR4 3200 MHz')).toBe('16 GB DDR4 3200 MHz')
    expect(resumen('(integrada)')).toBe('(integrada)')
  })
})
