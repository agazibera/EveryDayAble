const LABELS = {
  done: 'Done', now: 'Now', later: 'Later', earlier: 'Not confirmed',
  taken: 'Taken', due: 'Not yet confirmed', missed: 'Missed', upcoming: 'Later',
  private: 'Private', none: 'Not planned'
};

/** A status, always written as a word and never shown only by its colour. */
export function Badge({ status, children = LABELS[status] }) {
  return <span className="badge" data-status={status}>{children}</span>;
}
