# Plan and design decisions

## 1. Purpose
Help a person with early or middle-stage dementia answer everyday questions without asking someone: *What day is it? What happens next? Who is this? Did I take my medicine? Who can I call?* Give family and caregivers one organised place to support this.

## 2. Audience
1. People living with dementia who can still use a simple screen.
2. Family members who care for them.
3. Professional caregivers.

## 3. Essential features
Daily orientation, routine planner, memory book, medication reminders and record, family dashboard, emergency contacts, mood and activity journal, simple assistant.

Added for safety and dignity:
- A medicine that was taken shows "Do not take it again". A missed one shows "Do not take it now. Ask … first".
- The person can read what is stored and can stop sharing daily activities. Medicine stays visible, and the app says so.

**Memory games** (added later): four games for recall, attention and recognition.
- Nobody can lose: a wrong choice gets a friendly sentence and often a hint, and the round goes on.
- No countdown is shown. The picture in "Remember the picture" is covered after 10 to 12 seconds, but can be opened again as often as needed.
- Progress only shows what was played and found.
- Caregivers see a finished game in the activity log, unless the person has switched sharing off.

## 4. Pages and navigation
Every My Day page has one **Home** button and a **Get help** button. Caregiver pages use a sidebar (a menu on phones) and are locked with a PIN.

## 5. Decisions
| Decision | Reason |
|---|---|
| React with Vite, JavaScript without TypeScript | What we practised in class |
| Only one extra library: React Router | Screens need addresses and a working Back button |
| `HashRouter` (`#/day`) | Works on GitHub Pages without server settings |
| Context instead of Redux | The app is small; Context is part of React |
| Logic in `lib/`, without React | Easy to read and to test |
| `localStorage`, no server | Private and simple. The price is no syncing |
| Rule-based assistant | Predictable answers, works offline, no private data leaves the device |

## 6. Design
- **Colours:** mulberry `#6A2C4F` (identity, actions), marigold `#F4B740` (always "now"), leaf `#2C6A4B` (always "done"), ink `#2A1F2B` (text), mist `#F4F2F6` (background). No hospital blue.
- **Type:** Atkinson Hyperlegible Next, designed for readers with low vision. Digits come from Public Sans because Atkinson's zero has a slash, which looks strange on a clock.
- **Signature:** the sky panel. Its colour and the position of the sun follow the real time, because mixing up morning and evening is a common difficulty.
- **Responsive:** mobile-first; breakpoints at 45rem (tablet) and 64rem (sidebar).

## 7. Stored data
One JSON object: `profile`, `consent`, `settings`, `routines`, `routineLog`, `medications`, `medicationLog`, `memories`, `contacts`, `journal`, `message`, `nudge`, `activity`, `games`.

## 8. Roadmap
Logic and tests → contexts and hooks → components → pages → browser tests → responsive check → visual audit → documentation.
Possible next steps: accounts with syncing, real push notifications, more languages, testing with people who live with dementia.
