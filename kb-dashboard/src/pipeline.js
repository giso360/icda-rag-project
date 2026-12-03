// Pipeline stages in order, and how each processing_status from the icda.document
// table maps onto them. Mirrors the statuses written by ICDA222 / ICDA222_SUB.
export const STAGES = [
  'Received',
  'Text extracted',
  'Images read',
  'Analysed',
  'Enriched',
  'Synced',
  'Notified',
]

const S = (stage, label, outcome) => ({ stage, label, outcome })

export const STATUS = {
  INITIATED: S(0, 'Received', 'active'),
  TEXT_EXTRACTED: S(1, 'Text extracted', 'active'),
  PARSE_FAILED: S(1, 'Parsing failed', 'failed'),
  IMG_UNDERSTANDING_SUCCESS: S(2, 'Images read', 'active'),
  IMG_UNDERSTANDING_FAILED: S(2, 'Image reading failed', 'failed'),
  AI_ANALYSIS_DONE: S(3, 'Analysed', 'active'),
  AI_ANALYSIS_FAILED: S(3, 'Analysis failed', 'failed'),
  ENRICHED: S(4, 'Enriched', 'active'),
  ENRICHMENT_FAILED: S(4, 'Enrichment failed', 'failed'),
  CLOUD_DATA_READY: S(5, 'Ready to sync', 'active'),
  CLOUD_DATA_FAILED: S(5, 'Sync preparation failed', 'failed'),
  CLOUD_SYNCED: S(5, 'Synced', 'active'),
  CLOUD_SYNC_FAILED: S(5, 'Sync failed', 'failed'),
  NOTIFIED: S(6, 'Complete', 'done'),
  NOTIFICATION_FAILED: S(6, 'Notification failed', 'failed'),
}

export const outcomeOf = (status) => STATUS[status].outcome
export const isFailed = (d) => outcomeOf(d.status) === 'failed'
export const isDone = (d) => outcomeOf(d.status) === 'done'
export const isActive = (d) => outcomeOf(d.status) === 'active'
// A document can be removed once its run has ended: complete, or failed at any step.
export const isRemovable = (d) => isDone(d) || isFailed(d)

// Forward path used when simulating a newly added document.
export const HAPPY_PATH = [
  'INITIATED',
  'TEXT_EXTRACTED',
  'IMG_UNDERSTANDING_SUCCESS',
  'AI_ANALYSIS_DONE',
  'ENRICHED',
  'CLOUD_SYNCED',
  'NOTIFIED',
]
