import { useLayoutEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { useAccess } from './context/AccessContext.jsx';
import { useStore } from './context/StoreContext.jsx';
import { useScreenChange } from './hooks/useScreenChange.js';
import { ContactsPage } from './pages/caregiver/ContactsPage.jsx';
import { CaregiverLayout } from './pages/caregiver/CaregiverLayout.jsx';
import { JournalPage } from './pages/caregiver/JournalPage.jsx';
import { MedicationPage } from './pages/caregiver/MedicationPage.jsx';
import { MemoriesPage } from './pages/caregiver/MemoriesPage.jsx';
import { RoutinePage } from './pages/caregiver/RoutinePage.jsx';
import { SettingsPage } from './pages/caregiver/SettingsPage.jsx';
import { TodayPage } from './pages/caregiver/TodayPage.jsx';
import { AskPage } from './pages/person/AskPage.jsx';
import { DayPage } from './pages/person/DayPage.jsx';
import { DifferencesGame } from './pages/person/games/DifferencesGame.jsx';
import { FacesGame } from './pages/person/games/FacesGame.jsx';
import { GamesPage } from './pages/person/games/GamesPage.jsx';
import { MatchingGame } from './pages/person/games/MatchingGame.jsx';
import { PictureGame } from './pages/person/games/PictureGame.jsx';
import { HelpPage } from './pages/person/HelpPage.jsx';
import { HomePage } from './pages/person/HomePage.jsx';
import { MedicinePage } from './pages/person/MedicinePage.jsx';
import { PeoplePage } from './pages/person/PeoplePage.jsx';
import { PersonLayout } from './pages/person/PersonLayout.jsx';
import { PrivacyPage } from './pages/person/PrivacyPage.jsx';
import { WelcomePage } from './pages/WelcomePage.jsx';

function modeOf(pathname) {
  if (pathname === '/welcome') return 'welcome';
  return pathname.startsWith('/care') ? 'caregiver' : 'person';
}

/** Decides which screen belongs to the address. */
export function App() {
  const { state } = useStore();
  const { isUnlocked } = useAccess();
  const { pathname } = useLocation();
  useScreenChange(pathname);

  // The CSS uses these attributes, for example to make all text larger.
  useLayoutEffect(() => {
    document.documentElement.dataset.mode = modeOf(pathname);
    document.documentElement.dataset.textSize = state.settings.textSize;
  }, [pathname, state.settings.textSize]);

  function skipToContent(event) {
    event.preventDefault(); // "#main" would look like the address of a screen
    document.getElementById('main').focus();
  }

  return (
    <>
      <a className="skip-link" href="#main" onClick={skipToContent}>Skip to content</a>
      {state.isReady ? (
        <Routes>
          <Route element={<PersonLayout />}>
            <Route path="home" element={<HomePage />} />
            <Route path="day" element={<DayPage />} />
            <Route path="people" element={<PeoplePage />} />
            <Route path="medicine" element={<MedicinePage />} />
            <Route path="help" element={<HelpPage />} />
            <Route path="games" element={<GamesPage />} />
            <Route path="games/matching" element={<MatchingGame />} />
            <Route path="games/picture" element={<PictureGame />} />
            <Route path="games/faces" element={<FacesGame />} />
            <Route path="games/differences" element={<DifferencesGame />} />
            <Route path="ask" element={<AskPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
          </Route>
          <Route path="care" element={<CaregiverLayout />}>
            <Route index element={<Navigate to="today" replace />} />
            <Route path="today" element={<TodayPage />} />
            <Route path="routine" element={<RoutinePage />} />
            <Route path="medication" element={<MedicationPage />} />
            <Route path="memories" element={<MemoriesPage />} />
            <Route path="journal" element={<JournalPage />} />
            <Route path="contacts" element={<ContactsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          {/* After setup the caregiver is unlocked and can add the first activity. */}
          <Route path="*" element={<Navigate to={pathname === '/welcome' && isUnlocked ? '/care/routine' : '/home'} replace />} />
        </Routes>
      ) : (
        <Routes>
          <Route path="welcome" element={<WelcomePage />} />
          <Route path="*" element={<Navigate to="/welcome" replace />} />
        </Routes>
      )}
    </>
  );
}
