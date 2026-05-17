import { create } from 'zustand'

export const TOOLS = {
  PEN: 'pen', ERASER: 'eraser', RECT: 'rect', CIRCLE: 'circle',
  LINE: 'line', ARROW: 'arrow', TEXT: 'text', STICKY: 'sticky',
  PAN: 'pan', SELECT: 'select',
}

export const PRESET_COLORS = [
  '#ffffff', '#f87171', '#fb923c', '#fbbf24', '#4ade80',
  '#34d399', '#38bdf8', '#818cf8', '#e879f9', '#f472b6',
  '#000000', '#1e293b', '#0f172a', '#7c3aed', '#2563eb',
  '#0891b2', '#059669', '#ca8a04', '#dc2626', '#9333ea',
]

export const BRUSH_SIZES = [2, 4, 8, 16, 32]

// Keyboard shortcut → tool
export const KEY_TOOL_MAP = {
  p: TOOLS.PEN, e: TOOLS.ERASER, r: TOOLS.RECT, c: TOOLS.CIRCLE,
  l: TOOLS.LINE, a: TOOLS.ARROW, t: TOOLS.TEXT, s: TOOLS.SELECT,
}

export const BG_COLORS = {
  DARK:  '#0f0f13',
  WHITE: '#ffffff',
}

// Helper: sync data-theme on <html> so CSS variables flip
function applyTheme(bg) {
  document.documentElement.setAttribute(
    'data-theme',
    bg === BG_COLORS.WHITE ? 'light' : 'dark'
  )
}

export const useToolStore = create((set) => ({
  tool:      TOOLS.PEN,
  color:     '#ffffff',   // default: white on dark bg
  size:      4,
  opacity:   1,
  showGrid:  false,
  bgColor:   BG_COLORS.DARK,

  setTool: (tool) => set((s) => {
    // Switching to STICKY: if currently black/white, set to yellow
    if (tool === TOOLS.STICKY && s.tool !== TOOLS.STICKY) {
      if (s.color === '#ffffff' || s.color === '#000000') {
        return { tool, color: '#fbbf24' }
      }
    }
    // Switching AWAY from STICKY: if currently yellow, reset to default (white/black)
    if (tool !== TOOLS.STICKY && s.tool === TOOLS.STICKY) {
      if (s.color === '#fbbf24') {
        return { tool, color: s.bgColor === BG_COLORS.DARK ? '#ffffff' : '#000000' }
      }
    }
    return { tool }
  }),
  setColor:   (color)   => set({ color }),
  setSize:    (size)    => set({ size }),
  setOpacity: (opacity) => set({ opacity }),
  toggleGrid: ()        => set((s) => ({ showGrid: !s.showGrid })),
  setBgColor: (bgColor) => set({ bgColor }),

  toggleBg: () => set((s) => {
    const newBg = s.bgColor === BG_COLORS.DARK ? BG_COLORS.WHITE : BG_COLORS.DARK
    const goingLight = newBg === BG_COLORS.WHITE

    // Sync CSS variables across the whole UI
    applyTheme(newBg)

    // Always flip the default draw color: white ↔ black
    // For any light color → switch to black; for any dark color → switch to white
    let newColor = s.color
    if (goingLight) {
      // Switching to white canvas → make sure stroke is visible (dark)
      if (
        s.color === '#ffffff' || s.color === '#fff' ||
        s.color === '#f8fafc' || s.color === '#e2e8f0' ||
        s.color === '#f1f5f9'
      ) {
        newColor = '#000000'
      }
    } else {
      // Switching to dark canvas → make sure stroke is visible (light)
      if (
        s.color === '#000000' || s.color === '#000' ||
        s.color === '#1e293b' || s.color === '#0f172a'
      ) {
        newColor = '#ffffff'
      }
    }

    return { bgColor: newBg, color: newColor }
  }),
}))
