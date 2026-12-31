interface LegendDotProps { color: string; label: string }

export function LegendDot({ color, label }: LegendDotProps) {
  return (
    <div className="flex items-center gap-2 text-sm font-medium text-ink">
      <div className={`w-4 h-4 rounded-full shrink-0 border-[1.5px] border-ink ${color}`} />
      <span>{label}</span>
    </div>
  )
}
