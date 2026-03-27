import { useEffect } from 'react'

const shortcuts: { keys: string; description: string }[] = [
  { keys: 'Cmd/Ctrl + K', description: 'Focus search' },
  { keys: 'Cmd/Ctrl + N', description: 'New page in current section' },
  { keys: 'Cmd/Ctrl + Shift + N', description: 'New notebook' },
  { keys: 'Cmd/Ctrl + B', description: 'Toggle sidebar' },
  { keys: 'Cmd/Ctrl + Shift + C', description: 'Copy current page as markdown' },
  { keys: 'Esc', description: 'Close menus / clear search' },
]

export function ShortcutsModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-label="Close shortcuts"
      />
      <div className="absolute left-1/2 top-1/2 w-[min(560px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-[#e0e0e0] bg-white p-4 shadow-sm dark:border-[#2a2a2a] dark:bg-[#0f0f0f]">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold text-[#1a1a1a] dark:text-[#e0e0e0]">
            Keyboard shortcuts
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#1a1a1a]/70 hover:bg-black/5 hover:text-[#1a1a1a] dark:text-[#e0e0e0]/70 dark:hover:bg-white/10 dark:hover:text-[#e0e0e0]"
            aria-label="Close"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-y-2 text-sm sm:grid-cols-2 sm:gap-x-4">
          {shortcuts.map((s) => (
            <div key={s.keys} className="flex items-center justify-between gap-3">
              <div className="font-mono text-[12px] text-[#1a1a1a]/80 dark:text-[#e0e0e0]/80">
                {s.keys}
              </div>
              <div className="text-right text-[13px] text-[#1a1a1a]/70 dark:text-[#e0e0e0]/70">
                {s.description}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

