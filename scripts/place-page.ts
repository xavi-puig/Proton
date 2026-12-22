// Copies the built page to the two places GitHub Pages may serve it from: the workflow's dist/, and the root of the branch.
import { copyFileSync, renameSync } from 'node:fs'

renameSync('dist/app.html', 'dist/index.html')
copyFileSync('dist/index.html', 'index.html')
