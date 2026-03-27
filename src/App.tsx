import { useEffect, useMemo, useState } from 'react'
import { Header } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { Editor } from './components/Editor'
import { useNotebookStore } from './stores/notebookStore'
import { formatSavedAgo } from './utils/time'
import { useMediaQuery } from './utils/useMediaQuery'
import { useCopyContext } from './components/CopyContext'

function App() {
  const isMobile = useMediaQuery('(max-width: 767px)')
  const isTablet = useMediaQuery('(min-width: 768px) and (max-width: 1024px)')

  const [sidebarOpen, setSidebarOpen] = useState(true)
  const {
    notebooks,
    activeNotebookId,
    activeSectionId,
    activePageId,
    activePage,
    activePageContent,
    setEditorJSON,
    lastSavedAt,
    createNotebook,
    createPage,
    getDraftEditorJSON,
  } = useNotebookStore()
  const { copyCurrentPageMarkdown } = useCopyContext()
  const [now, setNow] = useState(() => Date.now())

  // Keep the "Saved Xm ago" label fresh.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 10_000)
    return () => window.clearInterval(id)
  }, [])

  // Mobile: start with sidebar closed.
  useEffect(() => {
    if (isMobile) setSidebarOpen(false)
  }, [isMobile])

  const toggleSidebar = () => setSidebarOpen((v) => !v)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      const isMac =
        (navigator as any).userAgentData?.platform?.toLowerCase?.().includes('mac') ??
        navigator.platform.toLowerCase().includes('mac')
      const mod = isMac ? e.metaKey : e.ctrlKey

      if (key === 'b' && mod) {
        e.preventDefault()
        toggleSidebar()
        return
      }

      if (key === 'n' && mod && e.shiftKey) {
        e.preventDefault()
        createNotebook()
        return
      }

      if (key === 'n' && mod && !e.shiftKey) {
        if (!activeNotebookId || !activeSectionId) return
        e.preventDefault()
        createPage(activeNotebookId, activeSectionId)
        if (isMobile) setSidebarOpen(false)
        return
      }

      if (key === 'c' && mod && e.shiftKey) {
        if (!activePage) return
        e.preventDefault()
        void copyCurrentPageMarkdown(
          { ...activePage, content: getDraftEditorJSON() as any },
          getDraftEditorJSON(),
        )
        return
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    activeNotebookId,
    activeSectionId,
    activePage,
    createNotebook,
    createPage,
    copyCurrentPageMarkdown,
    getDraftEditorJSON,
    isMobile,
  ])

  const hasAnyNotes = notebooks.length > 0

  const editorEmptyState = useMemo(() => {
    if (!hasAnyNotes) {
      return (
        <div className="flex h-full items-center justify-center p-6 text-center">
          <div className="max-w-sm">
            <div className="text-lg font-semibold">Create your first notebook</div>
            <div className="mt-2 text-sm text-[#1a1a1a]/70 dark:text-[#e0e0e0]/70">
              DealPad organizes notes into notebooks, sections, and pages.
            </div>
            <button
              type="button"
              onClick={() => createNotebook()}
              className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md border border-[#e0e0e0] bg-white px-4 text-sm font-medium text-[#1a1a1a] hover:bg-black/5 dark:border-[#2a2a2a] dark:bg-[#0f0f0f] dark:text-[#e0e0e0] dark:hover:bg-white/10"
            >
              New Notebook
            </button>
          </div>
        </div>
      )
    }
    if (!activePageId) {
      return (
        <div className="flex h-full items-center justify-center p-6 text-center">
          <div className="max-w-sm">
            <div className="text-lg font-semibold">Select a page or create a new one</div>
            <div className="mt-2 text-sm text-[#1a1a1a]/70 dark:text-[#e0e0e0]/70">
              Pick a page from the sidebar to start writing.
            </div>
          </div>
        </div>
      )
    }
    return null
  }, [activePageId, createNotebook, hasAnyNotes])

  return (
    <div className="min-h-[100svh] bg-white text-[#1a1a1a] dark:bg-[#0f0f0f] dark:text-[#e0e0e0]">
      <Header onToggleSidebar={toggleSidebar} />

      <div className="flex w-full">
        <Sidebar
          isOpen={sidebarOpen}
          isOverlay={isMobile}
          onRequestClose={() => setSidebarOpen(false)}
          onNavigateToPage={() => {
            if (isMobile) setSidebarOpen(false)
          }}
        />

        <main className="min-w-0 flex-1">
          <div className="h-[calc(100svh-48px)]">
            {editorEmptyState ? (
              editorEmptyState
            ) : (
              <Editor
                pageId={activePageId}
                pageTitle={activePage?.title ?? 'Untitled'}
                pageUpdatedAt={activePage?.updatedAt ?? new Date().toISOString()}
                content={activePageContent}
                onContentChange={setEditorJSON}
                density={isTablet ? 'compact' : 'comfortable'}
              />
            )}
          </div>
        </main>
      </div>

      {lastSavedAt ? (
        <div className="pointer-events-none fixed bottom-3 right-3 rounded-md border border-[#e0e0e0] bg-white/70 px-2 py-1 text-xs text-[#1a1a1a]/70 backdrop-blur dark:border-[#2a2a2a] dark:bg-[#0f0f0f]/70 dark:text-[#e0e0e0]/70">
          {formatSavedAgo(lastSavedAt, now)}
        </div>
      ) : null}
    </div>
  )
}

export default App
