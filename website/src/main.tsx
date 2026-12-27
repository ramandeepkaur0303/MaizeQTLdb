import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './styles.css'
import { AssemblyProvider } from './lib/assemblyView'

const base = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter basename={base}>
      <AssemblyProvider>
        <App />
      </AssemblyProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
