// src/components/TemplatePicker.tsx
import { useEffect, useRef } from 'react'
import { getTemplates } from '../data/templates'

interface TemplatePickerProps {
  onSelect: (template: { title: string; content: any }) => void
  onClose: () => void
  anchorRect: { top: number; left: number } | null
}

export function TemplatePicker({ onSelect, onClose, anchorRect }: TemplatePickerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const templates = getTemplates()

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose()
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('mousedown', onClick)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onClick)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  // Position the popover near the anchor, but keep it in viewport
  const style: React.CSSProperties = anchorRect
    ? {
        position: 'fixed',
        top: anchorRect.top,
        left: anchorRect.left,
        zIndex: 60,
      }
    : { position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 60 }

  return (
    <>
      <div className="fixed inset-0 z-50" />
      <div ref={ref} style={style}>
        <div className="min-w-[220px] overflow-hidden rounded-lg border border-[#e0e0e0] bg-white shadow-lg dark:border-[#2a2a2a] dark:bg-[#1a1a1a]">
          <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-[#1a1a1a]/50 dark:text-[#e0e0e0]/50">
            New Page
          </div>
          <div className="max-h-[320px] overflow-auto">
            {templates.map((t) => (
              <button
                key={t.id}
                type="button"
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] text-[#1a1a1a] hover:bg-black/5 dark:text-[#e0e0e0] dark:hover:bg-white/10"
                onClick={() => {
                  onSelect({ title: t.titleTemplate, content: t.content })
                  onClose()
                }}
              >
                <span className="w-5 text-center text-base">{t.emoji}</span>
                <span>{t.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
