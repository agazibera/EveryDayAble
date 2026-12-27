import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Checkbox, TextField } from '../../components/fields.jsx';
import { CaregiverPage } from '../../components/Page.jsx';
import { Photo } from '../../components/Photo.jsx';
import { PhotoField } from '../../components/PhotoField.jsx';
import { Record } from '../../components/Record.jsx';
import { RecordDialog } from '../../components/RecordDialog.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { contactsInOrder } from '../../lib/state.js';
import * as validators from '../../lib/validators.js';

/** Only one contact can be first, so the others lose the mark. */
function keepOneFirst(draft, id, values) {
  if (!values.isFirst) return;
  draft.contacts.forEach((contact) => { contact.isFirst = contact.id === id; });
}

export function ContactsPage() {
  const { state } = useStore();
  const [edited, setEdited] = useState(null); // null: dialog closed, {}: new contact
  const contacts = contactsInOrder(state);

  return (
    <CaregiverPage name="contacts" title="Contacts" summary="People who can be called from Get help."
      action={<Button id="add-contact-button" variant="primary" icon="plus" onClick={() => setEdited({})}>Add contact</Button>}>
      <ul className="record-list" id="contact-list">
        {contacts.map((contact) => (
          <Record key={contact.id} title={contact.name} text={contact.phone}
            note={`${contact.relationship}${contact.isFirst ? ', shown first' : ''}`}
            picture={<Photo className="record-photo" photo={contact.photo} name={contact.name} />}>
            <Button size="small" icon="pencil" label={`Edit: ${contact.name}`} onClick={() => setEdited(contact)}>Edit</Button>
          </Record>
        ))}
        {contacts.length === 0 && (
          <EmptyState icon="phone" title="No contacts yet">Add someone who can answer the phone during the day.</EmptyState>
        )}
      </ul>
      <RecordDialog id="contact-dialog" collection="contacts" noun="contact" record={edited} onClose={() => setEdited(null)}
        defaults={{ name: '', relationship: '', phone: '', photo: '', isFirst: contacts.length === 0 }}
        validate={validators.contact} afterSave={keepOneFirst}
        renderFields={(form) => (
          <>
            <PhotoField id="contact-photo" photo={form.values.photo} onChange={(photo) => form.setValue('photo', photo)} />
            <div className="form-grid">
              <TextField id="contact-name" label="Name" maxLength={40} autoComplete="off" {...form.field('name')} />
              <TextField id="contact-relationship" label="Relationship" maxLength={40} autoComplete="off" placeholder="Your son" {...form.field('relationship')} />
            </div>
            <TextField id="contact-phone" label="Phone number" type="tel" maxLength={25} autoComplete="off" {...form.field('phone')} />
            <Checkbox id="contact-first" {...form.checkbox('isFirst')}>Show this person first</Checkbox>
          </>
        )} />
    </CaregiverPage>
  );
}
