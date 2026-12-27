import { useStore } from '../context/StoreContext.jsx';
import { useUi } from '../context/UiContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { Button } from './Button.jsx';
import { Dialog } from './Dialog.jsx';
import { Form } from './Form.jsx';

const capitalise = (word) => word[0].toUpperCase() + word.slice(1);

/**
 * One reusable editor for activities, medicines, memories, contacts and journal
 * entries. They all work the same way: fill in, check, save or delete.
 *
 * id          id of the dialog, also used for the ids inside
 * collection  name of the list in the state, for example 'contacts'
 * noun        word for titles and messages, for example 'contact'
 * record      null: closed, {}: add a new record, record: edit it
 * defaults    values of a new record
 * validate    (values) => object with error messages
 * prepare     optional: changes the values before they are checked and saved
 * afterSave   optional: (draft, id, values) => extra change in the same save
 * renderFields (form) => the fields of this kind of record
 */
export function RecordDialog({ id, record, onClose, ...options }) {
  return (
    <Dialog id={id} className="dialog-form" isOpen={record !== null} onClose={onClose} aria-labelledby={`${id}-title`}>
      {record && <RecordForm id={id} record={record} onClose={onClose} {...options} />}
    </Dialog>
  );
}

function RecordForm({
  id, collection, noun, record, defaults, validate, onClose, renderFields,
  prepare = (values) => values, afterSave = () => {}
}) {
  const { saveRecord, removeRecord } = useStore();
  const { toast, confirm } = useUi();
  const form = useForm({ ...defaults, ...record });
  const isNew = !record.id;

  function handleSubmit() {
    const values = prepare(form.trimmed());
    if (!form.showErrors(validate(values))) return;
    const isSaved = saveRecord(collection, values, (draft, savedId) => afterSave(draft, savedId, values));
    if (!isSaved) return; // the store already explained the problem
    onClose();
    toast(`${capitalise(noun)} saved`);
  }

  async function handleDelete() {
    const shouldDelete = await confirm({
      title: `Delete this ${noun}?`, text: 'This cannot be undone.', yes: 'Delete', isDanger: true
    });
    if (!shouldDelete || !removeRecord(collection, record.id)) return;
    onClose();
    toast(`${capitalise(noun)} deleted`);
  }

  return (
    <Form form={form} onSubmit={handleSubmit}>
      <h2 id={`${id}-title`}>{isNew ? 'Add' : 'Edit'} {noun}</h2>
      {renderFields(form)}
      <div className="button-row dialog-actions">
        <Button variant="primary" type="submit">Save {noun}</Button>
        <Button variant="quiet" onClick={onClose}>Cancel</Button>
        {!isNew && <Button variant="danger" className="push-right" onClick={handleDelete}>Delete</Button>}
      </div>
    </Form>
  );
}
