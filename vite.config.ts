import { defineConfig, type Connect } from 'vite'
import react from '@vitejs/plugin-react'
import markdown from './plugins/vite-plugin-markdown'
import contentImages from './plugins/vite-plugin-content-images'
import { resolve } from 'path'
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'fs'

// Give static research pages the same directory URLs as GitHub Pages.
// Vite's development SPA fallback otherwise returns the portfolio for /papers/<slug>/.
const paperIndex: Connect.NextHandleFunction = (req, res, next) => {
  const match = req.url?.match(/^\/papers\/([a-z0-9-]+)(\/?)(\?.*)?$/)
  if (!match || !existsSync(resolve(__dirname, 'public/papers', match[1], 'index.html'))) return next()

  const directory = `/papers/${match[1]}/`
  const query = match[3] || ''
  if (!match[2]) {
    res.writeHead(301, { Location: directory + query })
    res.end()
    return
  }
  req.url = directory + 'index.html' + query
  next()
}

// https://vitejs.dev/config/
export default defineConfig({
  base: process.env.BASE_URL || '/',
  plugins: [
    react(),
    markdown(),
    contentImages(),
    {
      name: 'paper-directory-index',
      configureServer(server) { server.middlewares.use(paperIndex) },
      configurePreviewServer(server) { server.middlewares.use(paperIndex) },
    },
    {
      name: 'spa-fallback-postbuild',
      closeBundle() {
        const outDir = resolve(__dirname, 'dist')
        try {
          mkdirSync(outDir, { recursive: true })
          copyFileSync(resolve(outDir, 'index.html'), resolve(outDir, '404.html'))
          writeFileSync(resolve(outDir, '.nojekyll'), '')
        } catch {
          // Build output not available (e.g. dev mode) — skip
        }
      }
    }
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@content/zh': resolve(__dirname, 'content/zh'),
      '@content': resolve(__dirname, 'content'),
    }
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html')
      }
    }
  }
})
