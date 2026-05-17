import { useToolStore, TOOLS, BRUSH_SIZES, BG_COLORS } from '../../store/useToolStore.js'
import ColorPanel from '../Sidebar/ColorPanel.jsx'

const TOOL_BUTTONS = [
  { tool: TOOLS.PEN, label: '✏️', title: 'Pen (P)' },
  { tool: TOOLS.ERASER, label: '🧹', title: 'Eraser (E)' },
  { tool: TOOLS.RECT, label: '▭', title: 'Rectangle (R)' },
  { tool: TOOLS.CIRCLE, label: '○', title: 'Circle (C)' },
  { tool: TOOLS.LINE, label: '╱', title: 'Line (L)' },
  { tool: TOOLS.ARROW, label: '→', title: 'Arrow (A)' },
  { tool: TOOLS.TEXT, label: 'T', title: 'Text (T)' },
  { tool: TOOLS.STICKY, label: '🗒', title: 'Sticky note' },
  { tool: TOOLS.PAN, label: '✋', title: 'Pan (Space+drag)' },
  { tool: TOOLS.SELECT, label: '↖', title: 'Select (S)' },
]

const tbBtn = (active, danger) =>
  `w-[38px] h-[38px] rounded-lg border flex items-center justify-center text-base cursor-pointer transition-all duration-100
   ${active
    ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-400'
    : 'bg-transparent border-transparent text-white/60 hover:bg-white/[.07] hover:text-white'}
   ${danger ? 'hover:!bg-rose-500/15 hover:!text-red-400' : ''}
   disabled:opacity-30 disabled:cursor-not-allowed`

export default function Toolbar({ onUndo, onRedo, onClear, onExport, canUndo, canRedo }) {
  const { tool, size, opacity, showGrid, bgColor, setTool, setSize, setOpacity, toggleGrid, toggleBg } = useToolStore()
  const isDark = bgColor === BG_COLORS.DARK

  return (
    <div className="w-[68px] bg-[#16161e] border-r border-white/[.07] flex flex-col items-center py-3 gap-0 overflow-y-auto flex-shrink-0">

      {/* ── Tool buttons ─────────────────────── */}
      <div className="flex flex-col items-center gap-1 px-1.5 py-2 w-full">
        {TOOL_BUTTONS.map((b) => (
          <button
            key={b.tool}
            id={`tool-${b.tool}`}
            className={tbBtn(tool === b.tool)}
            onClick={() => setTool(b.tool)}
            title={b.title}
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="w-9 h-px bg-white/[.08] flex-shrink-0" />

      {/* ── Color picker ─────────────────────── */}
      <ColorPanel />

      <div className="w-9 h-px bg-white/[.08] flex-shrink-0" />

      {/* ── Brush size ───────────────────────── */}
      <div className="flex flex-col items-center gap-1 px-1.5 py-2 w-full">
        <span className="text-[.55rem] font-semibold uppercase tracking-widest text-white/30 text-center mb-0.5">
          Size
        </span>
        {BRUSH_SIZES.map((s) => (
          <button
            key={s}
            id={`size-${s}`}
            onClick={() => setSize(s)}
            title={`${s}px`}
            className={`w-[38px] h-5 rounded-[20px] border flex items-center justify-center cursor-pointer transition-all
              ${size === s
                ? 'border-indigo-500/50 bg-indigo-500/15'
                : 'border-transparent bg-white/[.08]'}`}
          >
            {/* dot representing size */}
            <span
              className={`rounded-full ${size === s ? 'bg-indigo-400' : 'bg-white/60'}`}
              style={{ width: Math.min(s / 1.2, 20), height: Math.min(s / 1.2, 20) }}
            />
          </button>
        ))}
      </div>

      <div className="w-9 h-px bg-white/[.08] flex-shrink-0" />

      {/* ── Opacity ──────────────────────────── */}
      <div className="flex flex-col items-center gap-1 px-1.5 py-2 w-full">
        <span className="text-[.55rem] font-semibold uppercase tracking-widest text-white/30 text-center mb-0.5">
          Opacity {Math.round(opacity * 100)}%
        </span>
        <input
          id="opacity-slider"
          type="range" min={0} max={1} step={0.05}
          value={opacity}
          onChange={(e) => setOpacity(parseFloat(e.target.value))}
          className="tb-slider w-[52px]"
        />
      </div>

      <div className="w-9 h-px bg-white/[.08] flex-shrink-0" />

      {/* ── Actions ──────────────────────────── */}
      <div className="flex flex-col items-center gap-1 px-1.5 py-2 w-full">
        <button id="undo-btn" className={tbBtn(!canUndo && false)} onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">↩</button>
        <button id="redo-btn" className={tbBtn(!canRedo && false)} onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)">↪</button>
        <button id="grid-btn" className={tbBtn(showGrid)} onClick={toggleGrid} title="Toggle grid">⋮⋮</button>
        <button
          id="bg-toggle-btn"
          className={tbBtn(!isDark)}
          onClick={toggleBg}
          title={isDark ? 'Switch to white background' : 'Switch to dark background'}
        >
          {isDark ? '☀️' : '🌙'}
        </button>
        <button id="export-btn" className={tbBtn(false)} onClick={onExport} title="Export PNG">⬇</button>
        <button id="clear-btn" className={tbBtn(false, true)} onClick={onClear} title="Clear canvas">🗑</button>
      </div>
    </div>
  )
}
