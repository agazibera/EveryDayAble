import { LinkButton } from './Button.jsx';

/** The frame of every screen: a section that is named by its heading. */
export function PersonPage({ name, title, lead, backTo = '/home', backLabel = 'Home', children }) {
  return (
    <section className="view person-view" data-view={name} aria-labelledby="page-title">
      <LinkButton className="button-back" to={backTo} icon="arrow-left">{backLabel}</LinkButton>
      <h1 id="page-title" tabIndex={-1}>{title}</h1>
      {lead && <p className="person-lead">{lead}</p>}
      {children}
    </section>
  );
}

/** action: the button on the right side of the title */
export function CaregiverPage({ name, title, summary, action, children }) {
  return (
    <section className="view care-view" data-view={`care/${name}`} aria-labelledby="page-title">
      <div className="page-head">
        <div>
          <h1 id="page-title" tabIndex={-1}>{title}</h1>
          {summary && <p className="page-summary">{summary}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
