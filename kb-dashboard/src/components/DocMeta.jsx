import { useEffect, useState } from 'react'
import { STATUS } from '../pipeline.js'
import { availability } from './Pieces.jsx'
import Embeddings from './Embeddings.jsx'

const ENTITY_GROUPS = [
  { key: 'people', title: 'People', tone: 1 },
  { key: 'organizations', title: 'Organizations', tone: 0 },
  { key: 'dates', title: 'Dates', tone: 4 },
  { key: 'amounts', title: 'Amounts', tone: 5 },
]

// Metadata area shown above the extracted text when a document is expanded.
const fileUrl = (name) => `/files/${encodeURIComponent(name)}`

// null = not checked yet, true = the file exists, false = it is not in the watched folder.
function useFileExists(name, enabled) {
  const [exists, setExists] = useState(null)
  useEffect(() => {
    if (!enabled || exists !== null) return
    let cancelled = false
    fetch(fileUrl(name), { method: 'HEAD' })
      .then((r) => !cancelled && setExists(r.ok && !(r.headers.get('content-type') || '').includes('text/html')))
      .catch(() => !cancelled && setExists(false))
    return () => {
      cancelled = true
    }
  }, [name, enabled, exists])
  return exists
}

export default function DocMeta({ doc, expanded, details }) {
  const { analysed, enriched } = availability(doc)
  const fileExists = useFileExists(doc.name, expanded)
  const meta = doc.meta
  // The image count is known once the parser has run successfully.
  const parsed = STATUS[doc.status].stage >= 1 && doc.status !== 'PARSE_FAILED'

  return (
    <div className="doc-meta">
      <div className="meta-top">
        <section className="meta-block">
          <h3 className="meta-h">Images</h3>
          {parsed ? (
            <p className="meta-count">
              <b>{doc.images}</b> {doc.images === 1 ? 'image' : 'images'} in this document
            </p>
          ) : (
            <p className="meta-wait">Counted once the text has been extracted.</p>
          )}
        </section>
        <div className="open-doc">
          {fileExists ? (
            <a className="btn" href={fileUrl(doc.name)} target="_blank" rel="noopener noreferrer">
              Open document
            </a>
          ) : (
            <button type="button" className="btn" disabled>
              Open document
            </button>
          )}
          {fileExists === false && <p className="meta-wait">The file is not in the watched folder.</p>}
        </div>
      </div>

      <section className="meta-block">
        <h3 className="meta-h">Summary</h3>
        {analysed && meta ? (
          <p className="meta-summary">{meta.summary}</p>
        ) : (
          <p className="meta-wait">Available once the document has been analysed.</p>
        )}
      </section>

      <section className="meta-block">
        <h3 className="meta-h">Keywords</h3>
        {enriched && meta ? (
          meta.keywords.length ? (
            <ul className="tags">
              {meta.keywords.map((k) => (
                <li key={k} className="tag">{k}</li>
              ))}
            </ul>
          ) : (
            <p className="meta-wait">None found.</p>
          )
        ) : (
          <p className="meta-wait">Available once the document has been enriched.</p>
        )}
      </section>

      <section className="meta-block">
        <h3 className="meta-h">Named entities</h3>
        {enriched && meta ? (
          <div className="entities">
            {ENTITY_GROUPS.map(({ key, title, tone }) => {
              const items = meta.entities[key]
              return (
                <div key={key} className="entity-group">
                  <h4 className="entity-h">
                    {title} <span className="entity-n">{items.length}</span>
                  </h4>
                  {items.length ? (
                    <ul className="tags">
                      {items.map((v) => (
                        <li key={v} className={`label label-fill tone-${tone} entity`}>
                          {v}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="meta-wait">None found.</p>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="meta-wait">Available once the document has been enriched.</p>
        )}
      </section>

      <section className="meta-block">
        <h3 className="meta-h">Embeddings</h3>
        <Embeddings doc={doc} details={details} />
      </section>
    </div>
  )
}
