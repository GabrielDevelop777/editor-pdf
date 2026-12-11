import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Page from './components/pdf-app'
import './app/globals.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Elemento raiz #root não encontrado.')
}

createRoot(rootElement).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
