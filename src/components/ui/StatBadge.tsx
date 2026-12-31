import React from 'react'

interface StatBadgeProps { children: React.ReactNode }

export function StatBadge({ children }: StatBadgeProps) {
  return (
    <div className="plate px-4 py-2 flex flex-wrap gap-4 tabular-nums">
      {children}
    </div>
  )
}
