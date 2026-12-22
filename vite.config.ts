import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// One self-contained HTML file, so the demo also works offline.
export default defineConfig({ base: './', build: { rollupOptions: { input: 'app.html' } }, plugins: [react(), tailwindcss(), viteSingleFile()] })
