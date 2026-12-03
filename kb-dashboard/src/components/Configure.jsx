import { useState } from 'react'
import { BinIcon, FolderIcon } from './Icons.jsx'

// Absolute POSIX path (/files/docs) or Windows path (C:\docs, \\server\share).
const ABSOLUTE = /^(\/|[A-Za-z]:[\\/]|\\\\)/

const normalise = (p) => (p.length > 1 ? p.replace(/[\\/]+$/, '') : p)

export default function Configure({ folders, onAdd, onToggle, onRemove }) {
  const [path, setPath] = useState('')
  const [recursive, setRecursive] = useState(true)
  const [error, setError] = useState('')
  const [confirming, setConfirming] = useState(null)

  const submit = (e) => {
    e.preventDefault()
    const value = normalise(path.trim())
    if (!value) return setError('Enter a folder path, for example /files/incoming_docs.')
    if (!ABSOLUTE.test(value)) return setError('Use a full path that starts with / or a drive letter, for example C:\\Reports.')
    if (folders.some((f) => f.path.toLowerCase() === value.toLowerCase()))
      return setError('This folder is already in the list.')
    onAdd({ path: value, recursive })
    setPath('')
    setError('')
  }

  const watching = folders.filter((f) => f.enabled).length

  return (
    <div className="page">
      <header className="page-head">
        <h1>Configure</h1>
        <p>Choose the folders where the knowledge base documents live. ICDA reads PDF, DOCX and TXT files from every folder that is watching.</p>
      </header>

      <form className="tile form-tile" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="folder-path">Folder path</label>
          <input
            id="folder-path"
            type="text"
            value={path}
            placeholder="/files/incoming_docs"
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? 'folder-error' : undefined}
            onChange={(e) => {
              setPath(e.target.value)
              if (error) setError('')
            }}
          />
        </div>
        <label className="check">
          <input type="checkbox" checked={recursive} onChange={(e) => setRecursive(e.target.checked)} />
          Include subfolders
        </label>
        <button className="btn" type="submit">Add folder</button>
        {error && (
          <p id="folder-error" className="form-error" role="alert">
            {error}
          </p>
        )}
      </form>

      <p className="count">
        {folders.length} {folders.length === 1 ? 'folder' : 'folders'}, {watching} watching
      </p>

      {folders.length === 0 ? (
        <p className="empty big">No folders yet. Add a folder above so ICDA knows where to find documents.</p>
      ) : (
        <ul className="ribbons">
          {folders.map((f) => (
            <li key={f.path} className={`ribbon ribbon-folder ${f.enabled ? '' : 'ribbon-paused'}`}>
              <span className="folder-icon">
                <FolderIcon />
              </span>
              <div className="ribbon-main">
                <span className="ribbon-name folder-path">{f.path}</span>
                <span className="ribbon-meta">
                  {f.recursive ? 'Includes subfolders' : 'This folder only'},{' '}
                  {f.docs === null ? 'not scanned yet' : `${f.docs} ${f.docs === 1 ? 'document' : 'documents'}`}
                  {f.scanned ? `, last scanned ${f.scanned}` : ''}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={f.enabled}
                aria-label={`Watch ${f.path}`}
                className="switch"
                onClick={() => onToggle(f.path)}
              >
                <span className="switch-knob" />
                <span className="switch-text">{f.enabled ? 'Watching' : 'Paused'}</span>
              </button>

              {confirming === f.path ? (
                <div className="confirm" role="alertdialog" aria-label={`Remove ${f.path}?`}>
                  <span>Remove this folder?</span>
                  <button
                    className="btn btn-danger"
                    autoFocus
                    onClick={() => {
                      onRemove(f.path)
                      setConfirming(null)
                    }}
                  >
                    Remove
                  </button>
                  <button className="btn btn-quiet" onClick={() => setConfirming(null)}>
                    Keep
                  </button>
                </div>
              ) : (
                <div className="actions actions-one">
                  <button
                    className="icon-btn icon-bin"
                    aria-label={`Remove ${f.path}`}
                    title="Remove"
                    onClick={() => setConfirming(f.path)}
                  >
                    <BinIcon />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="hint">Removing a folder stops ICDA from watching it. Documents already in the knowledge base are kept.</p>
    </div>
  )
}
