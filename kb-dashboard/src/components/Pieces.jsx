import { STAGES, STATUS } from '../pipeline.js'
import { toneOf } from '../labels.js'

export function FileBadge({ type }) {
  return <span className={`file-badge file-${type}`}>.{type}</span>
}

export function StatusPill({ status }) {
  const s = STATUS[status]
  return (
    <span className={`pill pill-${s.outcome}`}>
      <span className="pill-dot" aria-hidden="true" />
      {s.label}
    </span>
  )
}

// Seven segments, one per pipeline stage. Built from spans so it can sit inside a button.
export function PipelineStrip({ status }) {
  const { stage, outcome } = STATUS[status]
  return (
    <span className="strip" role="list" aria-label="Pipeline progress">
      {STAGES.map((name, i) => {
        let state
        if (outcome === 'failed') state = i < stage ? 'done' : i === stage ? 'failed' : 'todo'
        else if (outcome === 'done') state = 'done'
        else state = i <= stage ? 'done' : i === stage + 1 ? 'next' : 'todo'
        const words = { done: 'complete', failed: 'failed', next: 'in progress', todo: 'pending' }[state]
        return (
          <span key={name} role="listitem" className={`seg seg-${state}`} title={name}>
            <span className="visually-hidden">
              {name}: {words}
            </span>
          </span>
        )
      })}
    </span>
  )
}

const SENTIMENT = {
  positive: { glyph: '▲', text: 'Positive' },
  negative: { glyph: '▼', text: 'Negative' },
  neutral: { glyph: '●', text: 'Neutral' },
}

// Labels appear only once the pipeline has produced them: sentiment after analysis,
// document type and unit after enrichment.
export function availability(doc) {
  const { stage, outcome } = STATUS[doc.status]
  return {
    analysed: stage >= 4 || (stage === 3 && outcome !== 'failed'),
    enriched: stage >= 5 || (stage === 4 && outcome !== 'failed'),
  }
}

export function DocLabels({ doc }) {
  const { analysed, enriched } = availability(doc)
  if (!analysed && !enriched) return null
  const sent = SENTIMENT[doc.sentiment]
  return (
    <span className="labels">
      {enriched && doc.category && (
        <span className={`label label-fill tone-${toneOf(doc.category)}`} title="Document type">
          {doc.category}
        </span>
      )}
      {enriched && doc.unit && (
        <span className={`label label-outline tone-${toneOf(doc.unit)}`} title="Organizational unit">
          {doc.unit}
        </span>
      )}
      {analysed && sent && (
        <span className={`label label-sent sent-${doc.sentiment}`} title="Sentiment">
          <span aria-hidden="true">{sent.glyph}</span> {sent.text}
        </span>
      )}
    </span>
  )
}

// Explains what the text panel shows, depending on how far the document got.
// `details` holds the result of POST /text (see useDocDetails); without it only the status is known.
export function textState(doc, details) {
  const s = STATUS[doc.status]
  if (doc.status === 'PARSE_FAILED')
    return { text: '', note: 'No text was extracted. This document failed at parsing, so there is no content to show.' }
  if (s.stage < 1)
    return { text: '', note: 'Text has not been extracted yet. It appears here once parsing finishes.' }
  if (details?.text) return { text: details.text, note: '' }
  if (details?.textError) return { text: '', note: `Could not load the text (${details.textError}).` }
  if (details?.text === '') return { text: '', note: 'No text was found in this document.' }
  return { text: '', note: 'Loading the extracted text…' }
}
