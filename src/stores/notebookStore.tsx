import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Notebook, Page, Section } from '../types'
import { isoNow, uuid } from '../utils/id'
import type { JSONContent } from '@tiptap/react'
import { readLocalStorageJSON, writeLocalStorage } from '../utils/localStorage'

type NotebookStoreState = {
  notebooks: Notebook[]
  activeNotebookId: string | null
  activeSectionId: string | null
  activePageId: string | null
}

type NotebookStoreActions = {
  createNotebook: () => void
  renameNotebook: (notebookId: string, title: string) => void
  deleteNotebook: (notebookId: string) => void
  setNotebookEmoji: (notebookId: string, emoji: string) => void

  createSection: (notebookId: string, title?: string) => void
  renameSection: (notebookId: string, sectionId: string, title: string) => void
  deleteSection: (notebookId: string, sectionId: string) => void

  createPage: (notebookId: string, sectionId: string, title?: string, content?: any) => void
  renamePage: (
    notebookId: string,
    sectionId: string,
    pageId: string,
    title: string,
  ) => void
  deletePage: (notebookId: string, sectionId: string, pageId: string) => void

  setActivePage: (notebookId: string, sectionId: string, pageId: string) => void
  updatePageContent: (
    notebookId: string,
    sectionId: string,
    pageId: string,
    content: JSONContent,
  ) => void
}

type NotebookStoreValue = NotebookStoreState &
  NotebookStoreActions & {
    activePage: Page | null
    activePageContent: JSONContent
    setEditorJSON: (content: JSONContent) => void
    replaceAll: (next: NotebookStoreState) => void
    lastSavedAt: number | null
    getDraftEditorJSON: () => JSONContent
  }

const NotebookStoreContext = createContext<NotebookStoreValue | null>(null)

const emptyDoc: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] }

type PersistedDealpadDataV1 = {
  version: 1
  state: NotebookStoreState
}

const STORAGE_KEY = 'dealpad-data'

function isString(x: unknown): x is string {
  return typeof x === 'string'
}

function isISODateString(x: unknown): x is string {
  return isString(x) && !Number.isNaN(Date.parse(x))
}

function isPage(x: any): x is Page {
  return (
    x &&
    isString(x.id) &&
    isString(x.title) &&
    'content' in x &&
    isISODateString(x.createdAt) &&
    isISODateString(x.updatedAt)
  )
}

function isSection(x: any): x is Section {
  return (
    x &&
    isString(x.id) &&
    isString(x.title) &&
    Array.isArray(x.pages) &&
    x.pages.every(isPage) &&
    isISODateString(x.createdAt) &&
    isISODateString(x.updatedAt)
  )
}

function isNotebook(x: any): x is Notebook {
  return (
    x &&
    isString(x.id) &&
    isString(x.title) &&
    isString(x.emoji) &&
    Array.isArray(x.sections) &&
    x.sections.every(isSection) &&
    isISODateString(x.createdAt) &&
    isISODateString(x.updatedAt)
  )
}

function isNotebookStoreState(x: any): x is NotebookStoreState {
  return (
    x &&
    Array.isArray(x.notebooks) &&
    x.notebooks.every(isNotebook) &&
    (x.activeNotebookId === null || isString(x.activeNotebookId)) &&
    (x.activeSectionId === null || isString(x.activeSectionId)) &&
    (x.activePageId === null || isString(x.activePageId))
  )
}

function normalizeActiveIds(state: NotebookStoreState): NotebookStoreState {
  const firstNb = state.notebooks[0]
  const firstSec = firstNb?.sections?.[0]
  const firstPage = firstSec?.pages?.[0]

  const nb = state.notebooks.find((n) => n.id === state.activeNotebookId) ?? null
  const sec = nb?.sections.find((s) => s.id === state.activeSectionId) ?? null
  const page = sec?.pages.find((p) => p.id === state.activePageId) ?? null

  return {
    ...state,
    activeNotebookId: nb?.id ?? firstNb?.id ?? null,
    activeSectionId: sec?.id ?? firstSec?.id ?? null,
    activePageId: page?.id ?? firstPage?.id ?? null,
  }
}

function seedWelcomeContent(): JSONContent {
  return {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: 'Welcome to DealPad' }],
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'This is a notebook app with a sidebar hierarchy: Notebooks → Sections → Pages.',
          },
        ],
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Try some markdown shortcuts:' },
        ],
      },
      {
        type: 'bulletList',
        content: [
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: '# ' }],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: '- ' }],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: '> ' }],
              },
            ],
          },
          {
            type: 'listItem',
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: '```' }],
              },
            ],
          },
        ],
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'Your editor content is saved to the active page (debounced) in TipTap JSON format.',
          },
        ],
      },
      {
        type: 'taskList',
        content: [
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Create a new notebook' }],
              },
            ],
          },
          {
            type: 'taskItem',
            attrs: { checked: false },
            content: [
              {
                type: 'paragraph',
                content: [{ type: 'text', text: 'Add pages and start writing' }],
              },
            ],
          },
        ],
      },
    ],
  }
}

function createNotebookWithDefaults(
  title: string,
  options?: { emoji?: string; pageTitle?: string; pageContent?: JSONContent },
): { notebook: Notebook; section: Section; page: Page } {
  const now = isoNow()
  const notebookId = uuid()
  const sectionId = uuid()
  const pageId = uuid()

  const page: Page = {
    id: pageId,
    title: options?.pageTitle ?? 'Untitled',
    content: (options?.pageContent ?? emptyDoc) as any,
    createdAt: now,
    updatedAt: now,
  }

  const section: Section = {
    id: sectionId,
    title: 'General',
    pages: [page],
    createdAt: now,
    updatedAt: now,
  }

  const notebook: Notebook = {
    id: notebookId,
    title,
    emoji: options?.emoji ?? '📓',
    sections: [section],
    createdAt: now,
    updatedAt: now,
  }

  return { notebook, section, page }
}

function findActivePage(state: NotebookStoreState): Page | null {
  if (!state.activeNotebookId || !state.activeSectionId || !state.activePageId) {
    return null
  }
  const nb = state.notebooks.find((n) => n.id === state.activeNotebookId)
  const sec = nb?.sections.find((s) => s.id === state.activeSectionId)
  const page = sec?.pages.find((p) => p.id === state.activePageId) ?? null
  return page
}

export function NotebookStoreProvider({ children }: { children: ReactNode }) {
  const [{ notebooks, activeNotebookId, activeSectionId, activePageId }, setState] =
    useState<NotebookStoreState>(() => {
      const persisted = readLocalStorageJSON<PersistedDealpadDataV1>(STORAGE_KEY)
      if (persisted?.version === 1 && isNotebookStoreState(persisted.state)) {
        return normalizeActiveIds(persisted.state)
      }

      const seeded = createNotebookWithDefaults('My Notes', {
        emoji: '📓',
        pageTitle: 'Welcome',
        pageContent: seedWelcomeContent(),
      })
      return {
        notebooks: [seeded.notebook],
        activeNotebookId: seeded.notebook.id,
        activeSectionId: seeded.section.id,
        activePageId: seeded.page.id,
      }
    })

  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null)
  const persistTimerRef = useRef<number | null>(null)

  const activePage = useMemo(
    () =>
      findActivePage({ notebooks, activeNotebookId, activeSectionId, activePageId }),
    [notebooks, activeNotebookId, activeSectionId, activePageId],
  )

  const activePageContent = useMemo<JSONContent>(() => {
    const content = activePage?.content as JSONContent | undefined
    return content ?? emptyDoc
  }, [activePage])

  const pendingEditorJSONRef = useRef<JSONContent>(activePageContent)
  const saveTimerRef = useRef<number | null>(null)
  const activeIdsRef = useRef({
    notebookId: activeNotebookId,
    sectionId: activeSectionId,
    pageId: activePageId,
  })

  useEffect(() => {
    activeIdsRef.current = {
      notebookId: activeNotebookId,
      sectionId: activeSectionId,
      pageId: activePageId,
    }
    pendingEditorJSONRef.current = activePageContent
  }, [activeNotebookId, activeSectionId, activePageId, activePageContent])

  const updatePageContent = useCallback<
    NotebookStoreActions['updatePageContent']
  >((notebookId, sectionId, pageId, content) => {
    const now = isoNow()
    setState((prev) => ({
      ...prev,
      notebooks: prev.notebooks.map((n) => {
        if (n.id !== notebookId) return n
        return {
          ...n,
          updatedAt: now,
          sections: n.sections.map((s) => {
            if (s.id !== sectionId) return s
            return {
              ...s,
              updatedAt: now,
              pages: s.pages.map((p) =>
                p.id === pageId ? { ...p, content: content as any, updatedAt: now } : p,
              ),
            }
          }),
        }
      }),
    }))
  }, [])

  const setEditorJSON = useCallback((content: JSONContent) => {
    pendingEditorJSONRef.current = content
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = window.setTimeout(() => {
      const ids = activeIdsRef.current
      if (!ids.notebookId || !ids.sectionId || !ids.pageId) return
      updatePageContent(ids.notebookId, ids.sectionId, ids.pageId, pendingEditorJSONRef.current)
    }, 500)
  }, [updatePageContent])

  const setActivePage = useCallback<
    NotebookStoreActions['setActivePage']
  >((notebookId, sectionId, pageId) => {
    setState((prev) => ({
      ...prev,
      activeNotebookId: notebookId,
      activeSectionId: sectionId,
      activePageId: pageId,
    }))
  }, [])

  const createNotebook = useCallback(() => {
    const created = createNotebookWithDefaults('New Notebook')
    setState((prev) => ({
      notebooks: [created.notebook, ...prev.notebooks],
      activeNotebookId: created.notebook.id,
      activeSectionId: created.section.id,
      activePageId: created.page.id,
    }))
  }, [])

  const renameNotebook = useCallback(
    (notebookId: string, title: string) => {
      const now = isoNow()
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((n) =>
          n.id === notebookId ? { ...n, title: title || n.title, updatedAt: now } : n,
        ),
      }))
    },
    [],
  )

  const setNotebookEmoji = useCallback((notebookId: string, emoji: string) => {
    const now = isoNow()
    const next = (emoji || '').trim()
    if (!next) return
    setState((prev) => ({
      ...prev,
      notebooks: prev.notebooks.map((n) =>
        n.id === notebookId ? { ...n, emoji: next, updatedAt: now } : n,
      ),
    }))
  }, [])

  const deleteNotebook = useCallback((notebookId: string) => {
    setState((prev) => {
      const remaining = prev.notebooks.filter((n) => n.id !== notebookId)
      if (prev.activeNotebookId !== notebookId) {
        return { ...prev, notebooks: remaining }
      }
      const next = remaining[0]
      const nextSection = next?.sections[0]
      const nextPage = nextSection?.pages[0]
      return {
        notebooks: remaining.length ? remaining : prev.notebooks,
        activeNotebookId: next?.id ?? prev.activeNotebookId,
        activeSectionId: nextSection?.id ?? prev.activeSectionId,
        activePageId: nextPage?.id ?? prev.activePageId,
      }
    })
  }, [])

  const createSection = useCallback((notebookId: string, title?: string) => {
    const now = isoNow()
    const sectionId = uuid()
    const pageId = uuid()
    const page: Page = {
      id: pageId,
      title: 'Untitled',
      content: emptyDoc as any,
      createdAt: now,
      updatedAt: now,
    }
    const section: Section = {
      id: sectionId,
      title: title ?? 'New Section',
      pages: [page],
      createdAt: now,
      updatedAt: now,
    }

    setState((prev) => ({
      notebooks: prev.notebooks.map((n) =>
        n.id === notebookId
          ? {
              ...n,
              updatedAt: now,
              sections: [...n.sections, section],
            }
          : n,
      ),
      activeNotebookId: notebookId,
      activeSectionId: sectionId,
      activePageId: pageId,
    }))
  }, [])

  const renameSection = useCallback(
    (notebookId: string, sectionId: string, title: string) => {
      const now = isoNow()
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((n) => {
          if (n.id !== notebookId) return n
          return {
            ...n,
            updatedAt: now,
            sections: n.sections.map((s) =>
              s.id === sectionId ? { ...s, title: title || s.title, updatedAt: now } : s,
            ),
          }
        }),
      }))
    },
    [],
  )

  const deleteSection = useCallback((notebookId: string, sectionId: string) => {
    setState((prev) => {
      const nb = prev.notebooks.find((n) => n.id === notebookId)
      if (!nb) return prev
      const remainingSections = nb.sections.filter((s) => s.id !== sectionId)
      const nextNotebook = prev.notebooks.map((n) =>
        n.id === notebookId ? { ...n, sections: remainingSections } : n,
      )

      let nextActiveNotebookId = prev.activeNotebookId
      let nextActiveSectionId = prev.activeSectionId
      let nextActivePageId = prev.activePageId
      if (prev.activeNotebookId === notebookId && prev.activeSectionId === sectionId) {
        const fallbackSection = remainingSections[0]
        const fallbackPage = fallbackSection?.pages[0]
        nextActiveNotebookId = notebookId
        nextActiveSectionId = fallbackSection?.id ?? null
        nextActivePageId = fallbackPage?.id ?? null
      }

      return {
        ...prev,
        notebooks: nextNotebook,
        activeNotebookId: nextActiveNotebookId,
        activeSectionId: nextActiveSectionId,
        activePageId: nextActivePageId,
      }
    })
  }, [])

  const createPage = useCallback(
    (notebookId: string, sectionId: string, title?: string, content?: any) => {
      const now = isoNow()
      const pageId = uuid()
      const page: Page = {
        id: pageId,
        title: title ?? 'Untitled',
        content: (content ?? emptyDoc) as any,
        createdAt: now,
        updatedAt: now,
      }
      setState((prev) => ({
        notebooks: prev.notebooks.map((n) => {
          if (n.id !== notebookId) return n
          return {
            ...n,
            updatedAt: now,
            sections: n.sections.map((s) =>
              s.id === sectionId
                ? { ...s, updatedAt: now, pages: [...s.pages, page] }
                : s,
            ),
          }
        }),
        activeNotebookId: notebookId,
        activeSectionId: sectionId,
        activePageId: pageId,
      }))
    },
    [],
  )

  const renamePage = useCallback(
    (notebookId: string, sectionId: string, pageId: string, title: string) => {
      const now = isoNow()
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((n) => {
          if (n.id !== notebookId) return n
          return {
            ...n,
            updatedAt: now,
            sections: n.sections.map((s) => {
              if (s.id !== sectionId) return s
              return {
                ...s,
                updatedAt: now,
                pages: s.pages.map((p) =>
                  p.id === pageId ? { ...p, title: title || p.title, updatedAt: now } : p,
                ),
              }
            }),
          }
        }),
      }))
    },
    [],
  )

  const deletePage = useCallback((notebookId: string, sectionId: string, pageId: string) => {
    setState((prev) => {
      const nb = prev.notebooks.find((n) => n.id === notebookId)
      const sec = nb?.sections.find((s) => s.id === sectionId)
      if (!nb || !sec) return prev

      const remainingPages = sec.pages.filter((p) => p.id !== pageId)
      const notebooksNext = prev.notebooks.map((n) => {
        if (n.id !== notebookId) return n
        return {
          ...n,
          sections: n.sections.map((s) =>
            s.id === sectionId ? { ...s, pages: remainingPages } : s,
          ),
        }
      })

      let nextActiveNotebookId = prev.activeNotebookId
      let nextActiveSectionId = prev.activeSectionId
      let nextActivePageId = prev.activePageId
      if (
        prev.activeNotebookId === notebookId &&
        prev.activeSectionId === sectionId &&
        prev.activePageId === pageId
      ) {
        const fallback = remainingPages[0]
        nextActiveNotebookId = notebookId
        nextActiveSectionId = sectionId
        nextActivePageId = fallback?.id ?? null
      }

      return {
        ...prev,
        notebooks: notebooksNext,
        activeNotebookId: nextActiveNotebookId,
        activeSectionId: nextActiveSectionId,
        activePageId: nextActivePageId,
      }
    })
  }, [])

  const value = useMemo<NotebookStoreValue>(
    () => ({
      notebooks,
      activeNotebookId,
      activeSectionId,
      activePageId,
      activePage,
      activePageContent,
      setEditorJSON,
      replaceAll: (next) => setState(normalizeActiveIds(next)),
      lastSavedAt,
      getDraftEditorJSON: () => pendingEditorJSONRef.current,
      createNotebook,
      renameNotebook,
      deleteNotebook,
      setNotebookEmoji,
      createSection,
      renameSection,
      deleteSection,
      createPage,
      renamePage,
      deletePage,
      setActivePage,
      updatePageContent,
    }),
    [
      notebooks,
      activeNotebookId,
      activeSectionId,
      activePageId,
      activePage,
      activePageContent,
      setEditorJSON,
      lastSavedAt,
      // getDraftEditorJSON is stable by construction
      createNotebook,
      renameNotebook,
      deleteNotebook,
      setNotebookEmoji,
      createSection,
      renameSection,
      deleteSection,
      createPage,
      renamePage,
      deletePage,
      setActivePage,
      updatePageContent,
    ],
  )

  // Persist entire store (debounced 1s) on any change.
  useEffect(() => {
    const snapshot: NotebookStoreState = {
      notebooks,
      activeNotebookId,
      activeSectionId,
      activePageId,
    }

    if (persistTimerRef.current) window.clearTimeout(persistTimerRef.current)
    persistTimerRef.current = window.setTimeout(() => {
      const payload: PersistedDealpadDataV1 = { version: 1, state: snapshot }
      writeLocalStorage(STORAGE_KEY, JSON.stringify(payload))
      setLastSavedAt(Date.now())
    }, 1000)

    return () => {
      if (persistTimerRef.current) window.clearTimeout(persistTimerRef.current)
    }
  }, [notebooks, activeNotebookId, activeSectionId, activePageId])

  return (
    <NotebookStoreContext.Provider value={value}>
      {children}
    </NotebookStoreContext.Provider>
  )
}

export function useNotebookStore(): NotebookStoreValue {
  const ctx = useContext(NotebookStoreContext)
  if (!ctx) throw new Error('useNotebookStore must be used within NotebookStoreProvider')
  return ctx
}

