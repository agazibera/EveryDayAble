import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import { App } from './App.jsx';
import { AccessProvider } from './context/AccessContext.jsx';
import { StoreProvider } from './context/StoreContext.jsx';
import { UiProvider } from './context/UiContext.jsx';
import { WeatherProvider } from './context/WeatherContext.jsx';
import './styles/base.css';
import './styles/components.css';
import './styles/person.css';
import './styles/games.css';
import './styles/caregiver.css';

// Each provider can use the ones around it: the store shows messages (Ui),
// and the weather reads the town from the store.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <UiProvider>
        <StoreProvider>
          <AccessProvider>
            <WeatherProvider>
              <App />
            </WeatherProvider>
          </AccessProvider>
        </StoreProvider>
      </UiProvider>
    </HashRouter>
  </StrictMode>
);
