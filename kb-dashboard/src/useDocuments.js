import { useEffect, useState } from 'react'
import { fetchDocuments, toDoc } from './api.js'

// Polls GET /documents. The next request is scheduled only after the previous one has finished,
// so slow responses never pile up. Requests are async and time out after 5 s, and state is only
// updated when the data actually changed, so polling never blocks or needlessly re-renders the UI.
export function useDocuments(intervalMs = 1000) {
  const [state, setState] = useState({ docs: [], loaded: false, error: null })

  useEffect(() => {
    let stopped = false
    let timer
    let last = null

    const tick = async () => {
      if (!document.hidden) {
        try {
          const rows = await fetchDocuments(AbortSignal.timeout(5000))
          if (stopped) return
          const json = JSON.stringify(rows)
          if (json !== last) {
            last = json
            setState({ docs: rows.map(toDoc), loaded: true, error: null })
          } else {
            setState((s) => (s.error || !s.loaded ? { ...s, loaded: true, error: null } : s))
          }
        } catch (e) {
          if (stopped) return
          setState((s) => ({ ...s, loaded: true, error: e.message || 'Request failed' }))
        }
      }
      if (!stopped) timer = setTimeout(tick, intervalMs)
    }

    tick()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [intervalMs])

  return state
}
