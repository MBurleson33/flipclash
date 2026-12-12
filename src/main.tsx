import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setupNative } from './lib/native'
import '@fontsource/chakra-petch/500.css'
import '@fontsource/chakra-petch/600.css'
import '@fontsource/chakra-petch/700.css'
import '@fontsource/chakra-petch/700-italic.css'
import '@fontsource-variable/inter'
import './index.css'
import App from './App'
import { SettingsProvider } from './lib/settings'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <App />
    </SettingsProvider>
  </StrictMode>,
)
void setupNative()
