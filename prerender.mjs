import { readFile, writeFile } from 'node:fs/promises'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'

// Render the same initial screen that React hydrates in the browser.
const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { default: App } = await vite.ssrLoadModule('/src/App.tsx')
  const page = renderToString(createElement(App))
  const file = 'dist/index.html'
  const template = await readFile(file, 'utf8')
  const placeholder = '<div id="root"></div>'
  if (!template.includes(placeholder)) throw Error('Missing homepage root')
  await writeFile(file, template.replace(placeholder, () => '<div id="root">' + page + '</div>'))
} finally {
  await vite.close()
}
