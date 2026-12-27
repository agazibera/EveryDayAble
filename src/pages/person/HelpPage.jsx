import { useState } from 'react';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Button } from '../../components/Button.jsx';
import { PersonPage } from '../../components/Page.jsx';
import { Photo } from '../../components/Photo.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { contactsInOrder } from '../../lib/state.js';
import { CallDialog } from './CallDialog.jsx';

export function HelpPage() {
  const { state } = useStore();
  const [calling, setCalling] = useState(null);
  const contacts = contactsInOrder(state);
  const { emergencyNumber } = state.profile;

  return (
    <PersonPage name="help" title="Who would you like to call?">
      <ul className="call-list" id="help-list">
        {contacts.map((contact) => (
          <li key={contact.id}>
            <button className="photo-card" type="button" aria-label={`Call ${contact.name}, ${contact.relationship}`} onClick={() => setCalling(contact)}>
              <Photo photo={contact.photo} name={contact.name} />
              <strong>{contact.name}</strong><span>{contact.relationship}</span>
            </button>
          </li>
        ))}
        {contacts.length === 0 && <EmptyState icon="phone" title="No phone numbers yet">Your family can add people for you.</EmptyState>}
      </ul>
      <Button id="emergency-button" variant="emergency" icon="circle-alert"
        onClick={() => setCalling({ name: 'the emergency number', phone: emergencyNumber })}>
        Emergency: {emergencyNumber}
      </Button>
      <CallDialog contact={calling} onClose={() => setCalling(null)} />
    </PersonPage>
  );
}
