import { useRef, useState } from 'react'
import { FileBadge, StatusPill } from './Pieces.jsx'
import { BinIcon, EyeIcon, UploadIcon } from './Icons.jsx'
import DocViewer from './DocViewer.jsx'
import { isRemovable } from '../pipeline.js'
import { addDocuments, removeDocument } from '../api.js'

export default function KnowledgeBase({ docs }) {
  const [viewing, setViewing] = useState(null)
  const [confirming, setConfirming] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null) // { kind: 'ok' | 'error', lines: string[] }
  const fileInput = useRef(null)
  const viewed = docs.find((d) => d.id === viewing)

  const remove = async (d) => {
    setConfirming(null)
    setBusy(true)
    try {
      await removeDocument(d.name)
      if (viewing === d.id) setViewing(null)
      setNotice({ kind: 'ok', lines: [`Removed ${d.name}.`] })
    } catch (e) {
      setNotice({ kind: 'error', lines: [`Could not remove ${d.name}: ${e.message}`] })
    } finally {
      setBusy(false)
    }
  }

  const upload = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = '' // lets the same file be chosen again
    if (!files.length) return
    setBusy(true)
    try {
      const { results } = await addDocuments(files)
      const added = results.filter((r) => r.status === 'added').length
      const problems = results.filter((r) => r.status !== 'added').map((r) => `${r.name || 'File'}: ${r.detail}`)
      setNotice({
        kind: problems.length ? 'error' : 'ok',
        lines: [`${added} of ${results.length} ${results.length === 1 ? 'file' : 'files'} added.`, ...problems],
      })
    } catch (err) {
      setNotice({ kind: 'error', lines: [`Upload failed: ${err.message}`] })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Knowledge base</h1>
        <p>
          The documents ICDA can search and answer from. New files are picked up from the watched folder
          automatically.
        </p>
      </header>

      <div className="kb-toolbar">
        <p className="count">
          {docs.length} {docs.length === 1 ? 'document' : 'documents'}
        </p>
        <input ref={fileInput} type="file" multiple accept=".pdf,.docx,.txt" hidden onChange={upload} />
        <button className="btn" disabled={busy} onClick={() => fileInput.current?.click()}>
          <UploadIcon /> Upload documents
        </button>
      </div>

      {notice && (
        <div className={notice.kind === 'error' ? 'form-error' : 'hint'} role="status">
          {notice.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          <button className="btn btn-quiet btn-sm" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      {docs.length === 0 ? (
        <p className="empty big">
          The knowledge base is empty. Upload a PDF, DOCX or TXT file, or drop one into the watched folder.
        </p>
      ) : (
        <ul className="ribbons">
          {docs.map((d) => (
            <li key={d.id} className="ribbon ribbon-kb">
              <FileBadge type={d.type} />
              <div className="ribbon-main">
                <span className="ribbon-name">{d.name}</span>
                <span className="ribbon-meta">
                  {d.images} {d.images === 1 ? 'image' : 'images'}
                </span>
              </div>
              <StatusPill status={d.status} />
              {confirming === d.id ? (
                <div className="confirm" role="alertdialog" aria-label={`Remove ${d.name}?`}>
                  <span>Delete this document?</span>
                  <button className="btn btn-danger" autoFocus onClick={() => remove(d)}>
                    Delete
                  </button>
                  <button className="btn btn-quiet" onClick={() => setConfirming(null)}>
                    Keep
                  </button>
                </div>
              ) : (
                <div className="actions">
                  <button
                    className="icon-btn"
                    aria-label={`View ${d.name}`}
                    title="View"
                    onClick={() => setViewing(d.id)}
                  >
                    <EyeIcon />
                  </button>
                  <button
                    className="icon-btn icon-bin"
                    aria-label={`Remove ${d.name}`}
                    title={isRemovable(d) ? 'Remove' : 'Can be removed once processing has completed or failed'}
                    disabled={busy || !isRemovable(d)}
                    onClick={() => setConfirming(d.id)}
                  >
                    <BinIcon />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {viewed && <DocViewer doc={viewed} onClose={() => setViewing(null)} />}
    </div>
  )
}
