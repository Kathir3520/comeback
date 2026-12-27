import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { applyTheme } from './lib/theme'
import { loadState } from './lib/storage'

const App = lazy(() => import('./App'))
const Gallery = lazy(() => import('./screens/Gallery'))

const isGallery = /\/gallery\/?$/.test(window.location.pathname) || window.location.hash.startsWith('#/gallery')

applyTheme(new URLSearchParams(window.location.search).has('demo') ? (new URLSearchParams(window.location.search).get('theme') === 'light' ? 'light' : 'dark') : loadState().settings.theme)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>{isGallery ? <Gallery /> : <App />}</Suspense>
  </StrictMode>,
)

// Remove the splash once the app has drawn.
requestAnimationFrame(() => {
  setTimeout(() => {
    const el = document.getElementById('splash')
    if (!el) return
    el.style.opacity = '0'
    setTimeout(() => el.remove(), 300)
  }, 450)
})
