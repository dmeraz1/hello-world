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

- `index.html` — welcome page with a cartoon band-classroom banner (inline SVG) explaining what the site is for
- `exercises.html` + `app.js` — 1. Sight-Reading Exercises: disappearing-measure trainer for any band instrument (treble or bass clef), four practice steps (Listen, Tap with the Music, Tap Along, Play with Microphone), key change, new rhythms
- `worksheet.html` + `worksheet.js` — 2. Worksheets: 10 paper-style exercises, each a continuous line of 10 measures (quarters, halves, triplets, sixteenths, syncopation); students type the count under every note in the Standard or Eastman system (rests in parentheses, like (3)); wrong counts are highlighted on the note; answer key and printing
- `scales.html` + `scales.js` — 3. Major Scales: all 12 major scales for every wind band instrument (flute through tuba, treble or bass clef), within a comfortable written range for each; Octave scales (tonic to tonic through whole octaves) or Full range, in sixteenth notes, with playback at concert pitch
- `celebrate.js` — fireworks popup for perfect scores
- `print.js` — printing; inside embedded previews that block printing it saves a print-ready file instead
- `strategies.html` — Sight-Reading Tips
- `styles.css` — shared styles (colors at the top under `:root`)

Microphone mode needs the page served over HTTPS (GitHub Pages is). Once Pages is on, the site is live at `https://dmeraz1.github.io/hello-world/sightline/`.
