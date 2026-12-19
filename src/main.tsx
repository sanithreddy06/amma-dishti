import { Analytics } from '@vercel/analytics/react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import '@fontsource-variable/noto-sans-telugu'
import '@fontsource-variable/noto-serif-telugu'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/fraunces'
import './style.css'

const root = document.getElementById('root')!
const page = (
  <>
    <App />
    {import.meta.env.VERCEL_ANALYTICS && <Analytics mode="production" />}
  </>
)
if (root.hasChildNodes()) hydrateRoot(root, page)
else createRoot(root).render(page)
