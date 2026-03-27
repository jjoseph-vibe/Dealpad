import { useEffect, useState } from 'react'

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia(query).matches
  })

  useEffect(() => {
    const mql = window.matchMedia(query)
    const onChange = () => setMatches(mql.matches)
    onChange()
    if ('addEventListener' in mql) mql.addEventListener('change', onChange)
    else (mql as any).addListener(onChange)
    return () => {
      if ('removeEventListener' in mql) mql.removeEventListener('change', onChange)
      else (mql as any).removeListener(onChange)
    }
  }, [query])

  return matches
}

