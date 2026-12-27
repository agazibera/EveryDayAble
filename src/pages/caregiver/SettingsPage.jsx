import { useRef, useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Checkbox, SelectField, TextField } from '../../components/fields.jsx';
import { Form } from '../../components/Form.jsx';
import { CaregiverPage } from '../../components/Page.jsx';
import { useAccess } from '../../context/AccessContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useUi } from '../../context/UiContext.jsx';
import { useWeather } from '../../context/WeatherContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import * as dates from '../../lib/dates.js';
import { createPin } from '../../lib/pin.js';
import { fromBackup, toBackup } from '../../lib/state.js';
import * as validators from '../../lib/validators.js';

export function SettingsPage() {
  // A new key makes React build the form again, with the restored values.
  const [formVersion, setFormVersion] = useState(0);
  return (
    <CaregiverPage name="settings" title="Settings">
      <SettingsSection id="person" title="Person and display" text="Shown on the My Day screens.">
        <ProfileForm key={formVersion} />
      </SettingsSection>
      <SettingsSection id="pin" title="PIN"
        text="Keeps these pages from being opened by accident. It does not encrypt the data, so protect the device with its own screen lock too.">
        <PinChangeForm />
      </SettingsSection>
      <SettingsSection id="data" title="Data and consent"
        text="Everything is stored in this browser only. Use a backup file to move it to another device.">
        <DataPanel onRestored={() => setFormVersion(formVersion + 1)} />
      </SettingsSection>
    </CaregiverPage>
  );
}

function SettingsSection({ id, title, text, children }) {
  return (
    <section className="settings-section" aria-labelledby={`settings-${id}-title`}>
      <div className="settings-intro"><h2 id={`settings-${id}-title`}>{title}</h2><p>{text}</p></div>
      {children}
    </section>
  );
}

function ProfileForm() {
  const { state, update } = useStore();
  const { refresh } = useWeather();
  const { toast } = useUi();
  const { textSize, timeFormat, showWeather, sound } = state.settings;
  const form = useForm({ ...state.profile, textSize, timeFormat, showWeather, sound });

  async function handleSubmit() {
    const values = form.trimmed();
    if (!form.showErrors(validators.profile(values))) return;
    const { name, address, town, emergencyNumber, ...settings } = values;
    const isSaved = update((draft) => {
      Object.assign(draft.profile, { name, address, town, emergencyNumber });
      Object.assign(draft.settings, settings);
    });
    if (!isSaved) return;
    toast('Settings saved');
    if (settings.showWeather && !await refresh(town)) {
      toast(`Settings saved, but the weather for ${town} could not be loaded. Check the town and the connection.`, 'error');
    }
  }

  return (
    <Form className="panel" id="profile-form" form={form} onSubmit={handleSubmit}>
      <div className="form-grid">
        <TextField id="profile-name" label="Name" maxLength={40} autoComplete="off" {...form.field('name')} />
        <TextField id="profile-emergency" label="Emergency number" type="tel" maxLength={20} autoComplete="off" {...form.field('emergencyNumber')} />
        <TextField id="profile-address" label="Home address" maxLength={80} autoComplete="off" {...form.field('address')} />
        <TextField id="profile-town" label="Town" maxLength={60} autoComplete="off" {...form.field('town')} />
        <SelectField id="profile-text-size" label="Text size" {...form.field('textSize')}
          options={{ normal: 'Large (standard)', large: 'Larger', largest: 'Largest' }} />
        <SelectField id="profile-time-format" label="Clock" options={{ 12: '2:30 pm', 24: '14:30' }} {...form.field('timeFormat')} />
      </div>
      <Checkbox id="profile-weather" {...form.checkbox('showWeather')}>
        Show the weather. The name of the town is sent to the free service Open-Meteo; nothing else is.
      </Checkbox>
      <Checkbox id="profile-sound" {...form.checkbox('sound')}>Play a soft sound with reminders.</Checkbox>
      <Button variant="primary" type="submit">Save settings</Button>
    </Form>
  );
}

function PinChangeForm() {
  const { update } = useStore();
  const { toast } = useUi();
  const form = useForm({ pin: '', pinRepeat: '' });

  async function handleSubmit() {
    if (!form.showErrors(validators.pin(form.values))) return;
    try {
      const pin = await createPin(form.values.pin);
      if (!update((draft) => { draft.settings.pin = pin; draft.settings.isSample = false; })) return;
      form.reset();
      toast('PIN changed');
    } catch (error) {
      form.showErrors({ pin: error.message });
    }
  }

  const pinProps = { type: 'password', inputMode: 'numeric', maxLength: 4, autoComplete: 'new-password' };
  return (
    <Form className="panel" id="pin-change-form" form={form} onSubmit={handleSubmit}>
      <div className="form-grid">
        <TextField id="new-pin" label="New PIN" {...pinProps} {...form.field('pin')} />
        <TextField id="new-pin-repeat" label="Repeat the new PIN" {...pinProps} {...form.field('pinRepeat')} />
      </div>
      <Button variant="primary" type="submit">Change PIN</Button>
    </Form>
  );
}

/** Creates a file in memory and lets the browser download it. */
function downloadText(text, fileName) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function DataPanel({ onRestored }) {
  const { state, getState, replace, erase } = useStore();
  const { lock } = useAccess();
  const { toast, confirm } = useUi();
  const fileInput = useRef(null);
  const { profile, consent, settings } = state;

  function download() {
    downloadText(toBackup(state), `everydayable-backup-${dates.toDateKey(new Date())}.json`);
    toast('Backup downloaded');
  }

  async function restore(event) {
    const input = event.target;
    const [file] = input.files;
    if (!file) return;
    try {
      const backup = fromBackup(await file.text(), getState()); // checks the file before asking
      const shouldReplace = await confirm({
        title: 'Restore this backup?',
        text: `The information here will be replaced by the backup of ${backup.profile.name}. Your PIN stays the same.`,
        yes: 'Restore', isDanger: true
      });
      if (shouldReplace && replace(backup)) {
        onRestored();
        toast('Backup restored');
      }
    } catch (error) {
      console.warn('Could not restore the backup:', error.message);
      toast('This file is not an EveryDayAble backup. Nothing was changed.', 'error');
    } finally {
      input.value = ''; // allows choosing the same file again
    }
  }

  async function eraseEverything() {
    const shouldErase = await confirm({
      title: 'Erase everything?',
      text: 'All plans, photos, journal entries and settings on this device will be deleted. Download a backup first if you may need them.',
      yes: 'Erase everything', isDanger: true
    });
    if (!shouldErase) return;
    lock();
    erase(); // App then shows the welcome screen
    toast('Everything was erased');
  }

  return (
    <div className="panel">
      <p>{consent.agreed
        ? `${consent.confirmedBy} confirmed consent on ${dates.longDate(dates.fromDateKey(consent.date))}.`
        : 'Consent has not been recorded.'}</p>
      <p>{settings.shareActivity
        ? `${profile.name} shares daily activities. Only ${profile.name} can change this, under My information.`
        : `${profile.name} has chosen to keep daily activities private.`}</p>
      <div className="button-row">
        <Button id="export-button" icon="download" onClick={download}>Download backup</Button>
        <Button id="import-button" icon="upload" onClick={() => fileInput.current.click()}>Restore backup</Button>
        <input type="file" id="import-file" ref={fileInput} accept="application/json,.json" aria-label="Backup file" onChange={restore} hidden />
      </div>
      <p className="field-hint">The backup file contains private information. Keep it somewhere safe.</p>
      <hr />
      <Button id="erase-button" variant="danger" icon="trash-2" onClick={eraseEverything}>Erase everything</Button>
    </div>
  );
}
