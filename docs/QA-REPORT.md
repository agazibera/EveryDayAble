# Quality report

## What was tested

- `npm run lint`: no errors, with the rules of React for hooks.
- 18 logic tests, 5 of them for the memory games.
- 40 browser tests, 7 of them for the memory games, in Chromium (Playwright), on the final build and on the development server with StrictMode.
- They cover: navigation, focus and page titles, PIN and locking, forms and validation, search, filters, tabs, dialogs, photo upload, reminders and snooze, two tabs, backup and restore, erasing, full storage, empty states.
- Layout at 1920, 1440, 1366, 768, 390, 375 and 320 pixels: no sideways scrolling, no button smaller than 44 pixels. My Day screens in all three text sizes.
- Every screen: unique ids, labels, names, references and icons.

## Problems found and fixed while building the React version

| Problem | Why it happened | Fix |
|---|---|---|
| Lint error: a ref was read while drawing | `useForm` returned a ref inside a normal object | The ref moved into the component `Form` |
| Dates under the charts broke into two lines on phones | Columns are narrower than two digits | The label may not wrap and is centred |
| "Ask" was not level with its text field on phones | The label used two lines | Shorter label on one line |

## Found while adding the memory games

| Problem | Why it happened | Fix |
|---|---|---|
| In Familiar faces, Enter did not open the next photo | "Next photo" did not get the focus with `autoFocus` | An effect sets the focus with a ref |
| Places in Find the difference were 43 pixels wide on the smallest phone | Border and space took too much room | Thinner border, smaller gap |
| The progress said "0 pairs found" | The number was always shown | Zero is not mentioned |

All earlier tests still pass, and data saved before the games existed opens normally.

## Known risk that was avoided

With `HashRouter`, a change of the address is drawn slightly later than a change of the state. After setup, Home could appear for a moment and lock the caregiver pages again. So `App.jsx` decides the first screen from the state instead of calling `navigate()`.

## What was not tested

- **The real weather service.** Tests use a fixed answer, because the build environment had no access to Open-Meteo.
- **The GitHub Pages workflow.** It has not run yet.
- Real phones and tablets, Safari and Firefox, real phone calls, the sound of the reminder and the voice.
- Screen readers such as NVDA or VoiceOver.
- The games with older users. The number of cards and the seconds are our own choice.
- People living with dementia. Their feedback would matter most.
