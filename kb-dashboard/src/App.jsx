import { useEffect, useState } from 'react'
import { useDocuments } from './useDocuments.js'
import Logo from './components/Logo.jsx'
import Dashboard from './components/Dashboard.jsx'
import Documents from './components/Documents.jsx'
import KnowledgeBase from './components/KnowledgeBase.jsx'
import Configure from './components/Configure.jsx'
import { GaugeIcon, ShelfIcon, SlidersIcon, StackIcon } from './components/Icons.jsx'

const TABS = [
  { key: 'dashboard', label: 'Dashboard', Icon: GaugeIcon },
  { key: 'documents', label: 'Documents', Icon: StackIcon },
  { key: 'kb', label: 'Knowledge base', Icon: ShelfIcon },
  { key: 'configure', label: 'Configure', Icon: SlidersIcon },
]

const FOLDERS_KEY = 'icda.kb.folders'
const defaultFolders = [
  { path: '/files/incoming_docs', recursive: true, enabled: true, docs: 45, scanned: '27 Nov 2026, 09:20' },
  { path: '/files/board_packs', recursive: false, enabled: true, docs: 6, scanned: '27 Nov 2026, 09:20' },
  { path: '/files/archive_2025', recursive: true, enabled: false, docs: 112, scanned: '14 Nov 2026, 18:02' },
]

function loadFolders() {
  try {
    const saved = JSON.parse(localStorage.getItem(FOLDERS_KEY))
    if (Array.isArray(saved)) return saved
  } catch {
    /* fall back to defaults */
  }
  return defaultFolders
}

export default function App() {
  const [tab, setTab] = useState('dashboard') // dashboard is preselected on load
  const { docs, loaded, error } = useDocuments(1000)
  const [folders, setFolders] = useState(loadFolders)

  useEffect(() => {
    try {
      localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders))
    } catch {
      /* storage unavailable, keep working in memory */
    }
  }, [folders])

  const addFolder = ({ path, recursive }) =>
    setFolders((fs) => [...fs, { path, recursive, enabled: true, docs: null, scanned: null }])
  const toggleFolder = (path) =>
    setFolders((fs) => fs.map((f) => (f.path === path ? { ...f, enabled: !f.enabled } : f)))
  const removeFolder = (path) => setFolders((fs) => fs.filter((f) => f.path !== path))

  return (
    <div className="shell">
      <aside className="rail">
        <Logo />
        <nav aria-label="Main">
          <div role="tablist" aria-orientation="vertical" className="tabs">
            {TABS.map(({ key, label, Icon }) => (
              <button
                key={key}
                role="tab"
                id={`tab-${key}`}
                aria-selected={tab === key}
                aria-controls="panel"
                className="tab"
                onClick={() => setTab(key)}
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>
        </nav>
      </aside>

      <main id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {error && tab !== 'configure' && (
          <p className="banner" role="status">
            Can't reach the metadata API ({error}). Showing the last data received. Retrying every second.
          </p>
        )}
        {tab === 'configure' ? (
          <Configure folders={folders} onAdd={addFolder} onToggle={toggleFolder} onRemove={removeFolder} />
        ) : !loaded ? (
          <p className="loading" role="status">Loading documents…</p>
        ) : (
          <>
            {tab === 'dashboard' && <Dashboard docs={docs} goto={setTab} />}
            {tab === 'documents' && <Documents docs={docs} />}
            {tab === 'kb' && <KnowledgeBase docs={docs} />}
          </>
        )}
      </main>
    </div>
  )
}
