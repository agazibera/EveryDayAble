# EveryDayAble (React)

Everyday support for people living with Alzheimer's disease or another form of dementia, and for their family and caregivers. Built with React, Vite and plain CSS.

## Start

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open the address shown in the terminal, usually http://localhost:5173. Choose **Try it with a sample family**. Its PIN is **1234**.

A double-click on `index.html` does not work: browsers cannot read JSX, so Vite has to translate it first.

## Memory games

Four calm games in My Day: **Memory matching**, **Remember the picture**, **Familiar faces** and **Find the difference**. Each has three levels (Easy is the default), help at any time, and no timer on the screen, no score and no way to lose. Familiar faces uses the photos of people from the Memory book, so a family can add its own.

The games are for enjoyment. They do not measure or treat memory loss.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app for development |
| `npm run build` | Makes the final version in `dist/` |
| `npm run preview` | Shows the final version |
| `npm run lint` | Looks for mistakes in the code |
| `npm test` | Tests the logic |
| `npm run test:browser` | Clicks through the app in a real browser. First run `npm install --no-save playwright && npx playwright install chromium` |

## Publish with GitHub Pages

Push to the `main` branch and choose Settings → Pages → Source → **GitHub Actions**. The workflow in `.github/workflows/deploy.yml` checks, builds and publishes the app.

## Folders

```
src/
  main.jsx      starts React and the providers
  App.jsx       which address shows which screen
  pages/        screens: person/ (My Day) and caregiver/ (behind the PIN)
  components/   reusable parts: Button, Dialog, Form, RecordDialog …
  context/      data and functions for the whole app: Store, Ui, Access, Weather
  hooks/        useForm, useNow, useReminders, useScreenChange
  lib/          plain JavaScript without React: rules, games, validation, dates …
  styles/       CSS with variables
public/         icon and sample pictures
tests/          logic tests and browser tests
docs/           PLAN, STUDY-GUIDE (explanations and 20 questions), QA-REPORT
```

## Limits

- Data is stored in one browser (`localStorage`). There is no account and no syncing between devices; use a backup file to move data.
- Reminders only appear while the page is open.
- The PIN prevents accidental access. It does not encrypt the data.
- This is a support tool. It does not diagnose, treat or replace medical advice.

## Credits

Fonts: Atkinson Hyperlegible Next and Public Sans (SIL Open Font License). Icons: Lucide (ISC License). Weather: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Sample pictures were drawn for this project; the sample family is invented.
