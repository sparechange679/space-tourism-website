# Frontend Mentor - Space tourism website solution

This is a solution to
the [Space tourism website challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/space-tourism-multipage-website-gRWj1URZ3).
Frontend Mentor challenges help you improve your coding skills by building realistic projects.

## Table of contents

- [Overview](#overview)
    - [The challenge](#the-challenge)
    - [Screenshot](#screenshot)
    - [Links](#links)
    - [Running locally](#running-locally)
- [My process](#my-process)
    - [Built with](#built-with)
    - [What I learned](#what-i-learned)
    - [Continued development](#continued-development)
    - [Useful resources](#useful-resources)
    - [AI Collaboration](#ai-collaboration)
- [Author](#author)
- [Acknowledgments](#acknowledgments)

## Overview

### The challenge

Users should be able to:

- View the optimal layout for each of the website's pages depending on their device's screen size
- See hover states for all interactive elements on the page
- View each page and be able to toggle between the tabs to see new information

### Screenshot

![](screenshot.png)

### Links

- Solution URL: [Source code](https://github.com/sparechange679/space-tourism-website.git)
- Live Site URL: [Live preview](https://space-tourism-website-bks.netlify.app/)

### Running locally

No build step or dependencies to install — it's a static site. Serve the folder with any static file server
(recommended, so the ES-module 3D planet and history routing behave exactly as in production):

```bash
python3 -m http.server 4173
# then open http://localhost:4173
```

Opening `index.html` directly from disk also works for all pages and tab switching; only the optional Three.js 3D planet
needs to be served over http(s) with an internet connection (ES modules are blocked from `file://`, and Three.js loads
from a CDN — the classic planet view remains as the fallback).

Project structure:

```
index.html                  Home
destination-*.html          Moon / Mars / Europa / Titan
crew-*.html                 Commander / Mission Specialist / Pilot / Flight Engineer
technology-*.html           Launch vehicle / Spaceport / Space capsule
css/styles.css              All styles (design tokens, responsive breakpoints, motion)
js/data.js                  Page data (mirrors data.json; works from file:// without fetch)
js/main.js                  Starfield, drawer nav, transitions, tab-swap engine, tilt, planet drag
js/planet3d.js              True-3D planet (Three.js, lazily imported)
data.json                   Original Frontend Mentor data file
assets/                     Official artwork (responsive backgrounds, planets, crew, technology)
```

## My process

### Built with

- Semantic HTML5 markup — all 12 pages are real standalone documents with correct content, so the site works with
  JavaScript disabled or from `file://`
- CSS custom properties, Flexbox and CSS Grid
- Responsive layouts at desktop (1440px), tablet (768px) and mobile (375px) breakpoints, using the supplied
  per-breakpoint background artwork
- Vanilla JavaScript — a progressive-enhancement "swap engine" intercepts the tab/dot/number links, crossfades the
  panel, preloads neighboring images and keeps the URL in sync with `history.pushState`/`popstate` (deep-linking and
  the back button restore the right destination/crew/technology)
- [Three.js](https://threejs.org/) (via CDN, dynamically imported on demand) for the optional true-3D planet and its
  procedurally painted surface textures
- Google Fonts: Bellefair, Barlow Condensed and Barlow
- Verified with headless Chromium (Puppeteer): interaction tests for tabs, keyboard (`←`/`→`, `1`–`4`), swipe, the
  mobile drawer, the warp transition and the 3D toggle, plus screenshots at all three breakpoints

Extras beyond the brief, all behind `prefers-reduced-motion` and touch/pointer checks:

- An animated canvas starfield (twinkling layers with pointer parallax and shooting stars) on every page; clicking
  **Explore** triggers a warp burst before traveling to the destinations page
- The classic planet artwork can be dragged to tilt in 3D with inertia while its shading terminator follows the drag; a
  **View in 3D** toggle swaps in a real lit Three.js sphere you can spin and zoom (choice remembered in `localStorage`,
  graceful fallback to the image if WebGL is unavailable)
- 3D pointer tilt with a moving glare on crew and technology photos, crew auto-tour that stops the moment you interact,
  page-transition veil, cursor glow, and a focus-trapped mobile drawer

### What I learned

The biggest lesson was progressive enhancement for a "multipage" challenge: writing every tab target as a real page
(`destination-mars.html`, `crew-pilot.html`, …) means the no-JS experience is complete, and JavaScript only has to make
the same links feel instant — no framework, duplicated routing logic or fetch needed if the data ships with the page:

```js
// js/main.js — swap in place, but keep the URL honest for back/forward + sharing
history.pushState({idx}, "", cfg.files[idx]);
window.addEventListener("popstate", () => {
    const idx = cfg.files.indexOf(location.pathname.split("/").pop());
    if (idx >= 0) goTo(idx, {push: false, manual: false});
});
```

Because the supplied planet artwork is a flat circular illustration, it can't be wrapped onto a sphere without
distortion — so the 3D view paints its own seamless equirectangular textures (lunar maria and craters, Martian polar
cap, Europa's cracked ice, Titan's haze bands) and draws every blotch three times (at `-W`, `0`, `+W`) so the texture
seem to disappearing:

```js
[-W, 0, W].forEach((off) => {
    const g = ctx.createRadialGradient(x + off, y, 0, x + off, y, r);
    // …soft radial blotch…
});
```

Loading Three.js with a dynamic `import()` only when the visitor asks for the 3D view keeps the classic pages instant
and fully usable offline, with the CDN import map isolating the one external dependency.

### Continued development

- Generate the 3D surface textures from real planetary imagery instead of procedural painting, and add an atmosphere
  shader for Titan
- Add a booking-style "mission picker" flow from the destination stats (choosing a destination preselects a crew and
  launch vehicle)
- Lazy-load the tablet/mobile background art with `image-set()`/`<picture>` media queries to cut mobile payload
- Add e2e checks (Playwright) to CI for the swap engine, keyboard navigation and drawer focus trap

### Useful resources

- [Frontend Mentor — Space tourism multipage website](https://www.frontendmentor.io/challenges/space-tourism-multipage-website-gRWj1URZ3) -
  the challenge brief, design assets and `data.json` this solution is built from.
- [Three.js manual](https://threejs.org/manual/) - particularly the sections on loading textures and handling
  `colorSpace`, which the procedural planet textures rely on.
- [MDN: Using the History API](https://developer.mozilla.org/en-US/docs/Web/API/History_API/Using_the_History_API) -
  `pushState`/`popstate` patterns behind the deep-linkable tab swapping.
- [web.dev: prefers-reduced-motion](https://web.dev/articles/prefers-reduced-motion) - gating the starfield warp, tilt
  and autoplay behind the user's motion preference.

### AI Collaboration

This solution was built with an AI coding agent (Muse, running in OpenCode). I directed the goal — complete the
challenge, maximize interactivity, add a 3D element where possible, and rewrite the README from the provided template —
and the agent:

- inspected the starter files and the `preview-video.mp4` prototype (extracting still frames with ffmpeg, since the
  model cannot ingest video directly) to match the intended layouts, hover halos and transitions;
- generated the 12 pages from `data.json`, wrote the shared CSS/JS and the Three.js planet module, and rebuilt the
  README from the template;
- verified the result with headless Chromium/Puppeteer — automated clicks, keyboard and drag tests, console-error
  checks, and screenshots at 1440px, 768px and 375px — and iterated on the visuals (planet shading, crew overflow,
  tablet/mobile fit, WebGL fallback) from those captures.

All design decisions, content and final review remain mine; the `data.json` content and artwork are the official
Frontend Mentor assets.

## Author

- Website - [Blessings Kishindo Sabuni](https://space-tourism-website-bks.netlify.app/)
- Frontend Mentor - [@sparechange679](https://www.frontendmentor.io/profile/sparechange679)

## Acknowledgments

- Frontend Mentor for the challenge, design files and starter data.
- The prototype walkthrough video that showed the intended page transitions and hover states.
- Three.js and the open-source JavaScript ecosystem for the 3D planet.
