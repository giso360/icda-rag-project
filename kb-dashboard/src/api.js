import { STATUS } from './pipeline.js'

// REST client for the metadata BFF API. In the container nginx proxies /api to
// metadata-bff-api:8000; in `npm run dev` Vite does the same (see vite.config.js).
export async function fetchDocuments(signal) {
  const res = await fetch('/api/app/kb-dashboard/documents', { signal, headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`The API answered ${res.status}`)
  const body = await res.json()
  if (!Array.isArray(body.documents)) throw new Error('Unexpected response from the API')
  return body.documents
}

const capitalise = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : null)
const list = (v) => (Array.isArray(v) ? v : [])

// One row of GET /documents -> the shape the UI components use.
export function toDoc(row) {
  const ai = row.ai_response || {}
  const enrich = row.metadata_enrichment || {}
  const entities = ai.entities || {}
  return {
    id: row.name, // names are unique in icda.document, and the API does not return ids
    name: row.name,
    type: String(row.type || '').toLowerCase(),
    // Rows that are not in the pipeline mapping yet (e.g. the column default PENDING) count as received.
    status: STATUS[row.processing_status] ? row.processing_status : 'INITIATED',
    images: row.imgs_count ?? 0,
    sentiment: ai.sentiment || null,
    category: capitalise(ai.classification),
    unit: enrich.dept_routing?.dept || null,
    sensitivity: enrich.sensitivity?.level || null,
    actionItems: list(ai.action_items),
    meta: {
      summary: ai.summary || '',
      keywords: list(enrich.keyword_tags),
      entities: {
        people: list(entities.people),
        organizations: list(entities.organizations),
        dates: list(entities.dates),
        amounts: list(entities.amounts),
      },
    },
  }
}

async function request(url, options) {
  const res = await fetch(url, options)
  if (!res.ok) throw new Error(`The API answered ${res.status}`)
  return res.json()
}

// POST /text -> { id, text_content }
export const fetchText = (name, signal) =>
  request('/api/app/kb-dashboard/text', {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ name }),
  })

// POST /kb-manage. The API answers errors as {"detail": "..."}; surface that text.
async function manage(options) {
  const res = await fetch('/api/app/kb-dashboard/kb-manage', { method: 'POST', ...options })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof body.detail === 'string' ? body.detail : `The API answered ${res.status}`)
  return body
}

// action "remove": deletes the document's file and records. The list API returns no ids, so look the id up by name.
export const removeDocument = async (name) => {
  const { id } = await fetchText(name)
  return manage({
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ action: 'remove', id }),
  })
}

// action "add": uploads one or more files (multipart). Resolves to { results: [{ name, status, detail? }] }.
export const addDocuments = (files) => {
  const form = new FormData()
  form.append('action', 'add')
  for (const f of files) form.append('files', f, f.name)
  return manage({ headers: { Accept: 'application/json' }, body: form })
}

// GET /embeddings/{id} -> Qdrant scroll response; the points are the document's chunks.
export const fetchEmbeddings = async (id, signal) => {
  const body = await request(`/api/app/kb-dashboard/embeddings/${encodeURIComponent(id)}`, {
    signal,
    headers: { Accept: 'application/json' },
  })
  return body.result?.points ?? []
}


// The vector of one point, straight from Qdrant: POST /collections/ICDA_RAG/points.
export const fetchVector = async (pointId, signal) => {
  const body = await request('/qdrant/collections/ICDA_RAG/points', {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ ids: [pointId], with_payload: false, with_vector: true }),
  })
  const vector = body.result?.[0]?.vector
  if (!Array.isArray(vector)) throw new Error('The point has no vector')
  return vector
}
