import { useEffect, useState } from 'react';
import { Button } from '../components/Button.jsx';
import { DayArc } from '../components/DayArc.jsx';
import { Checkbox, TextField } from '../components/fields.jsx';
import { Form } from '../components/Form.jsx';
import { useAccess } from '../context/AccessContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useUi } from '../context/UiContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { useNow } from '../hooks/useNow.js';
import * as dates from '../lib/dates.js';
import { createPin } from '../lib/pin.js';
import { createSampleState } from '../lib/sampleData.js';
import { createEmptyState } from '../lib/state.js';
import * as validators from '../lib/validators.js';

/** First screen: set up the app or load the sample family. */
export function WelcomePage() {
  const now = useNow();
  const phase = dates.partOfDay(now);
  const { replace } = useStore();
  const { lock } = useAccess();
  const { toast } = useUi();
  const [isSettingUp, setIsSettingUp] = useState(false);

  async function loadSample() {
    try {
      const sample = createSampleState();
      sample.settings.pin = await createPin('1234');
      lock();
      replace(sample); // the app is ready now, so App shows the home screen
    } catch (error) {
      toast(error.message, 'error');
    }
  }

  return (
    <main id="main" tabIndex={-1}>
      <section className="view welcome" data-view="welcome" aria-labelledby="page-title">
        <div className="welcome-sky sky" data-phase={phase}>
          <p className="brand"><img src="icon.svg" alt="" width="44" height="44" /><span>EveryDayAble</span></p>
          <h1 className="welcome-title" id="page-title" tabIndex={-1}>It is {dates.weekday(now)} {phase}.</h1>
          <p className="welcome-lead">
            EveryDayAble answers the everyday questions that memory loss makes hard, and helps family and caregivers stay close.
          </p>
          <div className="button-row">
            <Button id="start-setup-button" variant="primary" size="large" onClick={() => setIsSettingUp(true)}>Set up for someone</Button>
            <Button id="load-sample-button" size="large" onClick={loadSample}>Try it with a sample family</Button>
          </div>
          <DayArc now={now} className="welcome-arc" />
        </div>

        {isSettingUp && <SetupForm onCancel={() => setIsSettingUp(false)} />}

        <div className="welcome-notes">
          <section>
            <h2>For the person</h2>
            <p>One calm screen with the day, the next activity, familiar faces and a way to call someone.</p>
          </section>
          <section>
            <h2>For family and caregivers</h2>
            <p>Plan routines and medicine, add memories, and keep a journal of mood, sleep and appetite.</p>
          </section>
          <section>
            <h2>Private by design</h2>
            <p>There is no account. Everything stays in this browser. This is a support tool, not a medical device.</p>
          </section>
        </div>
      </section>
    </main>
  );
}

function validateSetup(values) {
  return {
    ...(validators.isEmpty(values.name) && { name: 'Enter the name this person likes to be called.' }),
    ...(validators.isEmpty(values.caregiver) && { caregiver: 'Enter your name.' }),
    ...validators.pin(values),
    ...(!values.consent && { consent: 'Consent is needed before personal information is stored.' })
  };
}

function SetupForm({ onCancel }) {
  const { replace } = useStore();
  const { unlock } = useAccess();
  const { toast } = useUi();
  const form = useForm({ name: '', caregiver: '', pin: '', pinRepeat: '', consent: false });

  useEffect(() => { document.getElementById('setup-name').focus(); }, []);

  async function handleSubmit() {
    const values = form.trimmed();
    if (!form.showErrors(validateSetup(values))) return;
    try {
      const state = createEmptyState();
      state.isReady = true;
      state.profile.name = values.name;
      state.settings.pin = await createPin(values.pin);
      state.consent = { agreed: true, date: dates.toDateKey(new Date()), confirmedBy: values.caregiver };
      unlock(); // the caregiver just chose the PIN
      if (replace(state)) toast('Ready. Add the first activity.');
    } catch (error) {
      form.showErrors({ pin: error.message });
    }
  }

  const pinProps = { type: 'password', inputMode: 'numeric', maxLength: 4, autoComplete: 'new-password' };
  return (
    <Form className="panel setup-form" id="setup-form" form={form} onSubmit={handleSubmit}>
      <h2>Set up EveryDayAble</h2>
      <p className="muted">Do this together if you can. You can change everything later in Settings.</p>
      <div className="form-grid">
        <TextField id="setup-name" label="Who is this for?" hint="The name they like to be called." maxLength={40} autoComplete="off" {...form.field('name')} />
        <TextField id="setup-caregiver" label="Your name" maxLength={40} autoComplete="name" {...form.field('caregiver')} />
        <TextField id="setup-pin" label="Choose a 4-digit PIN" hint="It opens the family pages. Write it down." {...pinProps} {...form.field('pin')} />
        <TextField id="setup-pin-repeat" label="Repeat the PIN" {...pinProps} {...form.field('pinRepeat')} />
      </div>
      <Checkbox id="setup-consent" {...form.checkbox('consent')}>
        This person, or someone who may legally decide for them, knows what is stored here and agrees.
      </Checkbox>
      <div className="button-row">
        <Button variant="primary" type="submit">Create</Button>
        <Button id="cancel-setup-button" variant="quiet" onClick={onCancel}>Cancel</Button>
      </div>
    </Form>
  );
}
