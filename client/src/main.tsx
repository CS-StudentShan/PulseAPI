import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import PublicStatus from './pages/PublicStatus.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {import.meta.env.VITE_PUBLIC_SNAPSHOT === "true" ? <PublicStatus /> : <App />}
  </StrictMode>,
)
