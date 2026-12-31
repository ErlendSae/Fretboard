interface SegmentedOption<T extends string> { value: T; label: string }

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[]
  /** `null` marks no cell active — used when the current value matches no option. */
  value: T | null
  onChange: (value: T) => void
  ariaLabel: string
  fullWidth?: boolean
  disabled?: boolean
}

export function SegmentedControl<T extends string>({
  options, value, onChange, ariaLabel, fullWidth, disabled,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`well flex gap-1 p-1 text-sm
        ${fullWidth ? 'w-full' : ''} ${disabled ? 'opacity-50' : ''}`}
    >
      {options.map(opt => {
        const isActive = opt.value === value
        return (
          <button
            key={opt.value}
            role="radio"
            aria-checked={isActive}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={`flex-1 min-w-0 px-1.5 py-1.5 rounded-md font-semibold transition-colors duration-100
              disabled:pointer-events-none
              ${isActive
                ? 'bg-ink text-white'
                : 'text-ink-soft hover:bg-plate hover:text-ink'
              }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
