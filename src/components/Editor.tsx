import { useEffect, useMemo, useRef, useState } from 'react'
import { EditorContent, useEditor, type JSONContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Underline from '@tiptap/extension-underline'
import Highlight from '@tiptap/extension-highlight'
import { useCopyContext } from './CopyContext'
import { tiptapJSONToPlainText } from '../utils/tiptapText'
import { useNotebookStore } from '../stores/notebookStore'

type ToolbarButtonProps = {
  label: string
  isActive?: boolean
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}

function ToolbarButton({
  label,
  isActive,
  disabled,
  onClick,
  children,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className={[
        'inline-flex h-11 w-11 items-center justify-center rounded-md md:h-8 md:w-8',
        'text-[#1a1a1a]/70 hover:text-[#1a1a1a] hover:bg-black/5',
        'dark:text-[#e0e0e0]/70 dark:hover:text-[#e0e0e0] dark:hover:bg-white/10',
        'disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-inherit',
        isActive ? 'text-[#2563eb] dark:text-[#3b82f6]' : '',
      ].join(' ')}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

function HrIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M4 12h16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function QuoteIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M8 7H6a3 3 0 0 0-3 3v7h7v-7a3 3 0 0 0-3-3Zm13 0h-2a3 3 0 0 0-3 3v7h7v-7a3 3 0 0 0-3-3Z"
        fill="currentColor"
      />
    </svg>
  )
}

function CodeBlockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M8 9 5 12l3 3M16 9l3 3-3 3M14 7l-4 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ListIcon({ ordered }: { ordered?: boolean }) {
  return ordered ? (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M8 6h13M8 12h13M8 18h13"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M4 6h.01M4 12h.01M4 18h.01"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M8 6h13M8 12h13M8 18h13"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M4 6h.01M4 12h.01M4 18h.01"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  )
}

function TaskIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M9 6h12M9 12h12M9 18h12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M4 6.5 5.2 7.7 7.8 5.1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 12h3M4 18h3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

type EditorProps = {
  pageId: string | null
  pageTitle: string
  pageUpdatedAt: string
  content: JSONContent
  onContentChange: (content: JSONContent) => void
  density?: 'comfortable' | 'compact'
}

function ClipboardIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M9 4h6m-6 0a2 2 0 0 0-2 2v2m2-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m0 0a2 2 0 0 1 2 2v2m-2-4H9m-2 6h10m-10 4h10m-10 4h8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Editor({
  pageId,
  pageTitle,
  pageUpdatedAt,
  content,
  onContentChange,
  density = 'comfortable',
}: EditorProps) {
  const lastLoadedPageIdRef = useRef<string | null>(null)
  const { copyPageMarkdown } = useCopyContext()
  const { activeNotebookId, activeSectionId, renamePage } = useNotebookStore()

  const [titleEditing, setTitleEditing] = useState(false)
  const [titleDraft, setTitleDraft] = useState(pageTitle)
  const [wordCount, setWordCount] = useState(0)

  useEffect(() => setTitleDraft(pageTitle), [pageTitle])

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: {
          HTMLAttributes: {
            class:
              'rounded-md border border-[#e0e0e0] bg-[#f5f5f5] p-3 text-sm dark:border-[#2a2a2a] dark:bg-[#1a1a1a]',
          },
        },
        blockquote: {
          HTMLAttributes: {
            class:
              'border-l-2 border-[#e0e0e0] pl-3 text-[#1a1a1a]/80 dark:border-[#2a2a2a] dark:text-[#e0e0e0]/80',
          },
        },
      }),
      Placeholder.configure({
        placeholder: 'Start typing...',
        emptyEditorClass:
          'before:content-[attr(data-placeholder)] before:float-left before:h-0 before:text-[#1a1a1a]/40 before:pointer-events-none dark:before:text-[#e0e0e0]/40',
      }),
      Underline,
      Highlight.configure({
        multicolor: false,
        HTMLAttributes: {
          class:
            'rounded-sm bg-[#2563eb]/15 text-[#1a1a1a] dark:bg-[#3b82f6]/20 dark:text-[#e0e0e0]',
        },
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
        HTMLAttributes: {
          class: 'not-prose',
        },
      }),
    ],
    [],
  )

  const editor = useEditor({
    extensions,
    content,
    editorProps: {
      attributes: {
        class: [
          'min-h-full outline-none',
          'text-[15px] leading-6',
          'text-[#1a1a1a] dark:text-[#e0e0e0]',
        ].join(' '),
      },
    },
    onUpdate({ editor }) {
      onContentChange(editor.getJSON())
      const plain = tiptapJSONToPlainText(editor.getJSON())
      const words = plain ? plain.trim().split(/\s+/).filter(Boolean).length : 0
      setWordCount(words)
    },
  })

  useEffect(() => {
    if (!editor) return
    // Load page content when active page changes.
    if (pageId && lastLoadedPageIdRef.current !== pageId) {
      lastLoadedPageIdRef.current = pageId
      editor.commands.setContent(content, { emitUpdate: false })
      return
    }
    // Also react to external content changes for the same page (rare, but safe).
    if (pageId && lastLoadedPageIdRef.current === pageId) {
      // Avoid excessive resets by comparing JSON snapshots.
      const current = editor.getJSON()
      const same = JSON.stringify(current) === JSON.stringify(content)
      if (!same) editor.commands.setContent(content, { emitUpdate: false })
    }
  }, [editor, pageId, content])

  if (!editor) return null

  const can = (cb: () => boolean) => cb()

  const sidePad = density === 'compact' ? 'px-6' : 'px-4 md:px-10'

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-[#e0e0e0] dark:border-[#2a2a2a]">
        <div className={['flex items-center justify-between gap-2 py-2', sidePad].join(' ')}>
          <div className="flex flex-nowrap items-center gap-1 overflow-x-auto md:flex-wrap">
            <ToolbarButton
              label="Bold"
              isActive={editor.isActive('bold')}
              disabled={!can(() => editor.can().chain().focus().toggleBold().run())}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <span className="text-sm font-semibold">B</span>
            </ToolbarButton>
          <ToolbarButton
            label="Italic"
            isActive={editor.isActive('italic')}
            disabled={!can(() => editor.can().chain().focus().toggleItalic().run())}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <span className="text-sm italic">I</span>
          </ToolbarButton>
          <ToolbarButton
            label="Underline"
            isActive={editor.isActive('underline')}
            disabled={
              !can(() => editor.can().chain().focus().toggleUnderline().run())
            }
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <span className="text-sm underline">U</span>
          </ToolbarButton>
          <ToolbarButton
            label="Strikethrough"
            isActive={editor.isActive('strike')}
            disabled={!can(() => editor.can().chain().focus().toggleStrike().run())}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <span className="text-sm line-through">S</span>
          </ToolbarButton>
          <ToolbarButton
            label="Highlight"
            isActive={editor.isActive('highlight')}
            disabled={
              !can(() => editor.can().chain().focus().toggleHighlight().run())
            }
            onClick={() => editor.chain().focus().toggleHighlight().run()}
          >
            <span className="text-sm">H</span>
          </ToolbarButton>

          <div className="mx-1 h-5 w-px bg-[#e0e0e0] dark:bg-[#2a2a2a]" />

          <ToolbarButton
            label="Heading 1"
            isActive={editor.isActive('heading', { level: 1 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          >
            <span className="text-[11px] font-semibold">H1</span>
          </ToolbarButton>
          <ToolbarButton
            label="Heading 2"
            isActive={editor.isActive('heading', { level: 2 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <span className="text-[11px] font-semibold">H2</span>
          </ToolbarButton>
          <ToolbarButton
            label="Heading 3"
            isActive={editor.isActive('heading', { level: 3 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <span className="text-[11px] font-semibold">H3</span>
          </ToolbarButton>

          <div className="mx-1 h-5 w-px bg-[#e0e0e0] dark:bg-[#2a2a2a]" />

          <ToolbarButton
            label="Bullet list"
            isActive={editor.isActive('bulletList')}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <ListIcon />
          </ToolbarButton>
          <ToolbarButton
            label="Ordered list"
            isActive={editor.isActive('orderedList')}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListIcon ordered />
          </ToolbarButton>
          <ToolbarButton
            label="Task list"
            isActive={editor.isActive('taskList')}
            onClick={() => editor.chain().focus().toggleTaskList().run()}
          >
            <TaskIcon />
          </ToolbarButton>
          <ToolbarButton
            label="Blockquote"
            isActive={editor.isActive('blockquote')}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <QuoteIcon />
          </ToolbarButton>
          <ToolbarButton
            label="Code block"
            isActive={editor.isActive('codeBlock')}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          >
            <CodeBlockIcon />
          </ToolbarButton>
          <ToolbarButton
            label="Horizontal rule"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
          >
            <HrIcon />
          </ToolbarButton>
          </div>

          <button
            type="button"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md px-2 text-sm text-[#1a1a1a]/70 transition-colors duration-150 hover:bg-black/5 hover:text-[#1a1a1a] dark:text-[#e0e0e0]/70 dark:hover:bg-white/10 dark:hover:text-[#e0e0e0] md:h-9"
            onClick={() =>
              void copyPageMarkdown(
                {
                  id: pageId ?? '',
                  title: pageTitle || 'Untitled',
                  content: editor.getJSON() as any,
                  createdAt: pageUpdatedAt,
                  updatedAt: pageUpdatedAt,
                },
                editor.getJSON(),
              )
            }
            aria-label="Copy page"
            title="Copy"
          >
            <ClipboardIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Copy</span>
          </button>
        </div>
      </div>

      <div
        className={[
          'min-h-0 flex-1 overflow-auto',
          density === 'compact' ? 'px-6 pt-6' : 'px-4 pt-6 md:px-10',
          'bg-white dark:bg-[#0f0f0f]',
          // content spacing + element styling (Tailwind-only via arbitrary selectors)
          '[&_.ProseMirror]:min-h-full',
          '[&_.ProseMirror]:pb-10',
          '[&_.ProseMirror_p]:my-3',
          '[&_.ProseMirror_h1]:my-4 [&_.ProseMirror_h1]:text-3xl [&_.ProseMirror_h1]:font-semibold',
          '[&_.ProseMirror_h2]:my-4 [&_.ProseMirror_h2]:text-2xl [&_.ProseMirror_h2]:font-semibold',
          '[&_.ProseMirror_h3]:my-3 [&_.ProseMirror_h3]:text-xl [&_.ProseMirror_h3]:font-semibold',
          '[&_.ProseMirror_ul]:my-3 [&_.ProseMirror_ul]:pl-6 [&_.ProseMirror_ul]:list-disc',
          '[&_.ProseMirror_ol]:my-3 [&_.ProseMirror_ol]:pl-6 [&_.ProseMirror_ol]:list-decimal',
          '[&_.ProseMirror_hr]:my-6 [&_.ProseMirror_hr]:border-0 [&_.ProseMirror_hr]:h-px [&_.ProseMirror_hr]:bg-[#e0e0e0] dark:[&_.ProseMirror_hr]:bg-[#2a2a2a]',
          '[&_.ProseMirror_code]:rounded-sm [&_.ProseMirror_code]:bg-[#f5f5f5] [&_.ProseMirror_code]:px-1 [&_.ProseMirror_code]:py-0.5 [&_.ProseMirror_code]:text-[13px] dark:[&_.ProseMirror_code]:bg-[#1a1a1a]',
          // task list styling
          '[&_.ProseMirror_ul[data-type=taskList]]:list-none [&_.ProseMirror_ul[data-type=taskList]]:pl-0',
          '[&_.ProseMirror_li[data-type=taskItem]]:flex [&_.ProseMirror_li[data-type=taskItem]]:gap-2 [&_.ProseMirror_li[data-type=taskItem]]:items-start',
          '[&_.ProseMirror_li[data-type=taskItem]_input[type=checkbox]]:mt-1',
          '[&_.ProseMirror_li[data-type=taskItem]_input[type=checkbox]]:h-4 [&_.ProseMirror_li[data-type=taskItem]_input[type=checkbox]]:w-4',
          '[&_.ProseMirror_li[data-type=taskItem]_input[type=checkbox]]:rounded',
          '[&_.ProseMirror_li[data-type=taskItem]_input[type=checkbox]]:border [&_.ProseMirror_li[data-type=taskItem]_input[type=checkbox]]:border-[#e0e0e0]',
          'dark:[&_.ProseMirror_li[data-type=taskItem]_input[type=checkbox]]:border-[#2a2a2a]',
          '[&_.ProseMirror_li[data-type=taskItem]_input[type=checkbox]]:accent-[#2563eb] dark:[&_.ProseMirror_li[data-type=taskItem]_input[type=checkbox]]:accent-[#3b82f6]',
          '[&_.ProseMirror_li[data-type=taskItem]_label]:cursor-pointer',
        ].join(' ')}
      >
        <div className="pb-4">
          {titleEditing ? (
            <input
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => {
                setTitleEditing(false)
                if (activeNotebookId && activeSectionId && pageId) {
                  renamePage(
                    activeNotebookId,
                    activeSectionId,
                    pageId,
                    titleDraft.trim() || 'Untitled',
                  )
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                if (e.key === 'Escape') {
                  setTitleDraft(pageTitle)
                  setTitleEditing(false)
                }
              }}
              className="w-full bg-transparent text-2xl font-semibold text-[#1a1a1a] outline-none dark:text-[#e0e0e0]"
              aria-label="Page title"
              autoFocus
            />
          ) : (
            <button
              type="button"
              onClick={() => setTitleEditing(true)}
              className="w-full text-left text-2xl font-semibold text-[#1a1a1a] transition-colors duration-150 hover:text-[#2563eb] dark:text-[#e0e0e0] dark:hover:text-[#3b82f6]"
              title="Click to rename"
            >
              {pageTitle || 'Untitled'}
            </button>
          )}
        </div>
        <EditorContent editor={editor} className="h-full" />
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-[#e0e0e0] bg-white/70 px-2 py-1 text-xs text-[#1a1a1a]/70 backdrop-blur dark:border-[#2a2a2a] dark:bg-[#0f0f0f]/70 dark:text-[#e0e0e0]/70">
        {wordCount} words
      </div>

    </div>
  )
}

