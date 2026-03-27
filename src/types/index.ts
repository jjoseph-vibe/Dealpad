export interface Page {
  id: string // UUID
  title: string // Page title (default "Untitled")
  content: any // TipTap JSON content
  createdAt: string // ISO date
  updatedAt: string // ISO date
}

export interface Section {
  id: string
  title: string // Section title (default "New Section")
  pages: Page[]
  createdAt: string
  updatedAt: string
}

export interface Notebook {
  id: string
  title: string // Notebook title (default "New Notebook")
  emoji: string // Single emoji for visual identification (default "📓")
  sections: Section[]
  createdAt: string
  updatedAt: string
}

