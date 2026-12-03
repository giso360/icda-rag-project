import { useState } from 'react'
import { isActive, isDone, isFailed } from '../pipeline.js'
import { DocLabels, FileBadge, PipelineStrip, StatusPill, textState } from './Pieces.jsx'
import { ChevronIcon } from './Icons.jsx'
import DocMeta from './DocMeta.jsx'
import { useDocDetails } from '../useDocDetails.js'

// Panel body of one ribbon. Opening the ribbon loads the text and the chunks (see useDocDetails).
function DocPanel({ doc, open }) {
  const details = useDocDetails(doc, open)
  const { text, note } = textState(doc, details)
  return (
    <div className="acc-inner">
      <DocMeta doc={doc} expanded={open} details={details} />
      {text ? (
        <>
          <h3 className="meta-h text-h">Extracted text</h3>
          <div className="doc-text" tabIndex={0}>
            {text}
          </div>
        </>
      ) : (
        <p className="doc-note">{note}</p>
      )}
    </div>
  )
}
const FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'done', label: 'Succeeded', test: isDone },
  { key: 'failed', label: 'Failed', test: isFailed },
  { key: 'active', label: 'In progress', test: isActive },
]

export default function Documents({ docs }) {
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(() => new Set())
  const test = FILTERS.find((f) => f.key === filter).test
  const shown = docs.filter(test)

  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  return (
    <div className="page page-wide">
      <header className="page-head">
        <h1>Documents</h1>
        <p>Each ribbon shows one document and the furthest pipeline stage it reached. Open a ribbon to see its summary, keywords and entities.</p>
      </header>

      <div className="filters" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            className="chip"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
          >
            {f.label} <span className="chip-n">{docs.filter(f.test).length}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="empty big">No documents match this filter.</p>
      ) : (
        <ul className="ribbons">
          {shown.map((d) => {
            const isOpen = open.has(d.id)
            return (
              <li
                key={d.id}
                className={`ribbon acc ribbon-${isFailed(d) ? 'failed' : isDone(d) ? 'done' : 'active'}`}
              >
                <h2 className="acc-title">
                  <button
                    type="button"
                    className="acc-head"
                    aria-expanded={isOpen}
                    aria-controls={`doc-text-${d.id}`}
                    id={`doc-head-${d.id}`}
                    onClick={() => toggle(d.id)}
                  >
                    <FileBadge type={d.type} />
                    <span className="ribbon-main">
                      <span className="ribbon-top">
                        <span className="ribbon-name">{d.name}</span>
                        <DocLabels doc={d} />
                      </span>
                      <span className="ribbon-meta">
                        {d.images} {d.images === 1 ? 'image' : 'images'}
                      </span>
                    </span>
                    <PipelineStrip status={d.status} />
                    <StatusPill status={d.status} />
                    <ChevronIcon className={`chevron ${isOpen ? 'chevron-open' : ''}`} />
                  </button>
                </h2>
                <div
                  id={`doc-text-${d.id}`}
                  role="region"
                  aria-labelledby={`doc-head-${d.id}`}
                  className={`acc-panel ${isOpen ? 'acc-panel-open' : ''}`}
                >
                  <DocPanel doc={d} open={isOpen} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
