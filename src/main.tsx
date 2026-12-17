import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { setupNative } from './lib/native'
import { setupLiveUpdates } from './lib/ota'
import '@fontsource/chakra-petch/500.css'
import '@fontsource/chakra-petch/600.css'
import '@fontsource/chakra-petch/700.css'
import '@fontsource/chakra-petch/700-italic.css'
import '@fontsource-variable/inter'
import './index.css'
import App from './App'
import { AchievementToaster } from './components/AchievementToaster'
import { SettingsProvider } from './lib/settings'
import { ProProvider } from './lib/pro'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <ProProvider>
        <App />
        <AchievementToaster />
      </ProProvider>
    </SettingsProvider>
  </StrictMode>,
)
void setupNative()
void setupLiveUpdates()
