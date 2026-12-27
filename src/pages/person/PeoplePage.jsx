import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { PersonPage } from '../../components/Page.jsx';
import { Photo } from '../../components/Photo.jsx';
import { SpeakButton } from '../../components/SpeakButton.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { config } from '../../lib/config.js';

/** The digital memory book: people, places and moments. */
export function PeoplePage() {
  const { state } = useStore();
  const [type, setType] = useState('person');
  const [openId, setOpenId] = useState(null);
  const memories = state.memories.filter((memory) => memory.type === type);
  const openIndex = memories.findIndex((memory) => memory.id === openId);
  const openMemory = memories[openIndex];

  const showNext = () => setOpenId(memories[(openIndex + 1) % memories.length].id);

  return (
    <PersonPage name="people" title="My people">
      <div className="choice-row" role="group" aria-label="Show" id="people-filter">
        {Object.entries(config.memoryTypes).map(([value, { label }]) => (
          <button key={value} className="choice" type="button" aria-pressed={value === type} onClick={() => setType(value)}>{label}</button>
        ))}
      </div>
      <ul className="photo-grid" id="people-list">
        {memories.map((memory) => (
          <li key={memory.id}>
            <button className="photo-card" type="button" onClick={() => setOpenId(memory.id)}>
              <Photo photo={memory.photo} name={memory.title} />
              <strong>{memory.title}</strong><span>{memory.relationship}</span>
            </button>
          </li>
        ))}
        {memories.length === 0 && <EmptyState icon="image" title="No photos here yet">Your family can add photos for you.</EmptyState>}
      </ul>
      <Dialog id="memory-view-dialog" className="dialog-person dialog-memory" isOpen={Boolean(openMemory)}
        onClose={() => setOpenId(null)} aria-labelledby="memory-view-title">
        {openMemory && (
          <MemoryView memory={openMemory} onClose={() => setOpenId(null)} onNext={memories.length > 1 ? showNext : null} />
        )}
      </Dialog>
    </PersonPage>
  );
}

function MemoryView({ memory, onClose, onNext }) {
  const { title, relationship, description, story, photo } = memory;
  return (
    <>
      <Photo className="memory-photo" photo={photo} name={title} alt={photo ? title : ''} />
      <div className="memory-body">
        <h2 id="memory-view-title">{title}</h2>
        {relationship && <p className="memory-relationship">{relationship}</p>}
        <p>{description}</p>
        {story && <p>{story}</p>}
        <div className="button-row">
          <Button variant="primary" onClick={onClose}>Close</Button>
          {onNext && <Button onClick={onNext}>Next photo</Button>}
          <SpeakButton text={[title, relationship, description, story].filter(Boolean).join('. ')} />
        </div>
      </div>
    </>
  );
}
