import { useEffect, useMemo, useRef, useState } from 'react'
import { useNotebookStore } from '../stores/notebookStore'
import { useCopyContext } from './CopyContext'
import { tiptapJSONToPlainText } from '../utils/tiptapText'
import { ShortcutsModal } from './ShortcutsModal'
import { TemplatePicker } from './TemplatePicker'

type ContextTarget =
  | { kind: 'notebook'; notebookId: string }
  | { kind: 'section'; notebookId: string; sectionId: string }
  | { kind: 'page'; notebookId: string; sectionId: string; pageId: string }

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M9 9h10v12H9V9Zm-4 6H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Sidebar({
  isOpen,
  isOverlay,
  onRequestClose,
  onNavigateToPage,
}: {
  isOpen: boolean
  isOverlay: boolean
  onRequestClose: () => void
  onNavigateToPage: () => void
}) {
  const {
    notebooks,
    activeNotebookId,
    activeSectionId,
    activePageId,
    createNotebook,
    createSection,
    createPage,
    setActivePage,
    renameNotebook,
    deleteNotebook,
    setNotebookEmoji,
    renameSection,
    deleteSection,
    renamePage,
    deletePage,
  } = useNotebookStore()
  const { copyNotebookMarkdown, copySectionMarkdown } = useCopyContext()

  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  const [templatePicker, setTemplatePicker] = useState<{
    open: boolean
    notebookId: string
    sectionId: string
    anchorRect: { top: number; left: number } | null
  }>({ open: false, notebookId: '', sectionId: '', anchorRect: null })

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim()), 200)
    return () => window.clearTimeout(id)
  }, [search])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isK = e.key.toLowerCase() === 'k'
      const isMac =
        (navigator as any).userAgentData?.platform?.toLowerCase?.().includes('mac') ??
        navigator.platform.toLowerCase().includes('mac')
      const mod = isMac ? e.metaKey : e.ctrlKey
      if (!isK || !mod) return
      e.preventDefault()
      searchInputRef.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  type SearchResult = {
    notebookId: string
    sectionId: string
    pageId: string
    notebookTitle: string
    sectionTitle: string
    pageTitle: string
    updatedAt: string
    matchType: 'title' | 'content' | 'section' | 'notebook'
    snippet: string
  }

  const highlight = (text: string, q: string) => {
    const query = q.trim()
    if (!query) return [<span key="t">{text}</span>]
    const lower = text.toLowerCase()
    const ql = query.toLowerCase()
    const idx = lower.indexOf(ql)
    if (idx < 0) return [<span key="t">{text}</span>]
    const before = text.slice(0, idx)
    const mid = text.slice(idx, idx + query.length)
    const after = text.slice(idx + query.length)
    return [
      <span key="b">{before}</span>,
      <span key="m" className="text-[#2563eb] dark:text-[#3b82f6]">
        {mid}
      </span>,
      <span key="a">{after}</span>,
    ]
  }

  const makeSnippet = (plain: string, q: string) => {
    const query = q.trim().toLowerCase()
    if (!query) return ''
    const lower = plain.toLowerCase()
    const idx = lower.indexOf(query)
    if (idx < 0) return ''
    const words = plain.split(/\s+/)
    // Find approximate word index by counting chars up to idx
    let charCount = 0
    let wordIndex = 0
    for (let i = 0; i < words.length; i++) {
      charCount += words[i].length + 1
      if (charCount >= idx) {
        wordIndex = i
        break
      }
    }
    const start = Math.max(0, wordIndex - 10)
    const end = Math.min(words.length, wordIndex + 10)
    const snippet = words.slice(start, end).join(' ')
    return (start > 0 ? '… ' : '') + snippet + (end < words.length ? ' …' : '')
  }

  const results = useMemo<SearchResult[]>(() => {
    const q = debouncedSearch
    if (!q) return []
    const ql = q.toLowerCase()
    const out: (SearchResult & { score: number; updatedMs: number })[] = []

    for (const nb of notebooks) {
      const nbTitle = nb.title || 'New Notebook'
      const nbHit = nbTitle.toLowerCase().includes(ql)
      for (const sec of nb.sections ?? []) {
        const secTitle = sec.title || 'New Section'
        const secHit = secTitle.toLowerCase().includes(ql)
        for (const page of sec.pages ?? []) {
          const pageTitle = page.title || 'Untitled'
          const titleHit = pageTitle.toLowerCase().includes(ql)
          const contentPlain = tiptapJSONToPlainText(page.content)
          const contentHit = contentPlain.toLowerCase().includes(ql)

          if (!titleHit && !contentHit && !secHit && !nbHit) continue

          const matchType: SearchResult['matchType'] = titleHit
            ? 'title'
            : contentHit
              ? 'content'
              : secHit
                ? 'section'
                : 'notebook'

          const updatedAt = page.updatedAt || page.createdAt || ''
          const updatedMs = updatedAt ? Date.parse(updatedAt) : 0
          const score =
            (matchType === 'title' ? 3000 : 0) +
            (matchType === 'content' ? 2000 : 0) +
            (matchType === 'section' ? 1000 : 0) +
            (matchType === 'notebook' ? 500 : 0) +
            Math.min(499, Math.floor(updatedMs / 1_000_000_000)) // gentle recency tiebreak

          out.push({
            notebookId: nb.id,
            sectionId: sec.id,
            pageId: page.id,
            notebookTitle: nbTitle,
            sectionTitle: secTitle,
            pageTitle,
            updatedAt,
            matchType,
            snippet: contentHit ? makeSnippet(contentPlain, q) : '',
            score,
            updatedMs,
          })
        }
      }
    }

    out.sort((a, b) => b.score - a.score || b.updatedMs - a.updatedMs)
    return out.map(({ score: _s, updatedMs: _u, ...r }) => r)
  }, [debouncedSearch, notebooks])

  const hasSearch = debouncedSearch.length > 0

  useEffect(() => {
    setSelectedIndex(0)
  }, [debouncedSearch])

  const [expandedNotebooks, setExpandedNotebooks] = useState<Record<string, boolean>>({})
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (activeNotebookId) {
      setExpandedNotebooks((m) => (m[activeNotebookId] ? m : { ...m, [activeNotebookId]: true }))
    }
    if (activeSectionId) {
      setExpandedSections((m) => (m[activeSectionId] ? m : { ...m, [activeSectionId]: true }))
    }
  }, [activeNotebookId, activeSectionId])

  const [menu, setMenu] = useState<{
    open: boolean
    x: number
    y: number
    target: ContextTarget | null
  }>({ open: false, x: 0, y: 0, target: null })

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (shortcutsOpen) {
        setShortcutsOpen(false)
        return
      }
      if (menu.open) {
        setMenu((m) => ({ ...m, open: false, target: null }))
        return
      }
      if (search.trim()) {
        setSearch('')
        setDebouncedSearch('')
        return
      }
      if (isOverlay && isOpen) onRequestClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [shortcutsOpen, menu.open, search, isOverlay, isOpen, onRequestClose])

  useEffect(() => {
    if (!menu.open) return
    const onClose = () => setMenu((m) => ({ ...m, open: false, target: null }))
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('mousedown', onClose)
    window.addEventListener('scroll', onClose, true)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onClose)
      window.removeEventListener('scroll', onClose, true)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [menu.open])

  const openMenu = (x: number, y: number, target: ContextTarget) => {
    setMenu({ open: true, x, y, target })
  }

  const longPressTimerRef = useRef<number | null>(null)
  const bindLongPress = (target: ContextTarget) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType !== 'touch') return
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current)
      const { clientX, clientY } = e
      longPressTimerRef.current = window.setTimeout(() => {
        openMenu(clientX, clientY, target)
      }, 550)
    },
    onPointerUp: () => {
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    },
    onPointerCancel: () => {
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    },
    onPointerMove: () => {
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    },
  })

  const activeAccentClass =
    'bg-[#2563eb]/10 text-[#1a1a1a] dark:bg-[#3b82f6]/15 dark:text-[#e0e0e0]'

  const notebookList = useMemo(() => notebooks, [notebooks])

  return (
    <>
      {isOverlay ? (
        <button
          type="button"
          className={[
            'fixed inset-0 z-40 bg-black/40 transition-opacity duration-150',
            isOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
          ].join(' ')}
          aria-label="Close sidebar"
          onClick={onRequestClose}
        />
      ) : null}

      <aside
        className={[
          'z-50 border-r border-[#e0e0e0] bg-[#f5f5f5] dark:border-[#2a2a2a] dark:bg-[#1a1a1a]',
          'h-[calc(100svh-48px)]',
          'transition-[transform,width] duration-150 ease-out',
          isOverlay
            ? [
                'fixed left-0 top-12 w-[280px]',
                isOpen ? 'translate-x-0' : '-translate-x-full',
              ].join(' ')
            : [
                'shrink-0',
                isOpen ? 'w-[280px]' : 'w-0',
                'overflow-hidden',
              ].join(' '),
        ].join(' ')}
        aria-label="Sidebar"
      >
        <div className="flex h-full min-w-[280px] flex-col">
          <div className="shrink-0 space-y-2 p-3">
          <button
            type="button"
            onClick={() => createNotebook()}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-[#e0e0e0] bg-white px-3 py-2 text-sm font-medium text-[#1a1a1a] transition-colors duration-150 hover:bg-black/5 dark:border-[#2a2a2a] dark:bg-[#0f0f0f] dark:text-[#e0e0e0] dark:hover:bg-white/10"
          >
            <PlusIcon className="h-4 w-4" />
            New Notebook
          </button>

          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-2 flex items-center text-[#1a1a1a]/40 dark:text-[#e0e0e0]/40">
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path
                  d="M10 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm11 3-6-6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <input
              ref={searchInputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (!hasSearch) return
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  setSelectedIndex((i) => Math.min(results.length - 1, i + 1))
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  setSelectedIndex((i) => Math.max(0, i - 1))
                } else if (e.key === 'Enter') {
                  e.preventDefault()
                  const r = results[selectedIndex]
                  if (!r) return
                  setActivePage(r.notebookId, r.sectionId, r.pageId)
                  setSearch('')
                  setDebouncedSearch('')
                  onNavigateToPage()
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  setSearch('')
                  setDebouncedSearch('')
                }
              }}
              placeholder="Search notes..."
              className="w-full rounded-md border border-[#e0e0e0] bg-white/60 py-2 pl-8 pr-8 text-sm text-[#1a1a1a] outline-none placeholder:text-[#1a1a1a]/40 focus:border-[#2563eb]/50 dark:border-[#2a2a2a] dark:bg-[#0f0f0f]/60 dark:text-[#e0e0e0] dark:placeholder:text-[#e0e0e0]/40 dark:focus:border-[#3b82f6]/50"
            />
            {search.trim() ? (
              <button
                type="button"
                className="absolute inset-y-0 right-1 inline-flex w-8 items-center justify-center rounded-md text-[#1a1a1a]/50 hover:bg-black/5 hover:text-[#1a1a1a] dark:text-[#e0e0e0]/50 dark:hover:bg-white/10 dark:hover:text-[#e0e0e0]"
                aria-label="Clear search"
                title="Clear"
                onClick={() => {
                  setSearch('')
                  setDebouncedSearch('')
                  searchInputRef.current?.focus()
                }}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                  <path
                    d="M6 6l12 12M18 6 6 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            ) : null}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto px-2 pb-3">
          {hasSearch ? (
            <div className="flex flex-col gap-1">
              {results.length ? (
                results.map((r, idx) => (
                  <button
                    key={r.pageId}
                    type="button"
                    className={[
                      'rounded-md px-2 py-2 text-left',
                      'hover:bg-black/5 dark:hover:bg-white/10',
                      idx === selectedIndex ? activeAccentClass : '',
                    ].join(' ')}
                    onClick={() => {
                      setActivePage(r.notebookId, r.sectionId, r.pageId)
                      setSearch('')
                      setDebouncedSearch('')
                      onNavigateToPage()
                    }}
                  >
                    <div className="text-[13px] font-semibold text-[#1a1a1a] dark:text-[#e0e0e0]">
                      {highlight(r.pageTitle || 'Untitled', debouncedSearch)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#1a1a1a]/60 dark:text-[#e0e0e0]/60">
                      {r.notebookTitle} {'>'} {r.sectionTitle}
                    </div>
                    {r.snippet ? (
                      <div className="mt-1 text-[12px] text-[#1a1a1a]/70 dark:text-[#e0e0e0]/70">
                        {highlight(r.snippet, debouncedSearch)}
                      </div>
                    ) : null}
                  </button>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-6 w-6 text-[#1a1a1a]/30 dark:text-[#e0e0e0]/30"
                    aria-hidden="true"
                  >
                    <path
                      d="M10 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm11 3-6-6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="text-sm text-[#1a1a1a]/60 dark:text-[#e0e0e0]/60">
                    No notes found
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
            {notebookList.map((nb) => {
              const isNbExpanded = expandedNotebooks[nb.id] ?? nb.id === activeNotebookId
              const nbRow = (
                <div
                  className={[
                    'group flex w-full items-center gap-2 rounded-md px-2 py-2 text-left',
                    'hover:bg-black/5 dark:hover:bg-white/10',
                    'text-[13px] font-semibold',
                    'text-[#1a1a1a] dark:text-[#e0e0e0]',
                  ].join(' ')}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    openMenu(e.clientX, e.clientY, { kind: 'notebook', notebookId: nb.id })
                  }}
                  {...bindLongPress({ kind: 'notebook', notebookId: nb.id })}
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    onClick={() =>
                      setExpandedNotebooks((m) => ({ ...m, [nb.id]: !isNbExpanded }))
                    }
                  >
                    <span className="w-6 shrink-0 text-base" aria-hidden="true">
                      {nb.emoji}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{nb.title}</span>
                  </button>

                  <button
                    type="button"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#1a1a1a]/50 opacity-0 hover:bg-black/5 hover:text-[#1a1a1a] group-hover:opacity-100 dark:text-[#e0e0e0]/50 dark:hover:bg-white/10 dark:hover:text-[#e0e0e0]"
                    title="Copy notebook context"
                    aria-label="Copy notebook context"
                    onClick={(e) => {
                      e.stopPropagation()
                      void copyNotebookMarkdown(nb)
                    }}
                  >
                    <CopyIcon className="h-4 w-4" />
                  </button>

                  <span className="shrink-0 text-[#1a1a1a]/40 dark:text-[#e0e0e0]/40">
                    {isNbExpanded ? '▾' : '▸'}
                  </span>
                </div>
              )

              return (
                <div key={nb.id} className="flex flex-col">
                  {nbRow}

                  {isNbExpanded ? (
                    <div className="mt-1 flex flex-col gap-1">
                      {nb.sections.map((sec) => {
                        const isSecExpanded =
                          expandedSections[sec.id] ?? sec.id === activeSectionId
                        return (
                          <div key={sec.id} className="flex flex-col">
                            <div
                              className="group flex items-center gap-1 pl-4"
                              onContextMenu={(e) => {
                                e.preventDefault()
                                openMenu(e.clientX, e.clientY, {
                                  kind: 'section',
                                  notebookId: nb.id,
                                  sectionId: sec.id,
                                })
                              }}
                              {...bindLongPress({
                                kind: 'section',
                                notebookId: nb.id,
                                sectionId: sec.id,
                              })}
                            >
                              <button
                                type="button"
                                className={[
                                  'flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left',
                                  'hover:bg-black/5 dark:hover:bg-white/10',
                                  'text-[12px] font-medium',
                                  'text-[#1a1a1a]/80 dark:text-[#e0e0e0]/80',
                                ].join(' ')}
                                onClick={() =>
                                  setExpandedSections((m) => ({
                                    ...m,
                                    [sec.id]: !isSecExpanded,
                                  }))
                                }
                              >
                                <span className="shrink-0 text-[#1a1a1a]/40 dark:text-[#e0e0e0]/40">
                                  {isSecExpanded ? '▾' : '▸'}
                                </span>
                                <span className="min-w-0 flex-1 truncate">
                                  {sec.title}
                                </span>
                              </button>

                              <button
                                type="button"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#1a1a1a]/50 opacity-0 hover:bg-black/5 hover:text-[#1a1a1a] group-hover:opacity-100 dark:text-[#e0e0e0]/50 dark:hover:bg-white/10 dark:hover:text-[#e0e0e0]"
                                title="Copy section context"
                                aria-label="Copy section context"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  void copySectionMarkdown(sec)
                                }}
                              >
                                <CopyIcon className="h-4 w-4" />
                              </button>

                              <button
                                type="button"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#1a1a1a]/60 hover:bg-black/5 hover:text-[#1a1a1a] dark:text-[#e0e0e0]/60 dark:hover:bg-white/10 dark:hover:text-[#e0e0e0]"
                                title="Add page"
                                aria-label="Add page"
                                onClick={(e) => {
                          const rect = (e.target as HTMLElement).getBoundingClientRect()
                          setTemplatePicker({
                            open: true,
                            notebookId: nb.id,
                            sectionId: sec.id,
                            anchorRect: { top: rect.bottom + 4, left: rect.left },
                          })
                        }}
                              >
                                <PlusIcon className="h-4 w-4" />
                              </button>
                            </div>

                            {isSecExpanded ? (
                              <div className="mt-1 flex flex-col gap-1 pl-8">
                                {sec.pages.map((p) => {
                                  const isActive =
                                    nb.id === activeNotebookId &&
                                    sec.id === activeSectionId &&
                                    p.id === activePageId
                                  return (
                                    <button
                                      key={p.id}
                                      type="button"
                                      className={[
                                        'flex w-full items-center rounded-md px-2 py-1.5 text-left text-[12px]',
                                        'text-[#1a1a1a]/80 dark:text-[#e0e0e0]/80',
                                        'hover:bg-black/5 dark:hover:bg-white/10',
                                        isActive ? activeAccentClass : '',
                                      ].join(' ')}
                                      onClick={() => {
                                        setActivePage(nb.id, sec.id, p.id)
                                        onNavigateToPage()
                                      }}
                                      onContextMenu={(e) => {
                                        e.preventDefault()
                                        openMenu(e.clientX, e.clientY, {
                                          kind: 'page',
                                          notebookId: nb.id,
                                          sectionId: sec.id,
                                          pageId: p.id,
                                        })
                                      }}
                                      {...bindLongPress({
                                        kind: 'page',
                                        notebookId: nb.id,
                                        sectionId: sec.id,
                                        pageId: p.id,
                                      })}
                                    >
                                      <span className="min-w-0 flex-1 truncate">
                                        {p.title}
                                      </span>
                                    </button>
                                  )
                                })}
                              </div>
                            ) : null}
                          </div>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
              )
            })}
            </div>
          )}
          </div>

          <div className="shrink-0 border-t border-[#e0e0e0] p-2 dark:border-[#2a2a2a]">
            <button
              type="button"
              className="inline-flex min-h-11 w-full items-center justify-start gap-2 rounded-md px-2 text-sm text-[#1a1a1a]/70 transition-colors duration-150 hover:bg-black/5 hover:text-[#1a1a1a] dark:text-[#e0e0e0]/70 dark:hover:bg-white/10 dark:hover:text-[#e0e0e0]"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Show keyboard shortcuts"
              title="Keyboard shortcuts"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#e0e0e0] bg-white text-xs font-semibold text-[#1a1a1a] dark:border-[#2a2a2a] dark:bg-[#0f0f0f] dark:text-[#e0e0e0]">
                ?
              </span>
              Shortcuts
            </button>
          </div>
        </div>

      {menu.open && menu.target ? (
        <div
          className="fixed z-50"
          style={{ left: menu.x, top: menu.y }}
          role="menu"
          aria-label="Context menu"
          onContextMenu={(e) => e.preventDefault()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="min-w-[180px] overflow-hidden rounded-md border border-[#e0e0e0] bg-white shadow-sm dark:border-[#2a2a2a] dark:bg-[#0f0f0f]">
            <button
              type="button"
              className="flex w-full items-center px-3 py-2 text-left text-sm text-[#1a1a1a] hover:bg-black/5 dark:text-[#e0e0e0] dark:hover:bg-white/10"
              onClick={() => {
                const t = menu.target
                setMenu((m) => ({ ...m, open: false, target: null }))
                if (!t) return
                if (t.kind === 'notebook') {
                  const next = window.prompt('Rename notebook', '')
                  if (next) renameNotebook(t.notebookId, next)
                }
                if (t.kind === 'section') {
                  const next = window.prompt('Rename section', '')
                  if (next) renameSection(t.notebookId, t.sectionId, next)
                }
                if (t.kind === 'page') {
                  const next = window.prompt('Rename page', '')
                  if (next) renamePage(t.notebookId, t.sectionId, t.pageId, next)
                }
              }}
            >
              Rename
            </button>

            {menu.target.kind === 'notebook' ? (
              <>
                <button
                  type="button"
                  className="flex w-full items-center px-3 py-2 text-left text-sm text-[#1a1a1a] hover:bg-black/5 dark:text-[#e0e0e0] dark:hover:bg-white/10"
                  onClick={() => {
                    const t = menu.target
                    setMenu((m) => ({ ...m, open: false, target: null }))
                    if (!t || t.kind !== 'notebook') return
                    const next = window.prompt('Emoji (paste a single emoji)', '📓')
                    if (next) setNotebookEmoji(t.notebookId, next)
                  }}
                >
                  Change Emoji
                </button>
                <button
                  type="button"
                  className="flex w-full items-center px-3 py-2 text-left text-sm text-[#1a1a1a] hover:bg-black/5 dark:text-[#e0e0e0] dark:hover:bg-white/10"
                  onClick={() => {
                    const t = menu.target
                    setMenu((m) => ({ ...m, open: false, target: null }))
                    if (!t || t.kind !== 'notebook') return
                    const title = window.prompt('Section name', 'New Section') || 'New Section'
                    createSection(t.notebookId, title)
                  }}
                >
                  Add Section
                </button>
              </>
            ) : null}

            <div className="h-px bg-[#e0e0e0] dark:bg-[#2a2a2a]" />
            <button
              type="button"
              className="flex w-full items-center px-3 py-2 text-left text-sm text-red-600 hover:bg-red-600/10 dark:text-red-400 dark:hover:bg-red-400/10"
              onClick={() => {
                const t = menu.target
                setMenu((m) => ({ ...m, open: false, target: null }))
                if (!t) return
                const ok = window.confirm('Are you sure?')
                if (!ok) return
                if (t.kind === 'notebook') deleteNotebook(t.notebookId)
                if (t.kind === 'section') deleteSection(t.notebookId, t.sectionId)
                if (t.kind === 'page') deletePage(t.notebookId, t.sectionId, t.pageId)
              }}
            >
              Delete
            </button>
          </div>
        </div>
      ) : null}
      </aside>

      {templatePicker.open ? (
        <TemplatePicker
          anchorRect={templatePicker.anchorRect}
          onClose={() => setTemplatePicker((p) => ({ ...p, open: false }))}
          onSelect={({ title, content }) => {
            createPage(templatePicker.notebookId, templatePicker.sectionId, title, content)
            onNavigateToPage()
          }}
        />
      ) : null}
      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  )
}

