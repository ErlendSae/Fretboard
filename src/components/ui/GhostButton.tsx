import React from 'react'

type GhostButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>

export function GhostButton({ className, ...props }: GhostButtonProps) {
  return (
    <button
      className={`text-sm font-medium text-ink-soft underline underline-offset-2 hover:text-ink disabled:opacity-50 px-2 py-1 ${className ?? ''}`}
      {...props}
    />
  )
}
