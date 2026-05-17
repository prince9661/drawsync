/**
 * Export the canvas to a PNG file download.
 * @param {HTMLCanvasElement} canvas
 * @param {string} filename
 */
export function exportToPng(canvas, filename = 'drawsync-canvas.png') {
  // Composite onto a white background for PNG export
  const offscreen = document.createElement('canvas')
  offscreen.width  = canvas.width
  offscreen.height = canvas.height
  const ctx = offscreen.getContext('2d')
  ctx.fillStyle = '#0f0f13'
  ctx.fillRect(0, 0, offscreen.width, offscreen.height)
  ctx.drawImage(canvas, 0, 0)

  offscreen.toBlob((blob) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }, 'image/png')
}
