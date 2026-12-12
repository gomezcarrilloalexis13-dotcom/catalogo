/**
 * Reduce una foto antes de subirla: lado mayor de `maximo` px en JPEG, y si aún
 * pesa más de `limite` bytes baja la calidad y el tamaño. Igual que la app de
 * escritorio, para que las fotos del catálogo pesen lo mismo vengan de donde vengan.
 */
export async function reducirFoto(
  archivo: Blob,
  { maximo, calidad, limite }: { maximo: number; calidad: number; limite: number }
): Promise<Blob> {
  if (!archivo.type.startsWith('image/')) throw new Error('El archivo no es una imagen.')
  const imagen = await createImageBitmap(archivo)
  try {
    let lado = maximo
    let q = calidad
    for (let intento = 0; intento < 5; intento++) {
      const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(imagen.width * escala))
      canvas.height = Math.max(1, Math.round(imagen.height * escala))
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('No se pudo procesar la imagen.')
      ctx.drawImage(imagen, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', q))
      if (!blob) throw new Error('No se pudo procesar la imagen.')
      if (blob.size <= limite || intento === 4) return blob
      q = Math.max(0.4, q - 0.12)
      lado = Math.round(lado * 0.8)
    }
    throw new Error('No se pudo reducir la imagen.')
  } finally {
    imagen.close()
  }
}
