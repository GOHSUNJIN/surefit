import { useEffect } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — SureFit` : 'SureFit'
    return () => { document.title = 'SureFit' }
  }, [title])
}
