import { PersonPage } from '../../components/Page.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useUi } from '../../context/UiContext.jsx';

/** What is stored, in plain words, and the choice to share the day or not. */
export function PrivacyPage() {
  const { state, update } = useStore();
  const { toast } = useUi();
  const { shareActivity, showWeather } = state.settings;

  function changeSharing(event) {
    const isShared = event.target.checked;
    const isSaved = update((draft) => { draft.settings.shareActivity = isShared; });
    if (isSaved) toast(isShared ? 'Your family can see your day' : 'Your day is private now');
  }

  return (
    <PersonPage name="privacy" title="My information">
      <div className="plain-text">
        <p>This app belongs to you. It keeps your plan, your medicine, your photos, your phone numbers and the games you played.</p>
        <p>Your family and caregivers can see and change them with a PIN. They also write notes about your mood, sleep and meals.</p>
        <p>Everything is stored on this device only.</p>
        <p>{showWeather ? 'Only the name of your town is sent out, to get the weather.' : 'Nothing is sent to the internet.'}</p>
      </div>
      <label className="switch-row">
        <span><strong>Show my family what I have done today</strong><br />They always see your medicine, to keep you safe.</span>
        <input type="checkbox" role="switch" className="switch" id="share-switch" checked={shareActivity} onChange={changeSharing} />
      </label>
    </PersonPage>
  );
}
