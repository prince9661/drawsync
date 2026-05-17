import { useToolStore, PRESET_COLORS } from '../../store/useToolStore.js'

export default function ColorPanel() {
  const { color, setColor } = useToolStore()

  return (
    <div className="flex flex-col items-center gap-1.5 px-1.5 py-2">
      <span className="text-[.55rem] font-semibold uppercase tracking-widest text-white/30">Color</span>

      {/* Preset swatches — 4-col grid */}
      <div className="grid grid-cols-4 gap-[3px]">
        {PRESET_COLORS.map((c) => (
          <button
            key={c}
            id={`color-${c.replace('#', '')}`}
            onClick={() => setColor(c)}
            title={c}
            style={{ background: c }}
            className={`w-[11px] h-[11px] rounded-[2px] p-0 cursor-pointer transition-transform duration-100
              hover:scale-[1.3]
              ${color === c ? 'border-[1.5px] border-white scale-[1.2]' : 'border-[1.5px] border-transparent'}`}
          />
        ))}
      </div>

      {/* Custom color picker */}
      <label className="w-[22px] h-[22px] flex items-center justify-center cursor-pointer text-[.85rem] relative" title="Custom color">
        🎨
        <input
          id="custom-color"
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="absolute opacity-0 pointer-events-none"
        />
      </label>

      {/* Current color swatch */}
      <div
        className="w-[30px] h-[30px] rounded-md border-2 border-white/20"
        style={{ background: color }}
        title={color}
      />
    </div>
  )
}
