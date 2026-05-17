/** Hex color → { r, g, b } */
export const hexToRgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

/** { r, g, b } → hex */
export const rgbToHex = ({ r, g, b }) =>
  '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')

/** Perceived brightness (0–255) — used to decide label text colour */
export const brightness = (hex) => {
  const { r, g, b } = hexToRgb(hex)
  return 0.299 * r + 0.587 * g + 0.114 * b
}

/** Returns '#000' or '#fff' depending on background brightness */
export const contrastText = (hex) => (brightness(hex) > 128 ? '#000000' : '#ffffff')

/** Apply opacity to a hex color → rgba string */
export const hexWithOpacity = (hex, alpha) => {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r},${g},${b},${alpha})`
}
