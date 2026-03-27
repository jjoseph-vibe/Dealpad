import { MoonIcon, SunIcon, MenuIcon } from './icons'
import { useTheme } from '../stores/theme'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNotebookStore } from '../stores/notebookStore'
import JSZip from 'jszip'
import { tiptapJSONToMarkdown } from '../utils/markdown'
import { downloadBlob, safeFilename } from '../utils/download'
import { useCopyContext } from './CopyContext'

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 3v10m0 0 4-4m-4 4-4-4M5 17v3h14v-3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Header({
  onToggleSidebar,
}: {
  onToggleSidebar: () => void
}) {
  const { mode, toggle } = useTheme()
  const { notebooks, activeNotebookId, activeSectionId, activePageId, replaceAll } =
    useNotebookStore()
  const { copyAllMarkdown } = useCopyContext()

  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current) return
      if (menuRef.current.contains(e.target as Node)) return
      setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const exportSnapshot = useMemo(
    () => ({
      version: 1 as const,
      state: {
        notebooks,
        activeNotebookId,
        activeSectionId,
        activePageId,
      },
    }),
    [notebooks, activeNotebookId, activeSectionId, activePageId],
  )

  const onExportJSON = () => {
    const date = new Date().toISOString().slice(0, 10)
    const blob = new Blob([JSON.stringify(exportSnapshot, null, 2)], {
      type: 'application/json',
    })
    downloadBlob(blob, `dealpad-backup-${date}.json`)
    setMenuOpen(false)
  }

  const onExportMarkdown = async () => {
    const date = new Date().toISOString().slice(0, 10)
    const zip = new JSZip()
    for (const nb of notebooks) {
      const nbFolder = zip.folder(safeFilename(nb.title))!
      for (const sec of nb.sections) {
        const secFolder = nbFolder.folder(safeFilename(sec.title))!
        for (const page of sec.pages) {
          const md = tiptapJSONToMarkdown(page.content)
          secFolder.file(`${safeFilename(page.title)}.md`, md || '')
        }
      }
    }
    const blob = await zip.generateAsync({ type: 'blob' })
    downloadBlob(blob, `dealpad-backup-${date}.zip`)
    setMenuOpen(false)
  }

  const validateImportPayload = (parsed: any) => {
    if (!parsed || parsed.version !== 1) return null
    const state = parsed.state
    if (!state || !Array.isArray(state.notebooks)) return null
    if (
      !('activeNotebookId' in state) ||
      !('activeSectionId' in state) ||
      !('activePageId' in state)
    ) {
      return null
    }
    return state as {
      notebooks: any[]
      activeNotebookId: string | null
      activeSectionId: string | null
      activePageId: string | null
    }
  }

  const onImportJSONClick = () => {
    setMenuOpen(false)
    fileInputRef.current?.click()
  }

  const onImportFile = async (file: File) => {
    const ok = window.confirm('This will replace all current notes. Continue?')
    if (!ok) return
    const text = await file.text()
    let parsed: any
    try {
      parsed = JSON.parse(text)
    } catch {
      window.alert('Invalid JSON file.')
      return
    }
    const state = validateImportPayload(parsed)
    if (!state) {
      window.alert('Invalid DealPad backup structure.')
      return
    }
    replaceAll({
      notebooks: state.notebooks as any,
      activeNotebookId: state.activeNotebookId ?? null,
      activeSectionId: state.activeSectionId ?? null,
      activePageId: state.activePageId ?? null,
    })
  }

  return (
    <header className="h-12 shrink-0 border-b border-[#e0e0e0] bg-[#f5f5f5] text-[#1a1a1a] dark:border-[#2a2a2a] dark:bg-[#1a1a1a] dark:text-[#e0e0e0]">
      <div className="mx-auto flex h-full w-full items-center justify-between px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#e0e0e0] text-[#1a1a1a] transition-colors duration-150 hover:bg-black/5 dark:border-[#2a2a2a] dark:text-[#e0e0e0] dark:hover:bg-white/10 md:h-9 md:w-9"
            aria-label="Toggle sidebar"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
          <div className="truncate text-sm font-semibold tracking-wide sm:text-base">
            DealPad
          </div>
        </div>

        <div className="flex items-center gap-2" ref={menuRef}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#e0e0e0] text-[#1a1a1a] transition-colors duration-150 hover:bg-black/5 dark:border-[#2a2a2a] dark:text-[#e0e0e0] dark:hover:bg-white/10 md:h-9 md:w-9"
              aria-label="Export or import"
              title="Export / Import"
            >
              <DownloadIcon className="h-5 w-5" />
            </button>

            {menuOpen ? (
              <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-md border border-[#e0e0e0] bg-white shadow-sm dark:border-[#2a2a2a] dark:bg-[#0f0f0f]">
                <button
                  type="button"
                  className="flex w-full items-center px-3 py-2 text-left text-sm text-[#1a1a1a] hover:bg-black/5 dark:text-[#e0e0e0] dark:hover:bg-white/10"
                  onClick={onExportJSON}
                >
                  Export as JSON
                </button>
                <button
                  type="button"
                  className="flex w-full items-center px-3 py-2 text-left text-sm text-[#1a1a1a] hover:bg-black/5 dark:text-[#e0e0e0] dark:hover:bg-white/10"
                  onClick={() => void onExportMarkdown()}
                >
                  Export as Markdown
                </button>
                <button
                  type="button"
                  className="flex w-full items-center px-3 py-2 text-left text-sm text-[#1a1a1a] hover:bg-black/5 dark:text-[#e0e0e0] dark:hover:bg-white/10"
                  onClick={() => {
                    void copyAllMarkdown(notebooks)
                    setMenuOpen(false)
                  }}
                >
                  Copy All
                </button>
                <div className="h-px bg-[#e0e0e0] dark:bg-[#2a2a2a]" />
                <button
                  type="button"
                  className="flex w-full items-center px-3 py-2 text-left text-sm text-[#1a1a1a] hover:bg-black/5 dark:text-[#e0e0e0] dark:hover:bg-white/10"
                  onClick={onImportJSONClick}
                >
                  Import from JSON
                </button>
              </div>
            ) : null}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void onImportFile(file)
            }}
          />

          <button
            type="button"
            onClick={toggle}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#e0e0e0] text-[#2563eb] transition-colors duration-150 hover:bg-black/5 dark:border-[#2a2a2a] dark:text-[#3b82f6] dark:hover:bg-white/10 md:h-9 md:w-9"
            aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={mode === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {mode === 'dark' ? (
              <SunIcon className="h-5 w-5" />
            ) : (
              <MoonIcon className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>
    </header>
  )
}

