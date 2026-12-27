import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Photo } from '../../components/Photo.jsx';

/** Asks before calling. contact: { name, phone, relationship, photo } or null */
export function CallDialog({ contact, onClose }) {
  return (
    <Dialog id="call-dialog" className="dialog-person" isOpen={contact !== null} onClose={onClose} aria-labelledby="call-title">
      {contact && (
        <>
          {/* The emergency number has no relationship and no picture. */}
          {contact.relationship && <Photo className="call-photo" photo={contact.photo} name={contact.name} />}
          <h2 id="call-title">Call {contact.name}?</h2>
          <p className="call-number">{contact.phone}</p>
          <div className="button-stack">
            <a className="button button-primary button-large" id="call-link" href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}>
              <Icon name="phone" />Call now
            </a>
            <Button size="large" onClick={onClose}>Go back</Button>
          </div>
        </>
      )}
    </Dialog>
  );
}
