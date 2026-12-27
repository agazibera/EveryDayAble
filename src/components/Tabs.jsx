import { useState } from 'react';

/**
 * Tabs that work with a click and with the arrow keys.
 * tabs: [{ id, label, content }]
 */
export function Tabs({ label, tabs }) {
  const [selectedId, setSelectedId] = useState(tabs[0].id);

  function handleKeyDown(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const index = tabs.findIndex((tab) => tab.id === selectedId);
    const next = tabs[(index + step + tabs.length) % tabs.length];
    setSelectedId(next.id);
    document.getElementById(`tab-${next.id}`).focus();
  }

  return (
    <>
      <div className="tabs" role="tablist" aria-label={label} onKeyDown={handleKeyDown}>
        {tabs.map(({ id, label: text }) => (
          <button key={id} className="tab" type="button" role="tab" id={`tab-${id}`} aria-controls={`panel-${id}`}
            aria-selected={id === selectedId} tabIndex={id === selectedId ? 0 : -1} onClick={() => setSelectedId(id)}>
            {text}
          </button>
        ))}
      </div>
      {tabs.map(({ id, content }) => (
        <div key={id} role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} tabIndex={0} hidden={id !== selectedId}>
          {content}
        </div>
      ))}
    </>
  );
}
