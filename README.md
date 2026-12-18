# PaceStory 2026

A privacy-first, React + TypeScript Spotify Wrapped-inspired Strava annual recap.

## Start

Requires a recent Node.js supported by Vite.

```bash
npm install
npm run dev
```

Open the local URL shown by Vite. Build with `npm run build`.

## Supported data

- Upload bulk Strava ZIP or `activities.csv`.
- The archive reader reads `activities.csv` from the ZIP without unpacking the rest of the archive.
- Filters to activity start dates in **2026 only**.
- Works best with English-language Strava exports. Column names from other locales are not fully supported.
- Distances generally come from Strava `Distance.1` (metres), falling back to `Distance` (assumed kilometres). Verify that your archive uses these units. Moving Time is assumed seconds, elevation metres.
- Favorite-time windows interpret Strava timestamps as GMT and convert them to the device's local time, including timestamps without an explicit timezone marker. Activity-year filtering still follows the date in the export. International date formats need further validation against real archives.
- Weekly streaks mean consecutive Monday–Sunday weeks with at least one activity, including weeks that cross calendar-year boundaries but counting only activities that start in 2026.

## Sharing

Each of the 10 story slides is independently downloadable as a PNG using `html-to-image`; exports have a 360×640 CSS layout and a 3× raster size, targeting **1080×1920**. The final gallery downloads a ZIP of the 10 images. Large batches may require memory.

## Privacy

No application backend, activity API calls, storage, cookies, or analytics scripts exist. Everything is parsed in memory; do not add third-party logging/telemetry without reviewing the privacy promise. `npm install` downloads the application's packages to the developer machine, but user activity data is not posted to a server by the app.

## Known limitations / next development tasks

1. Test date and unit/header parsing against the actual Strava export languages and accuracy.
2. Add format-specific integrity tests, export rendering tests, and automated browser QA.
3. Tune font sizes for extremely long sport/activity names and additional accessibility interactions.
