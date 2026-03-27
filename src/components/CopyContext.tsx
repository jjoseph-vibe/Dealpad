import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Notebook, Page, Section } from '../types'
import { tiptapJSONToMarkdown } from '../utils/markdown'

type Toast = {
  id: string
  message: string
}

type CopyContextValue = {
  toast: (message: string) => void
  copyText: (text: string, toastMessage?: string) => Promise<void>
  copyPageMarkdown: (page: Page, tiptapJSONOverride?: any) => Promise<void>
  copyCurrentPageMarkdown: (page: Page, tiptapJSONOverride?: any) => Promise<void>
  copySectionMarkdown: (section: Section) => Promise<void>
  copyNotebookMarkdown: (notebook: Notebook) => Promise<void>
  copyAllMarkdown: (notebooks: Notebook[]) => Promise<void>
}

const CopyContext = createContext<CopyContextValue | null>(null)

function dateOnly(iso: string) {
  if (!iso) return new Date().toISOString().slice(0, 10)
  return iso.slice(0, 10)
}

function mdTrim(s: string) {
  return (s || '').trim()
}

function pageBlockMD(page: Page, asH2 = true, tiptapJSONOverride?: any) {
  const title = mdTrim(page.title) || 'Untitled'
  const date = dateOnly(page.updatedAt || page.createdAt)
  const contentMD = mdTrim(tiptapJSONToMarkdown(tiptapJSONOverride ?? page.content))

  const heading = asH2 ? `## ${title}` : `# ${title}`
  // Keep exactly one blank line after date, then content.
  return `${heading}\n*${date}*\n\n${contentMD}`.trimEnd()
}

function sectionMD(section: Section) {
  const header = `# ${mdTrim(section.title) || 'New Section'}`
  const blocks = (section.pages ?? []).map((p) => pageBlockMD(p, true))
  return [header, ...blocks].filter(Boolean).join('\n\n---\n\n').trimEnd()
}

function notebookTOC(notebook: Notebook) {
  const lines: string[] = []
  lines.push('## Table of Contents')
  for (const sec of notebook.sections ?? []) {
    lines.push(`- ${mdTrim(sec.title) || 'New Section'}`)
    for (const p of sec.pages ?? []) {
      lines.push(`  - ${mdTrim(p.title) || 'Untitled'}`)
    }
  }
  return lines.join('\n')
}

function notebookMD(notebook: Notebook) {
  const title = mdTrim(notebook.title) || 'New Notebook'
  const header = `# ${title} — Full Context`
  const toc = notebookTOC(notebook)

  const sections: string[] = []
  for (const sec of notebook.sections ?? []) {
    const secHeader = `# ${mdTrim(sec.title) || 'New Section'}`
    const pages = (sec.pages ?? []).map((p) => pageBlockMD(p, true))
    sections.push([secHeader, ...pages].filter(Boolean).join('\n\n---\n\n').trimEnd())
  }

  return [header, '', toc, '', '---', '', ...sections].join('\n').trimEnd()
}

function allNotebooksMD(notebooks: Notebook[]) {
  const date = new Date().toISOString().slice(0, 10)
  const header = `# DealPad — Complete Notes Export\n*Exported ${date}*\n`
  const notebookBlocks = notebooks.map((n) => notebookMD(n)).filter(Boolean)
  return [header.trimEnd(), '', ...notebookBlocks.join('\n\n---\n\n').split('\n')].join(
    '\n',
  ).trimEnd()
}

async function writeClipboard(text: string) {
  const normalized = text.replace(/\r\n/g, '\n')
  try {
    await navigator.clipboard.writeText(normalized)
    return
  } catch {
    // Fallback
  }

  const el = document.createElement('textarea')
  el.value = normalized
  el.setAttribute('readonly', 'true')
  el.style.position = 'fixed'
  el.style.left = '-9999px'
  document.body.appendChild(el)
  el.select()
  document.execCommand('copy')
  el.remove()
}

export function CopyContextProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timersRef = useRef<Record<string, number>>({})

  const toast = useCallback((message: string) => {
    const id =
      (typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : String(Math.random())) + Date.now()

    setToasts((prev) => [...prev, { id, message }])
    if (timersRef.current[id]) window.clearTimeout(timersRef.current[id])
    timersRef.current[id] = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
      delete timersRef.current[id]
    }, 2000)
  }, [])

  const copyText = useCallback(
    async (text: string, toastMessage?: string) => {
      await writeClipboard(text)
      if (toastMessage) toast(toastMessage)
    },
    [toast],
  )

  const copyPageMarkdown = useCallback(
    async (page: Page, tiptapJSONOverride?: any) => {
      const date = dateOnly(page.updatedAt || page.createdAt)
      const title = mdTrim(page.title) || 'Untitled'
      const contentMD = mdTrim(tiptapJSONToMarkdown(tiptapJSONOverride ?? page.content))
      const md = `# ${title}\n*${date}*\n\n${contentMD}`.trimEnd()
      await copyText(md, 'Copied!')
    },
    [copyText],
  )

  const copyCurrentPageMarkdown = useCallback(
    async (page: Page, tiptapJSONOverride?: any) => {
      const date = dateOnly(page.updatedAt || page.createdAt)
      const title = mdTrim(page.title) || 'Untitled'
      const contentMD = mdTrim(tiptapJSONToMarkdown(tiptapJSONOverride ?? page.content))
      const md = `# ${title}\n*${date}*\n\n${contentMD}`.trimEnd()
      await copyText(md, 'Copied!')
    },
    [copyText],
  )

  const copySectionMarkdown = useCallback(
    async (section: Section) => {
      const md = sectionMD(section)
      const n = section.pages?.length ?? 0
      await copyText(md, `Copied ${n} pages!`)
    },
    [copyText],
  )

  const copyNotebookMarkdown = useCallback(
    async (notebook: Notebook) => {
      const md = notebookMD(notebook)
      const m = notebook.sections?.length ?? 0
      const n =
        notebook.sections?.reduce((acc, s) => acc + (s.pages?.length ?? 0), 0) ?? 0
      await copyText(md, `Copied ${n} pages from ${m} sections!`)
    },
    [copyText],
  )

  const copyAllMarkdown = useCallback(
    async (notebooks: Notebook[]) => {
      const md = allNotebooksMD(notebooks)
      const n =
        notebooks.reduce(
          (acc, nb) =>
            acc + (nb.sections?.reduce((a, s) => a + (s.pages?.length ?? 0), 0) ?? 0),
          0,
        ) ?? 0
      await copyText(md, `Copied ${n} pages!`)
    },
    [copyText],
  )

  const value = useMemo<CopyContextValue>(
    () => ({
      toast,
      copyText,
      copyPageMarkdown,
      copyCurrentPageMarkdown,
      copySectionMarkdown,
      copyNotebookMarkdown,
      copyAllMarkdown,
    }),
    [
      toast,
      copyText,
      copyPageMarkdown,
      copyCurrentPageMarkdown,
      copySectionMarkdown,
      copyNotebookMarkdown,
      copyAllMarkdown,
    ],
  )

  return (
    <CopyContext.Provider value={value}>
      {children}
      <div className="fixed bottom-3 right-3 z-50 flex max-w-[min(360px,calc(100vw-24px))] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="rounded-md bg-green-600 px-3 py-2 text-sm text-white shadow-sm"
          >
            {t.message}
          </div>
        ))}
      </div>
    </CopyContext.Provider>
  )
}

export function useCopyContext(): CopyContextValue {
  const ctx = useContext(CopyContext)
  if (!ctx) throw new Error('useCopyContext must be used within CopyContextProvider')
  return ctx
}

