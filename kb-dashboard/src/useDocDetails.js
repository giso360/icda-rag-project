import { useEffect, useState } from 'react'
import { fetchEmbeddings, fetchText } from './api.js'
import { STATUS } from './pipeline.js'

const EMPTY = { loading: false, text: null, points: null, docId: null, textError: null, pointsError: null }

// Loads a document's extracted text (POST /text) when its accordion is opened, then its chunks
// (GET /embeddings/{id}, using the id from the first response). Both calls are async, so the UI
// stays responsive. They run again if the document's pipeline status changes while it is open.
export function useDocDetails(doc, open) {
  const [state, setState] = useState(EMPTY)
  const { name, status } = doc
  const hasText = STATUS[status].stage >= 1 && status !== 'PARSE_FAILED'
  const hasChunks = status === 'NOTIFIED'

  useEffect(() => {
    if (!open || !hasText) return
    const ctrl = new AbortController()
    const signal = AbortSignal.any([ctrl.signal, AbortSignal.timeout(20000)])
    const run = async () => {
      setState((s) => ({ ...s, loading: true }))
      let id = null
      try {
        const res = await fetchText(name, signal)
        id = res.id
        if (!ctrl.signal.aborted) setState((s) => ({ ...s, text: res.text_content ?? '', textError: null }))
      } catch (e) {
        if (!ctrl.signal.aborted) setState((s) => ({ ...s, textError: e.message }))
      }
      if (id != null && hasChunks) {
        try {
          const points = await fetchEmbeddings(id, signal)
          if (!ctrl.signal.aborted) setState((s) => ({ ...s, points, docId: id, pointsError: null }))
        } catch (e) {
          if (!ctrl.signal.aborted) setState((s) => ({ ...s, pointsError: e.message }))
        }
      }
      if (!ctrl.signal.aborted) setState((s) => ({ ...s, loading: false }))
    }
    run()
    return () => ctrl.abort()
  }, [name, open, hasText, hasChunks])

  return state
}
