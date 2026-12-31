import React from 'react'

type SecondaryButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>

export function SecondaryButton({ className, ...props }: SecondaryButtonProps) {
  return (
    <button
      className={`key px-4 py-2 ${className ?? ''}`}
      {...props}
    />
  )
}
