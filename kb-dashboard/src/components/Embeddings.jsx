import { useEffect, useState } from 'react'
import { fetchVector } from '../api.js'
import { CloseIcon } from './Icons.jsx'

function useEscape(onClose) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
}

function ModalHead({ title, id, onClose }) {
  return (
    <div className="modal-head">
      <div>
        <h2>{title}</h2>
        <p className="hash">{id}</p>
      </div>
      <button className="icon-btn" aria-label="Close" onClick={onClose} autoFocus>
        <CloseIcon />
      </button>
    </div>
  )
}

function ChunkModal({ point, onClose }) {
  useEscape(onClose)
  const { content } = point.payload || {}
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-label={`Chunk ${point.id}`}>
        <ModalHead title="Chunk" id={point.id} onClose={onClose} />
        <p className="modal-facts">Stored in Qdrant collection ICDA_RAG.</p>
        <pre className="vector" tabIndex={0}>{content || 'This point has no text content.'}</pre>
      </div>
    </>
  )
}

// The vector is requested from Qdrant when the modal opens, one point at a time.
function VectorModal({ point, onClose }) {
  useEscape(onClose)
  const [state, setState] = useState({ vector: null, error: null })
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const ctrl = new AbortController()
    fetchVector(point.id, AbortSignal.any([ctrl.signal, AbortSignal.timeout(15000)]))
      .then((vector) => setState({ vector, error: null }))
      .catch((e) => !ctrl.signal.aborted && setState({ vector: null, error: e.message }))
    return () => ctrl.abort()
  }, [point.id])

  const { vector, error } = state
  const copy = () =>
    navigator.clipboard?.writeText(JSON.stringify(vector)).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-label={`Vector for point ${point.id}`}>
        <ModalHead title="Vector" id={point.id} onClose={onClose} />
        <p className="modal-facts">
          {vector ? `Collection ICDA_RAG, ${vector.length} dimensions, Cosine distance.` : 'Collection ICDA_RAG, Cosine distance.'}
        </p>
        <pre className="vector" tabIndex={0}>
          {vector ? `[${vector.join(', ')}]` : error ? `Could not load the vector (${error}).` : 'Loading the vector…'}
        </pre>
        {vector && (
          <div className="modal-foot">
            <button type="button" className="btn btn-quiet" onClick={copy}>
              {copied ? 'Copied' : 'Copy vector'}
            </button>
          </div>
        )}
      </div>
    </>
  )
}

// Embeddings group of the document accordion: the chunk count and the Qdrant points.
export default function Embeddings({ doc, details }) {
  const [view, setView] = useState(null) // { kind: 'chunk' | 'vector', point }
  const { points, pointsError, loading } = details

  if (doc.status !== 'NOTIFIED') {
    return <p className="meta-wait">Available once the document has been completed and stored in Qdrant.</p>
  }
  if (!points) {
    return (
      <p className="meta-wait">
        {pointsError ? `Could not load the chunks (${pointsError}).` : loading ? 'Loading chunks…' : 'Open the document to load its chunks.'}
      </p>
    )
  }

  const close = () => setView(null)
  return (
    <>
      <p className="meta-count">
        <b>{points.length}</b> {points.length === 1 ? 'chunk' : 'chunks'}
      </p>
      <ul className="points" aria-label="Qdrant points">
        {points.map((p) => (
          <li key={p.id} className="point">
            <span className="hash">{p.id}</span>
            <span className="point-actions">
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => setView({ kind: 'chunk', point: p })}>
                View chunk
              </button>
              <button
                type="button"
                className="btn btn-quiet btn-sm"
                onClick={() => setView({ kind: 'vector', point: p })}
              >
                View vector
              </button>
            </span>
          </li>
        ))}
      </ul>
      {view?.kind === 'chunk' && <ChunkModal point={view.point} onClose={close} />}
      {view?.kind === 'vector' && <VectorModal point={view.point} onClose={close} />}
    </>
  )
}
