# Habitweft

A front-end habit tracker with daily check-ins, calendar-aware charts, notes and reminders. React, TypeScript and Vite. No API, database, account, remote fonts or analytics.

## Run locally

From the `focuslab/` directory, use Node 24 and run `npm ci`, then `npm run dev`. Run `npm test` for the calendar, organizer, storage and report tests and `npm run build` for type checking and a static site in `dist/`. Serve that directory over HTTPS or localhost.

## Local profiles

Choose a nickname, shuffle the portrait if you like, and select Continue. On return visits the app shows the last profile first. Click the avatar in the tracker to edit or switch profiles. Each profile has separate habits, ratings, notes, reminders and preferences.

The welcome screen is a convenience for a shared device. Anyone using the same browser profile can open any tracker. An optional first-party cookie remembers a random profile identifier for a year. The name, avatar seed and habit data stay in localStorage. Illustrations use [Notionists by Zoish](https://www.dicebear.com/styles/notionists/) via DiceBear. They are generated in your browser.

## Using the tracker

- Tap a date to open a day. Swipe the date controls or use the arrows to move by day, Monday-based week or calendar month. Today follows the device's local date.
- Tap a habit to rename, reorder, schedule, archive or delete it. Archive preserves today and stops future tracking. Use the settings icon beside My habits to undo an archive.
- Choose **Specific days** for a fixed schedule. Edits apply from today. For a flexible goal, choose **Any days** and pick 1–7 days a week. New flexible habits default to this Monday so you can log earlier days. You can change the start date before adding the habit.
- A flexible goal uses distinct dates from Monday through Sunday. With a goal of three, Tuesday, Friday and Saturday earn 3/3. A fourth check stays in the log. Switching to a weekly target or editing it counts this week's earlier checks and leaves previous weeks alone.
- Daily charts skip unmarked flexible days. Week and Month cap credit at the weekly target. Each credited check counts in the month you logged it for. The month containing Sunday includes any remaining checks needed, so a week spanning two months has one target. Switch the monthly graph between daily and weekly rates.
- Ratings run from 1 to 5. Tap the selected rating again to clear it.
- Appearance controls theme, row size, accent, corner radius, optional frosted panels and an optional local background image.

## Notes and reminders

- **Notes** supports plain text, bullets, numbered lists, checklists and single-choice lists. Press Enter for another list item or paste several lines at once. Select a paper color, pin a note or search its title and contents. You can tick items or change your selection directly on each note.
- **Reminders** groups entries by due time, starting with overdue items and ending with completed ones. Tap the bell on a note to link it to a reminder. Deleting a note keeps its reminders. Tap a reminder title to change the time or delete it.
- A dot on Reminders turns red when something is due. Open the alert to snooze for ten minutes or mark the item complete. Alerts only appear in the active profile while the app is open. Overdue reminders appear when you return.
- For alerts outside the app, tap the calendar icon on an upcoming reminder. Import the downloaded `.ics` file and check the notification settings in your calendar. It includes the reminder title and time. Subsequent edits, snoozes and deletions stay in Habitweft.
- Under **Appearance**, choose Light, Dark or System. New profiles follow the device setting. The welcome screen uses the selected profile’s theme.

## Export a report

Select Export (the download icon on phones), choose Day, Week or Month, then pick your date. The name and ratings switches start off. Both downloads include habit names and exclude notes and reminders. Check them before sharing.

- PDF gives a period summary, completion by habit and the dates each habit was completed. Week and month reports include a daily chart and log. Dates after today are excluded.
- JSON gives daily totals, completed dates and unchecked fixed dates. For flexible habits, `weeklyGoals` includes the target, credited dates, extra dates and remaining checks when the period includes Sunday. This format keeps exact text for non-Latin labels and works well for analysis in ChatGPT.
- Downloads stay on the device. The app never sends records to an AI service.

## Storage and upgrades

Records live in localStorage on this browser and origin. Clearing site data removes them. They do not sync between browsers. Avoid concurrent edits in multiple tabs. Local storage is accessible to anyone using the same browser profile.

On the same origin, Habitweft detects the active FocusLab profile (or anonymous records). Choose the source month before importing because the previous format stored day numbers alone. Check the result against your records. The old format cannot distinguish entries mixed across months. Other signed-out profiles are not automatically imported. Original keys, including any old FocusLab credentials, are left untouched. The app does not read stored passwords.

Publish on the existing origin to retain access to saved data. Set the canonical URL and submit the site to Search Console once the production address is confirmed.

## Layout review

[Welcome](docs/welcome.webp) · [Desktop](docs/layout-0.webp) · [Phone](docs/mobile.webp) · [Phone week](docs/phone-week.webp) · [Tablet](docs/tablet.webp) · [Notes](docs/notes.webp) · [Dark notes](docs/notes-dark.webp) · [Reminders on a phone](docs/reminders.webp)

The screenshots use fictional check-ins. Phones open in Day, tablets in Week and wide desktops in Month. The default adapts to rotation until you explicitly choose a view. On a phone, Week shows seven checks under each habit. Scroll the month grid sideways to review more dates, or tap Today to bring the current column back into view.

![Monthly habit grid and daily progress](docs/layout-0.webp)
