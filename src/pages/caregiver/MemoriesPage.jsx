import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { SelectField, TextField } from '../../components/fields.jsx';
import { CaregiverPage } from '../../components/Page.jsx';
import { Photo } from '../../components/Photo.jsx';
import { PhotoField } from '../../components/PhotoField.jsx';
import { RecordDialog } from '../../components/RecordDialog.jsx';
import { SearchField } from '../../components/SearchField.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { config } from '../../lib/config.js';
import { matches } from '../../lib/text.js';
import * as validators from '../../lib/validators.js';

const optionsWith = (name) => Object.fromEntries(
  Object.entries(config.memoryTypes).map(([value, type]) => [value, type[name]])
);
const TYPE_OPTIONS = optionsWith('single');
const FILTER_OPTIONS = { '': 'Everything', ...optionsWith('label') };

export function MemoriesPage() {
  const { state } = useStore();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [edited, setEdited] = useState(null); // null: dialog closed, {}: new memory

  const visible = state.memories.filter((memory) => (!type || memory.type === type)
    && matches(query, memory.title, memory.relationship, memory.description, memory.story));
  const total = state.memories.length;

  return (
    <CaregiverPage name="memories" title="Memory book" summary="Photos, names and stories shown in My people. Photos of people also appear in the game Familiar faces."
      action={<Button id="add-memory-button" variant="primary" icon="plus" onClick={() => setEdited({})}>Add memory</Button>}>
      <div className="filter-bar">
        <SearchField id="memory-search" value={query} onChange={setQuery} placeholder="Name, story or description" />
        <SelectField id="memory-type-filter" label="Show" options={FILTER_OPTIONS} value={type} onChange={(event) => setType(event.target.value)} />
      </div>
      <p className="result-count" id="memory-count" role="status">{total > 0 && `Showing ${visible.length} of ${total}`}</p>
      <ul className="memory-grid" id="memory-list">
        {visible.map((memory) => (
          <li className="memory-card" key={memory.id}>
            <Photo photo={memory.photo} name={memory.title} alt={memory.photo ? memory.title : ''} />
            <div>
              <h3>{memory.title}</h3>
              <p className="muted">{memory.relationship || TYPE_OPTIONS[memory.type]}</p>
              <p>{memory.description}</p>
              <div className="button-row">
                <Button size="small" icon="pencil" label={`Edit: ${memory.title}`} onClick={() => setEdited(memory)}>Edit</Button>
              </div>
            </div>
          </li>
        ))}
        {visible.length === 0 && (total > 0
          ? <EmptyState icon="search" title="No memory found">Try another word or show everything.</EmptyState>
          : <EmptyState icon="image" title="The book is empty">Add a photo of someone they love to see.</EmptyState>)}
      </ul>
      <RecordDialog id="memory-dialog" collection="memories" noun="memory" record={edited} onClose={() => setEdited(null)}
        defaults={{ type: 'person', title: '', relationship: '', description: '', story: '', photo: '' }}
        validate={validators.memory}
        renderFields={(form) => (
          <>
            <PhotoField id="memory-photo" photo={form.values.photo} onChange={(photo) => form.setValue('photo', photo)} />
            <div className="form-grid">
              <SelectField id="memory-type" label="This is a" options={TYPE_OPTIONS} {...form.field('type')} />
              <TextField id="memory-title" label="Name or title" maxLength={60} autoComplete="off" {...form.field('title')} />
            </div>
            <TextField id="memory-relationship" label="Relationship or connection" maxLength={60} autoComplete="off"
              placeholder="Your daughter" {...form.field('relationship')} />
            <TextField as="textarea" id="memory-description" label="Short description" rows={2} maxLength={160} {...form.field('description')} />
            <TextField as="textarea" id="memory-story" label="Story" rows={4} maxLength={800} {...form.field('story')} />
          </>
        )} />
    </CaregiverPage>
  );
}
