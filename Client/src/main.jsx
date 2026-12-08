import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import App from './App.jsx'
import { LocationProvider } from './context/LocationContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LocationProvider>
      <App />
    </LocationProvider>
  </StrictMode>,
)

// The boot shell in index.html sits behind #root, so it is already covered by
// the time this runs. Removing it after `load` keeps it around long enough that
// a slow first paint can never reveal a blank page.
const dropBoot = () => {
  const boot = document.getElementById('boot')
  if (boot) boot.remove()
}

if (document.readyState === 'complete') {
  requestAnimationFrame(dropBoot)
} else {
  window.addEventListener('load', () => requestAnimationFrame(dropBoot), { once: true })
}
