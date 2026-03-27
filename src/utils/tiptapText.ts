type TipTapNode = {
  type?: string
  text?: string
  content?: TipTapNode[]
}

export function tiptapJSONToPlainText(doc: any): string {
  const root = doc as TipTapNode
  const parts: string[] = []

  const walk = (n: TipTapNode) => {
    if (!n) return
    if (n.type === 'text' && typeof n.text === 'string') {
      parts.push(n.text)
      return
    }
    if (n.type === 'hardBreak') {
      parts.push('\n')
      return
    }
    if (Array.isArray(n.content)) {
      for (const c of n.content) walk(c)
      // Add spacing between block-ish nodes
      if (n.type && ['paragraph', 'heading', 'listItem', 'taskItem', 'blockquote'].includes(n.type)) {
        parts.push(' ')
      }
    }
  }

  walk(root)
  return parts
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/\s+\n/g, '\n')
    .trim()
}

