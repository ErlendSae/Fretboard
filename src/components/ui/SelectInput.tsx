import React from 'react'

interface SelectInputProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  fullWidth?: boolean
}

export function SelectInput({ fullWidth, className, ...props }: SelectInputProps) {
  return (
    <select
      className={`key px-3 py-2 text-sm cursor-pointer ${fullWidth ? 'w-full' : 'min-w-52'} ${className ?? ''}`}
      {...props}
    />
  )
}
