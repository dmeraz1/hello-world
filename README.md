# Sightline

Free sight-reading practice for band students and directors. Plain HTML, CSS, and JavaScript with no build step.

Live at **https://dmeraz1.github.io/hello-world/** once GitHub Pages publishes the `main` branch.

## Pages

- `index.html`: welcome page with the cartoon band-classroom banner, an overview of each section, and "How Sightline was built"
- `exercises.html` + `app.js`: **1. Sight-Reading Exercises.** A disappearing-measure trainer for any band instrument (treble or bass clef). Four practice steps: Listen, Tap with the Music, Tap Along, and Play with Microphone (scores timing and notes). Also key changes and new rhythms.
- `worksheet.html` + `worksheet.js`: **2. Worksheets.** 10 paper-style exercises, each a continuous line of 10 measures (quarters, halves, triplets, sixteenths, syncopation). Students type the count under every note in the Standard or Eastman system, with rests in parentheses like (3). Includes self-check, answer key, and printing.
- `scales.html` + `scales.js`: **3. Major Scales.** All 12 major scales for 13 wind band instruments, as octave scales or full range, in a comfortable written range for each, with playback at concert pitch.
- `strategies.html`: Sight-Reading Tips
- `styles.css`: shared styles (colors at the top under `:root`)
- `celebrate.js`: fireworks popup for perfect scores
- `print.js`: printing (inside embedded previews that block printing, it saves a print-ready file instead)
- `images/`: the "then and now" picture of how Sightline developed

## Publishing with GitHub Pages

1. On GitHub, go to **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select `main` and the `/ (root)` folder, then **Save**.
4. After a minute or two the site is live at `https://dmeraz1.github.io/hello-world/`.

The microphone needs a secure (https) page, which GitHub Pages provides.

## Viewing locally

Open `index.html` in a browser. The microphone only works when the site is served over https or from `localhost`.
