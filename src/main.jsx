import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'

if (navigator.userAgent.includes('CodeSagaExpo') || new URLSearchParams(location.search).get('layout') === 'app') {
  document.documentElement.dataset.layout = 'app';
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
