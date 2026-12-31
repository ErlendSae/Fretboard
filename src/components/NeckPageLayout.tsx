import React, { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'

interface NeckPageLayoutProps {
  /** h1 content — the page's subject, e.g. "A Minor Pentatonic". */
  title: React.ReactNode
  /** Optional one-liner under the heading. Omit unless the concept needs it. */
  subtitle?: React.ReactNode
  /**
   * Sidebar body. Rendered twice (desktop aside + mobile sheet), so it must
   * contain no `id` attributes — use LabeledField for labelled controls.
   */
  controls: React.ReactNode
  /** Pinned below the controls in both the sidebar and the sheet. */
  footer: React.ReactNode
  /** aria-label for the mobile controls dialog. */
  sheetLabel: string
  /** Main column content, below the heading. */
  children: React.ReactNode
}

/**
 * The shell shared by Songs and Explorer: a fixed-width desktop sidebar that
 * becomes a bottom sheet below `md`, wrapped around a scrolling main column.
 * Owns only the sheet's open/closed state.
 */
export default function NeckPageLayout({
  title, subtitle, controls, footer, sheetLabel, children,
}: NeckPageLayoutProps) {
  const [sheetOpen, setSheetOpen] = useState(false)

  return (
    <div className="flex h-full">

      {/* ── Sidebar — desktop only ──────────────────────────────────────────── */}
      <aside className="plate hidden md:flex w-60 shrink-0 self-start m-4 mr-0 gap-6 flex-col p-4">
        <div className="flex-1 overflow-y-auto space-y-6 pr-1">{controls}</div>
        {footer}
      </aside>

      {/* ── Main content ─────────────────────────────────────────────────────── */}
      {/* pb-20 below md keeps the last row clear of the floating Controls
          button, which sits above the bottom tab bar. */}
      <div className="flex-1 min-w-0 overflow-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-20 md:pb-6 space-y-4 sm:space-y-6">
        <div className="animate-fade-up">
          <h1 className="badge text-ink text-[2.375rem] leading-[1.05]">
            {title}
          </h1>
          {subtitle && <p className="text-ink-soft text-base mt-2">{subtitle}</p>}
        </div>
        {children}
      </div>

      {/* ── Mobile: floating Controls button (above the bottom tab bar) ─────── */}
      <button
        onClick={() => setSheetOpen(true)}
        aria-label="Open controls"
        className="key fixed bottom-[5rem] left-4 z-40 md:hidden flex items-center gap-1.5 text-sm px-3.5 py-2"
      >
        <SlidersHorizontal size={14} strokeWidth={1.5} aria-hidden="true" />
        Controls
      </button>

      {/* ── Mobile: bottom sheet backdrop ───────────────────────────────────── */}
      {sheetOpen && (
        <div
          className="fixed inset-0 bg-ink/60 z-30 md:hidden"
          aria-hidden="true"
          onClick={() => setSheetOpen(false)}
        />
      )}

      {/* ── Mobile: bottom sheet panel ──────────────────────────────────────── */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={sheetLabel}
        className={`fixed inset-x-0 bottom-0 z-40 md:hidden bg-plate border-t border-plate-line
          rounded-t-2xl px-4 pt-4 pb-8 overflow-y-auto max-h-[70vh]
          transition-transform duration-300 ease-out
          ${sheetOpen ? 'translate-y-0' : 'translate-y-full'}`}
      >
        {/* Drag handle */}
        <div className="w-10 h-1 bg-plate-line rounded-full mx-auto mb-4" aria-hidden="true" />

        {/* Close button — accessible fallback for the backdrop tap */}
        <button
          onClick={() => setSheetOpen(false)}
          aria-label="Close controls"
          className="absolute top-3 right-4 text-ink
            p-1 transition-colors duration-150 min-h-[44px] min-w-[44px] flex items-center justify-center"
        >
          <span aria-hidden="true" className="text-lg leading-none">×</span>
        </button>

        <div className="space-y-6">
          {controls}
          {footer}
        </div>
      </div>

    </div>
  )
}
