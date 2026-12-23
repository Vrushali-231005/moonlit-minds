import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/figtree'
import '@fontsource-variable/noto-sans-devanagari'
import './styles.css'
import App from './App'
import { ToastProvider } from './components/ui'

createRoot(document.getElementById('root')).render(
  <HashRouter><ToastProvider><App /></ToastProvider></HashRouter>
)
