type TipTapNode = {
  type?: string
  attrs?: Record<string, any>
  text?: string
  marks?: { type: string; attrs?: Record<string, any> }[]
  content?: TipTapNode[]
}

function escapeMarkdownText(s: string) {
  return s.replace(/\\/g, '\\\\')
}

function escapeInlineCode(s: string) {
  const ticks = /`+/.exec(s)?.[0]?.length ?? 0
  const fence = '`'.repeat(Math.max(1, ticks + 1))
  return `${fence}${s}${fence}`
}

function applyMarks(text: string, marks?: TipTapNode['marks']) {
  if (!marks || marks.length === 0) return text

  // Apply code first so other wrappers don't mess with backticks.
  const code = marks.find((m) => m.type === 'code')
  let out = code ? escapeInlineCode(text) : escapeMarkdownText(text)

  const has = (t: string) => marks.some((m) => m.type === t)
  if (has('bold')) out = `**${out}**`
  if (has('italic')) out = `*${out}*`
  if (has('strike')) out = `~~${out}~~`
  if (has('underline')) out = `<u>${out}</u>`
  if (has('highlight')) out = `==${out}==`

  return out
}

function renderInline(node: TipTapNode): string {
  if (node.type === 'text') return applyMarks(node.text ?? '', node.marks)
  if (node.type === 'hardBreak') return '\n'
  if (node.content) return node.content.map(renderInline).join('')
  return ''
}

function renderBlock(node: TipTapNode, indent = ''): string[] {
  const type = node.type
  const lines: string[] = []

  const renderChildrenBlocks = (n: TipTapNode, childIndent = indent) =>
    (n.content ?? []).flatMap((c) => renderBlock(c, childIndent))

  if (type === 'doc') return renderChildrenBlocks(node, indent)

  if (type === 'paragraph') {
    const text = (node.content ?? []).map(renderInline).join('')
    lines.push(indent + text)
    lines.push('')
    return lines
  }

  if (type === 'heading') {
    const level = node.attrs?.level ?? 1
    const hashes = '#'.repeat(Math.min(6, Math.max(1, level)))
    const text = (node.content ?? []).map(renderInline).join('')
    lines.push(`${indent}${hashes} ${text}`.trimEnd())
    lines.push('')
    return lines
  }

  if (type === 'bulletList') {
    for (const li of node.content ?? []) {
      const liLines = renderListItem(li, indent, '- ')
      lines.push(...liLines)
    }
    lines.push('')
    return lines
  }

  if (type === 'orderedList') {
    let i = 1
    for (const li of node.content ?? []) {
      const liLines = renderListItem(li, indent, `${i}. `)
      lines.push(...liLines)
      i += 1
    }
    lines.push('')
    return lines
  }

  if (type === 'taskList') {
    for (const ti of node.content ?? []) {
      const checked = !!ti.attrs?.checked
      const prefix = checked ? '- [x] ' : '- [ ] '
      const tiLines = renderListItem(ti, indent, prefix, true)
      lines.push(...tiLines)
    }
    lines.push('')
    return lines
  }

  if (type === 'blockquote') {
    const inner = renderChildrenBlocks(node, indent)
      .filter((l) => l !== '')
      .map((l) => `${indent}> ${l.replace(/^\s+/, '')}`)
    lines.push(...inner)
    lines.push('')
    return lines
  }

  if (type === 'codeBlock') {
    const raw = collectText(node)
    lines.push(`${indent}\`\`\``)
    lines.push(...raw.split('\n').map((l) => indent + l))
    lines.push(`${indent}\`\`\``)
    lines.push('')
    return lines
  }

  if (type === 'horizontalRule') {
    lines.push(`${indent}---`)
    lines.push('')
    return lines
  }

  // listItem / taskItem (handled by parent)
  if (type === 'listItem' || type === 'taskItem') {
    return renderChildrenBlocks(node, indent)
  }

  // Fallback: render children
  return renderChildrenBlocks(node, indent)
}

function renderListItem(
  node: TipTapNode,
  indent: string,
  bullet: string,
  isTask = false,
): string[] {
  const out: string[] = []
  const children = node.content ?? []

  // Grab first paragraph-like content as the first line
  const first = children[0]
  const firstText =
    first && (first.type === 'paragraph' || first.type === 'heading')
      ? (first.content ?? []).map(renderInline).join('')
      : children.map(renderInline).join('')

  out.push(`${indent}${bullet}${firstText}`.trimEnd())

  // Nested lists under list item
  const rest = children.slice(1)
  for (const child of rest) {
    if (child.type === 'bulletList' || child.type === 'orderedList' || child.type === 'taskList') {
      out.push(...renderBlock(child, indent + '  '))
    } else if (child.type === 'paragraph') {
      const t = (child.content ?? []).map(renderInline).join('')
      out.push(`${indent}  ${t}`.trimEnd())
    } else if (isTask && child.type === 'taskList') {
      out.push(...renderBlock(child, indent + '  '))
    } else {
      out.push(...renderBlock(child, indent + '  ').filter((l) => l !== ''))
    }
  }

  return out
}

function collectText(node: TipTapNode): string {
  if (node.type === 'text') return node.text ?? ''
  if (node.type === 'hardBreak') return '\n'
  return (node.content ?? []).map(collectText).join('')
}

export function tiptapJSONToMarkdown(doc: any): string {
  const root = doc as TipTapNode
  const lines = renderBlock(root)

  // Trim trailing empty lines
  while (lines.length && lines[lines.length - 1] === '') lines.pop()
  return lines.join('\n')
}

