import { useNavigate } from 'react-router';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { TextField } from '../../components/fields.jsx';
import { Form } from '../../components/Form.jsx';
import { useAccess } from '../../context/AccessContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import { checkPin } from '../../lib/pin.js';

/** Asks for the PIN, then opens the caregiver page "target". */
export function PinDialog({ target, onClose }) {
  return (
    <Dialog id="pin-dialog" isOpen={Boolean(target)} onClose={onClose} aria-labelledby="pin-dialog-title">
      <PinForm target={target} onClose={onClose} />
    </Dialog>
  );
}

function PinForm({ target, onClose }) {
  const { state } = useStore();
  const { unlock } = useAccess();
  const navigate = useNavigate();
  const form = useForm({ pin: '' });

  async function handleSubmit() {
    let message;
    try {
      message = await checkPin(form.values.pin, state.settings.pin);
    } catch (error) {
      message = error.message;
    }
    if (message) {
      form.setValue('pin', '');
      form.showErrors({ pin: message });
      return;
    }
    unlock();
    navigate(target);
  }

  return (
    <Form id="pin-form" form={form} onSubmit={handleSubmit}>
      <h2 id="pin-dialog-title">Family and caregivers</h2>
      <TextField id="pin-input" label="Enter the 4-digit PIN" className="pin-field" type="password" inputMode="numeric"
        maxLength={4} autoComplete="off" hint={state.settings.isSample ? 'Sample family: the PIN is 1234.' : ''} {...form.field('pin')} />
      <div className="button-row">
        <Button variant="primary" type="submit">Open</Button>
        <Button variant="quiet" onClick={onClose}>Go back</Button>
      </div>
    </Form>
  );
}
