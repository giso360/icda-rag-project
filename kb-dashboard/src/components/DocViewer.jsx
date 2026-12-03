import { useEffect } from 'react'
import { CloseIcon } from './Icons.jsx'
import { FileBadge, StatusPill, textState } from './Pieces.jsx'
import { useDocDetails } from '../useDocDetails.js'

// Side panel that shows one document: its details and the extracted text.
export default function DocViewer({ doc, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const { text, note } = textState(doc, useDocDetails(doc, true))

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={doc.name}>
        <div className="drawer-head">
          <FileBadge type={doc.type} />
          <h2>{doc.name}</h2>
          <button className="icon-btn" aria-label="Close" onClick={onClose} autoFocus>
            <CloseIcon />
          </button>
        </div>
        <dl className="facts">
          <div>
            <dt>Status</dt>
            <dd><StatusPill status={doc.status} /></dd>
          </div>
          <div>
            <dt>Images</dt>
            <dd>{doc.images}</dd>
          </div>
        </dl>
        <h3>Extracted text</h3>
        {text ? <p className="excerpt">{text}</p> : <p className="doc-note drawer-note">{note}</p>}
      </aside>
    </>
  )
}
