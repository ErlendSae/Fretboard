import React from 'react'

interface SectionHeaderProps {
  title: React.ReactNode
  subtitle?: string
}

export function SectionHeader({ title, subtitle }: SectionHeaderProps) {
  return (
    <div className="animate-fade-up">
      <h1 className="badge text-ink text-[2.375rem] leading-[1.05]">{title}</h1>
      {subtitle && <p className="text-ink-soft text-base mt-2">{subtitle}</p>}
    </div>
  )
}
