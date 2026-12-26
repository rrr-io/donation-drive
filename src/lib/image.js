const MAX_BYTES = 1.4 * 1024 * 1024
const bytesOf = (dataUrl) => (dataUrl.length - dataUrl.indexOf(',')) * 0.75

async function decode(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return img
  } catch {
    throw new Error('This image could not be opened. Use a JPG or PNG screenshot.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Shrinks an image before upload. `keepSharp` is for logos and QR codes: PNG with transparency.
export async function prepareImage(file, { maxSide = 1800, keepSharp = false } = {}) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file.')
  const img = await decode(file)
  const draw = (side, background) => {
    const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext('2d')
    if (background) {
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas
  }
  if (keepSharp) {
    const png = draw(maxSide, false).toDataURL('image/png')
    if (bytesOf(png) <= MAX_BYTES) return png
  }
  for (const [side, quality] of [[maxSide, 0.85], [1400, 0.75], [1000, 0.7]]) {
    const jpg = draw(Math.min(side, maxSide), true).toDataURL('image/jpeg', quality)
    if (bytesOf(jpg) <= MAX_BYTES) return jpg
  }
  throw new Error('This image is too large. Crop it and try again.')
}
