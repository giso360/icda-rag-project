import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Original documents are served by the kb-dashboard container (docker compose up -d kb-dashboard).
      '/files': 'http://localhost:3000',
      // Qdrant REST API on the host port; /qdrant/collections/... -> http://localhost:6333/collections/...
      '/qdrant': { target: 'http://localhost:6333', rewrite: (p) => p.replace(/^\/qdrant/, '') },
      // Metadata BFF API on the host port; /api/documents -> http://localhost:8000/documents.
      '/api': { target: 'http://localhost:8000', rewrite: (p) => p.replace(/^\/api/, '') },
    },
  },
})
