#!/usr/bin/env node
// Builds the n8n credentials file from environment variables (set from the project's .env via
// docker-compose.yml). docker-entrypoint.sh imports the result with `n8n import:credentials`.
//
// The ids below are referenced by the nodes in workflows/ICDA222.json and ICDA222_SUB.json, so keep
// them stable. Usage: node n8n-credentials.js <output.json> [existing-credentials-export.json]
//
// Credentials whose variables are empty are skipped with a warning (never an error), so a missing
// key cannot stop n8n from starting. Secret values are never printed.
const fs = require('fs')

const [, , outFile, existingFile] = process.argv
if (!outFile) {
  console.error('usage: n8n-credentials.js <output.json> [existing-credentials-export.json]')
  process.exit(2)
}

const env = process.env
const GEMINI_API_KEY = env.GEMINI_API_KEY || ''
const GOOGLE_CLIENT_ID = env.GOOGLE_CLIENT_ID || ''
const GOOGLE_CLIENT_SECRET = env.GOOGLE_CLIENT_SECRET || ''

// Credentials already stored in n8n. OAuth credentials are not overwritten when present, because
// re-importing them would drop a Google sign-in that was already done.
let existing = new Set()
try {
  existing = new Set(JSON.parse(fs.readFileSync(existingFile, 'utf8')).map((c) => c.id))
} catch (_) {
  /* no export available: treat as a fresh instance */
}

const credentials = [
  {
    id: 'mh371FXabKXRSxxk',
    name: 'Postgres account',
    type: 'postgres',
    needs: [],
    data: {
      host: env.DB_POSTGRESDB_HOST || 'postgres',
      port: Number(env.DB_POSTGRESDB_PORT || 5432),
      database: env.DB_POSTGRESDB_DATABASE || 'n8n',
      user: env.DB_POSTGRESDB_USER || 'n8n',
      password: env.DB_POSTGRESDB_PASSWORD || 'n8n_password',
      ssl: 'disable',
    },
  },
  {
    // Gemini REST calls (GetImageDesc, AI_Analysis): the API key goes in the x-goog-api-key header.
    id: 'tU35AJrcXjJiShpI',
    name: 'Header Auth account',
    type: 'httpHeaderAuth',
    needs: ['GEMINI_API_KEY'],
    data: { name: 'x-goog-api-key', value: GEMINI_API_KEY },
  },
  {
    id: 'TA5c09thiITLE4Jw',
    name: 'Google Gemini(PaLM) Api account',
    type: 'googlePalmApi',
    needs: ['GEMINI_API_KEY'],
    data: { host: 'https://generativelanguage.googleapis.com', apiKey: GEMINI_API_KEY },
  },
  {
    id: 'YZIHN5XV7qCdDKK1',
    name: 'Qdrant account',
    type: 'qdrantApi',
    needs: [],
    data: { qdrantUrl: env.QDRANT_URL || 'http://qdrant:6333', apiKey: '' },
  },
  {
    id: 'Fxk3SMn7aFzvkfuO',
    name: 'Google Sheets account',
    type: 'googleSheetsOAuth2Api',
    needs: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    keepIfExists: true,
    data: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET },
  },
  {
    id: '0I618sKsPwXia7Gh',
    name: 'Gmail account',
    type: 'gmailOAuth2',
    needs: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
    keepIfExists: true,
    data: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET },
  },
]

const out = []
for (const { needs, keepIfExists, ...cred } of credentials) {
  const missing = needs.filter((v) => !env[v])
  if (missing.length) {
    console.warn(`[credentials] skipping "${cred.name}": ${missing.join(', ')} not set in .env`)
  } else if (keepIfExists && existing.has(cred.id)) {
    console.log(`[credentials] keeping existing "${cred.name}" (not overwritten)`)
  } else {
    out.push(cred)
  }
}

fs.writeFileSync(outFile, JSON.stringify(out), { mode: 0o600 })
console.log(`[credentials] prepared ${out.length} of ${credentials.length} credentials`)
