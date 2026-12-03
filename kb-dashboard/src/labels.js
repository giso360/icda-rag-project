// Dummy classification: document type and organizational unit come from the file name,
// sentiment from a stable hash. In the real pipeline these come from metadata_enrichment / ai_response.

const RULES = [
  [/Investor_Call|Transcript/i, 'Transcript', 'Investor Relations'],
  [/Earnings/i, 'Report', 'Financial Planning & Analysis'],
  [/Board_Minutes/i, 'Minutes', 'Corporate Secretariat'],
  [/Audit_Committee/i, 'Minutes', 'Internal Audit'],
  [/Annual_Report/i, 'Report', 'Corporate Reporting'],
  [/ESG/i, 'Report', 'Sustainability'],
  [/Risk_Disclosure/i, 'Disclosure', 'Risk Management'],
  [/Liquidity|Treasury_Position/i, 'Report', 'Treasury'],
  [/FX_Exposure/i, 'Brief', 'Treasury'],
  [/Cashflow/i, 'Statement', 'Treasury'],
  [/Capital_Adequacy/i, 'Summary', 'Risk Management'],
  [/Covenant/i, 'Letter', 'Legal'],
  [/Supplier|Contract/i, 'Contract', 'Procurement'],
  [/Invoice/i, 'Invoice', 'Accounts Payable'],
  [/Pricing/i, 'Strategy paper', 'Commercial Finance'],
  [/Regulatory_Filing/i, 'Filing', 'Compliance'],
  [/Capex|Forecast/i, 'Forecast', 'Financial Planning & Analysis'],
  [/Dividend/i, 'Memo', 'Treasury'],
  [/Tax/i, 'Report', 'Tax'],
  [/Segment_Reporting/i, 'Report', 'Corporate Reporting'],
  [/Credit_Risk/i, 'Review', 'Risk Management'],
  [/Loan_Portfolio/i, 'Review', 'Credit'],
  [/Cost_Allocation/i, 'Review', 'Financial Planning & Analysis'],
  [/Due_Diligence/i, 'Report', 'Corporate Development'],
  [/Marketing/i, 'Proposal', 'Marketing'],
]

export function classify(name) {
  const hit = RULES.find(([re]) => re.test(name))
  return hit ? { category: hit[1], unit: hit[2] } : { category: 'Document', unit: 'General' }
}

export function hashStr(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

// 0-7, picks one of the label colours so the same text always gets the same colour.
export const toneOf = (s) => hashStr(s) % 8

export function sentimentFor(name) {
  if (/Q2_2026_Earnings/.test(name)) return 'positive'
  const n = hashStr(name) % 10
  return n < 3 ? 'positive' : n < 5 ? 'negative' : 'neutral'
}
