import { STATUS, isActive, isDone, isFailed } from '../pipeline.js'
import { Donut } from './Charts.jsx'
import { FileBadge, StatusPill } from './Pieces.jsx'

function Tile({ title, meta, className = '', children }) {
  return (
    <section className={`tile ${className}`}>
      <header className="tile-head">
        <h2>{title}</h2>
        {meta && <span className="tile-meta">{meta}</span>}
      </header>
      {children}
    </section>
  )
}

function Kpi({ title, value, tone, note }) {
  return (
    <Tile title={title} className={`kpi kpi-${tone}`}>
      <div className="kpi-body">
        <span className="kpi-value">{value}</span>
      </div>
      <p className="kpi-note">{note}</p>
    </Tile>
  )
}

export default function Dashboard({ docs, goto }) {
  const done = docs.filter(isDone)
  const failed = docs.filter(isFailed)
  const active = docs.filter(isActive)
  const processed = done.length + failed.length

  const causeCounts = {}
  failed.forEach((d) => {
    const label = STATUS[d.status].label
    causeCounts[label] = (causeCounts[label] || 0) + 1
  })
  const causes = Object.entries(causeCounts).sort((a, b) => b[1] - a[1])

  return (
    <div className="page">
      <header className="page-head">
        <h1>Dashboard</h1>
        <p>Document ingestion across the pipeline</p>
      </header>

      <div className="grid">
        <Kpi
          title="Documents processed"
          value={processed}
          tone="info"
          note={`${docs.length} in the knowledge base`}
        />
        <Kpi
          title="Processed successfully"
          value={done.length}
          tone="ok"
          note={`${processed ? Math.round((done.length / processed) * 100) : 0}% of processed`}
        />
        <Kpi
          title="Failed to process"
          value={failed.length}
          tone="bad"
          note={`${processed ? Math.round((failed.length / processed) * 100) : 0}% of processed`}
        />
        <Kpi
          title="In the pipeline now"
          value={active.length}
          tone="warn"
          note="Not counted as processed yet"
        />

        <Tile title="Outcome" meta={`${processed} processed`} className="span-5">
          <div className="donut-wrap">
            <Donut ok={done.length} bad={failed.length} />
            <ul className="legend legend-col">
              <li><i className="sw sw-ok" />Succeeded <b>{done.length}</b></li>
              <li><i className="sw sw-bad" />Failed <b>{failed.length}</b></li>
            </ul>
          </div>
          {causes.length > 0 && (
            <ul className="causes" aria-label="Failures by cause">
              {causes.map(([label, n]) => (
                <li key={label}>
                  <span>{label}</span>
                  <b>{n}</b>
                </li>
              ))}
            </ul>
          )}
        </Tile>

        <Tile
          title="Recent failures"
          meta={
            <button className="link" onClick={() => goto('documents')}>
              All documents
            </button>
          }
          className="span-7"
        >
          {failed.length === 0 ? (
            <p className="empty">Nothing has failed. New failures will appear here.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Document</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {failed.slice(0, 6).map((d) => (
                  <tr key={d.id}>
                    <td>
                      <span className="cell-doc">
                        <FileBadge type={d.type} />
                        <span className="cell-name">{d.name}</span>
                      </span>
                    </td>
                    <td><StatusPill status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Tile>
      </div>
    </div>
  )
}
