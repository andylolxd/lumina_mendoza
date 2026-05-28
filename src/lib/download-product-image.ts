/** Descarga una imagen pública (p. ej. Supabase storage) con nombre legible. */
export async function downloadProductImage(url: string, filenameBase: string): Promise<void> {
  const safe =
    filenameBase
      .trim()
      .replace(/[^\w\sáéíóúñÁÉÍÓÚÑ-]/g, '')
      .replace(/\s+/g, '-')
      .slice(0, 80) || 'producto'
  const extMatch = url.split('?')[0]?.match(/\.(jpe?g|png|webp|gif)$/i)
  const ext = extMatch?.[1]?.toLowerCase() ?? 'jpg'
  const filename = `${safe}.${ext}`

  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error('fetch failed')
    const blob = await res.blob()
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = href
    a.download = filename
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(href)
  } catch {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}
