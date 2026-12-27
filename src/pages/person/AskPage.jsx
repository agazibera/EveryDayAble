import { useEffect, useRef, useState } from 'react';
import { Button, LinkButton } from '../../components/Button.jsx';
import { TextField } from '../../components/fields.jsx';
import { Form } from '../../components/Form.jsx';
import { PersonPage } from '../../components/Page.jsx';
import { SpeakButton } from '../../components/SpeakButton.jsx';
import { useStore } from '../../context/StoreContext.jsx';
import { useWeather } from '../../context/WeatherContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import { answer, suggestions } from '../../lib/assistant.js';

/** The simple assistant. The answers come from lib/assistant.js. */
export function AskPage() {
  const { state } = useStore();
  const { weather } = useWeather();
  const form = useForm({ question: '' });
  const [messages, setMessages] = useState([
    { from: 'app', text: `Hello ${state.profile.name}. What would you like to know?` }
  ]);
  const end = useRef(null);

  // Keep the newest answer in view.
  useEffect(() => {
    if (messages.length > 1) end.current.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  function ask(question) {
    const reply = answer(question, state, new Date(), weather);
    setMessages((previous) => [...previous, { from: 'person', text: question }, { from: 'app', ...reply }]);
  }

  function handleSubmit() {
    const { question } = form.trimmed();
    if (!form.showErrors(question ? {} : { question: 'Write a question first.' })) return;
    ask(question);
    form.reset();
  }

  return (
    <PersonPage name="ask" title="Ask a question">
      <div className="chat" id="ask-log" role="log" aria-label="Questions and answers">
        {messages.map(({ from, text, link }, index) => (
          <div key={index} className={`chat-line chat-${from}`}>
            <p>{text}</p>
            {from === 'app' && (
              <div className="button-row">
                {link && <LinkButton variant="primary" size="small" to={link.to}>{link.label}</LinkButton>}
                <SpeakButton size="small" text={text} />
              </div>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="choice-row" id="ask-suggestions" role="group" aria-label="Example questions">
        {suggestions.map((question) => (
          <button key={question} className="choice" type="button" onClick={() => ask(question)}>{question}</button>
        ))}
      </div>
      <Form className="ask-form" id="ask-form" form={form} onSubmit={handleSubmit}>
        <TextField id="ask-input" label="Your own question" maxLength={200} autoComplete="off" {...form.field('question')} />
        <Button variant="primary" type="submit" icon="send">Ask</Button>
      </Form>
    </PersonPage>
  );
}
