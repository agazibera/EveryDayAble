import { useRef, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { Button, LinkButton } from '../../components/Button.jsx';
import { Icon } from '../../components/Icon.jsx';
import { useAccess } from '../../context/AccessContext.jsx';

const PAGES = [
  ['today', 'sun', 'Today'],
  ['routine', 'calendar-check', 'Routine'],
  ['medication', 'pill', 'Medication'],
  ['memories', 'image', 'Memory book'],
  ['journal', 'notebook-pen', 'Journal'],
  ['contacts', 'phone', 'Contacts'],
  ['settings', 'settings', 'Settings']
];

/** Sidebar around the caregiver pages. Without the PIN it sends people to Home. */
export function CaregiverLayout() {
  const { isUnlocked } = useAccess();
  const { pathname } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false); // only used on small screens
  const menuButton = useRef(null);

  if (!isUnlocked) return <Navigate to="/home" replace state={{ askPin: pathname }} />;

  function handleKeyDown(event) {
    if (event.key !== 'Escape' || !isMenuOpen) return;
    setIsMenuOpen(false);
    menuButton.current.focus();
  }

  const closeMenu = () => setIsMenuOpen(false);
  return (
    <div className="care-layout">
      <header className="care-header" onKeyDown={handleKeyDown}>
        <div className="care-header-top">
          <Link className="brand" to="/care/today" aria-label="EveryDayAble, today" onClick={closeMenu}>
            <img src="icon.svg" alt="" width="36" height="36" /><span>EveryDayAble</span>
          </Link>
          <Button id="care-menu-button" variant="icon" className="care-menu-button" icon="menu" label="Menu" ref={menuButton}
            aria-expanded={isMenuOpen} aria-controls="care-nav" onClick={() => setIsMenuOpen(!isMenuOpen)} />
        </div>
        <nav className={`care-nav ${isMenuOpen ? 'is-open' : ''}`} id="care-nav" aria-label="Family and caregiver pages">
          <ul className="care-nav-list">
            {PAGES.map(([path, icon, label]) => (
              <li key={path}><NavLink to={`/care/${path}`} onClick={closeMenu}><Icon name={icon} />{label}</NavLink></li>
            ))}
          </ul>
          <LinkButton variant="light" className="care-exit" to="/home" icon="log-out">Lock and leave</LinkButton>
        </nav>
      </header>
      <main id="main" tabIndex={-1}><Outlet /></main>
    </div>
  );
}
