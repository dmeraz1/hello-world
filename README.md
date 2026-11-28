# Diego Meraz — Portfolio

A clean, professional single-page portfolio for Diego Meraz, saxophonist and music educator.
Plain HTML/CSS/JS with no build step.

## Files

- `index.html` — all page content (edit text here)
- `styles.css` — colors, fonts, layout (theme colors are at the top under `:root`)
- `script.js` — scroll fade-ins
- `assets/Diego_Meraz_Resume.pdf` — the downloadable résumé (no phone number or references)

## Adding a headshot

Save a square photo as `assets/headshot.jpg`. Until it exists, the page shows a "DM" monogram.

## Viewing locally

Open `index.html` in a browser.

## Publishing with GitHub Pages

1. On GitHub, go to **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select the branch (e.g. `main`) and the `/ (root)` folder, then **Save**.
4. After a minute the site is live at `https://dmeraz1.github.io/hello-world/`.

## Sightline (sight-reading practice site)

The `sightline/` folder is a separate site for band students and directors. Every page has the same side menu.

- `index.html` — welcome page explaining what the site is for
- `exercises.html` + `app.js` — 1. Sight-Reading Exercises (tap-along trainer, key change, new rhythms, load your own part)
- `worksheet.html` + `worksheet.js` — 2. Worksheets: 10 exercises × 10 measures (quarters, halves, triplets, sixteenths, syncopation); students type rhythm codes and counts, self-check, answer key, print one or all
- `add-music.html` + `add-music.js` — 3. Add Your Music: MusicXML export help and file picker that opens the part in the trainer
- `scales.html` + `scales.js` — 4. Major Scales: all 12 concert keys, written for C, B♭, E♭ or F instruments, with playback
- `strategies.html` — Sight-Reading Tips
- `styles.css` — shared styles (colors at the top under `:root`)

Once Pages is on, it's live at `https://dmeraz1.github.io/hello-world/sightline/`.
