import { useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { Button, LinkButton } from '../../components/Button.jsx';
import { useAccess } from '../../context/AccessContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useUi } from '../../context/UiContext.jsx';
import { PinDialog } from './PinDialog.jsx';
import { ReminderDialog } from './ReminderDialog.jsx';

const TEXT_SIZES = [['normal', 'Standard text'], ['large', 'Larger text'], ['largest', 'Largest text']];

/** Header, reminders and PIN dialog around all My Day screens. */
export function PersonLayout() {
  const { state, update } = useStore();
  const { lock } = useAccess();
  const { toast } = useUi();
  const navigate = useNavigate();
  const location = useLocation();
  // Address of the caregiver page that somebody wants to open, or undefined.
  const pinTarget = location.state?.askPin;

  // Coming back from the caregiver pages locks them.
  useEffect(() => { lock(); }, [lock]);

  const askPin = (target) =>
    navigate(location.pathname, { replace: true, state: target ? { askPin: target } : null });

  function changeTextSize() {
    const index = TEXT_SIZES.findIndex(([size]) => size === state.settings.textSize);
    const [size, label] = TEXT_SIZES[(index + 1) % TEXT_SIZES.length];
    if (update((draft) => { draft.settings.textSize = size; })) toast(label);
  }

  return (
    <>
      <header className="person-header">
        <Link className="brand" to="/home" aria-label="EveryDayAble, home">
          <img src="icon.svg" alt="" width="40" height="40" /><span>EveryDayAble</span>
        </Link>
        <div className="person-header-actions">
          <Button id="text-size-button" variant="quiet" icon="type" label="Text size" onClick={changeTextSize}>
            <span className="wide-only">Text size</span>
          </Button>
          <Button id="open-caregiver-button" variant="quiet" icon="lock" onClick={() => askPin('/care/today')}>Family</Button>
          <LinkButton variant="primary" to="/help" icon="phone">Get help</LinkButton>
        </div>
      </header>
      <main id="main" tabIndex={-1}><Outlet /></main>
      <PinDialog target={pinTarget} onClose={() => askPin(null)} />
      <ReminderDialog />
    </>
  );
}
