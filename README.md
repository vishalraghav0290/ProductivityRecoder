# Habitweft

A front-end habit tracker with calendar-aware charts and local mood and motivation ratings. React, TypeScript and Vite. No API, database, account, remote fonts or analytics.

## Run locally

From this directory, use Node 24 and run `npm ci`, then `npm run dev`. Run `npm test` for the calendar tests and `npm run build` for type checking and a static site in `dist/`. Serve that directory over HTTPS or localhost.

## Using the tracker

- Tap a date to open a day. Swipe the date controls or use the arrows to move by day, Monday-based week or calendar month. Today follows the device's local date.
- Tap a habit to rename, reorder, schedule, archive or delete it. Archive preserves today and stops future tracking. Use Habits to undo an archive. Schedule changes apply from today. Choose an earlier start date when adding a habit to fill in history.
- The chart counts completed checks divided by scheduled opportunities through today. It excludes future days and rest days. Month bars split at Mondays and stay within the selected month. A dash means no scheduled opportunities. Ratings run from 1 to 5. Tap the selected rating again to clear it.
- Appearance controls theme, row size, accent, corner radius and an optional local background image.

## Storage and upgrades

Records live in localStorage on this browser and origin. Clearing site data removes them. They do not sync between browsers. Avoid concurrent edits in multiple tabs. Local storage is accessible to anyone using the same browser profile.

On the same origin, Habitweft detects the active FocusLab profile (or anonymous records). Choose the source month before importing because the previous format stored day numbers alone. Check the result against your records. The old format cannot distinguish entries mixed across months. Other signed-out profiles are not automatically imported. Original keys, including any old FocusLab credentials, are left untouched. The app does not read stored passwords.

Publish on the existing origin to retain access to saved data. Set the canonical URL and submit the site to Search Console once the production address is confirmed.

## Layout review

These screenshots use example check-ins. New installations start with no completed entries.

[Desktop tracker](docs/layout-0.webp) · [Phone tracker](docs/mobile.webp)

![Weekly tracker with daily completion chart](docs/layout-0.webp)

The selected layout keeps the weekly chart visible while checking habits. On phones the single-day table gives each habit more room. The [full-width grid](docs/layout-1.webp) pushed the chart below the table. The [left-hand chart](docs/layout-2.webp) put analytics ahead of the main daily action.
