// Run inside the n8n container by shutdown.sh / shutdown.ps1 (piped to `node -`).
// `n8n export:workflow --separate` names files <id>.json; rename each to <workflow name>.json
// (characters that are illegal in file names become "_") so they can be copied into ./workflows/.
const fs = require('fs')
const dir = '/files/.wf_export/'

for (const file of fs.readdirSync(dir)) {
  const from = dir + file
  const json = JSON.parse(fs.readFileSync(from, 'utf8'))
  const wf = Array.isArray(json) ? json[0] : json
  const base = String(wf.name || file.replace(/\.json$/, '')).replace(/[\\/:*?"<>|]/g, '_')
  let to = dir + base + '.json'
  if (to !== from && fs.existsSync(to)) to = dir + base + '_' + (wf.id || file.replace(/\.json$/, '')) + '.json'
  if (to !== from) fs.renameSync(from, to)
}
