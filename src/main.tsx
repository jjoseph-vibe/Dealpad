import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ThemeProvider } from './stores/theme.tsx'
import { NotebookStoreProvider } from './stores/notebookStore.tsx'
import { CopyContextProvider } from './components/CopyContext.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <NotebookStoreProvider>
        <CopyContextProvider>
          <App />
        </CopyContextProvider>
      </NotebookStoreProvider>
    </ThemeProvider>
  </StrictMode>,
)
