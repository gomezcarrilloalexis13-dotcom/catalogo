import { describe, expect, it } from 'vitest'
import {
  conteo,
  especificaciones,
  filtrar,
  filtrosVacios,
  mensajeCotizacion,
  nombreProducto,
  numeroWhatsApp,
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
})
