import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './auth.jsx'
import App from './App.jsx'
import { ThemeProvider } from './theme/ThemeProvider.jsx'
import { ObsidianTheme } from './theme/themes.js'
import './theme/theme.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider theme={ObsidianTheme}>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>,
)
