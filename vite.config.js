import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, normalizePath } from 'vite'
import react from '@vitejs/plugin-react'

// `virtual:has-resume` tells the site whether public/resume.pdf is there. Without
// it the resume buttons hide. In dev, adding or deleting the file reloads the page.
function hasResume() {
  const id = '\0virtual:has-resume'
  let file
  return {
    name: 'has-resume',
    configResolved(config) {
      file = join(config.publicDir, 'resume.pdf')
    },
    resolveId: (source) => (source === 'virtual:has-resume' ? id : null),
    load: (loaded) => (loaded === id ? `export default ${existsSync(file)}` : null),
    configureServer(server) {
      const onChange = (changed) => {
        if (normalizePath(changed) !== normalizePath(file)) return
        const mod = server.moduleGraph.getModuleById(id)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', onChange).on('unlink', onChange)
    },
  }
}

export default defineConfig({
  plugins: [react(), hasResume()],
  base: '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/postprocessing'],
          vendor: ['react', 'react-dom', 'framer-motion', 'gsap'],
        },
      },
    },
  },
})
