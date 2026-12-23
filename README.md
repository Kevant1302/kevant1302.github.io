<p align="center">
  <a href="https://www.kevlops.com">
    <img src="assets/social/og-image.png" alt="Kevlops: I build the part of the app you don't see. Kevant Patel, backend engineering for AI-integrated applications, Calgary." width="100%">
  </a>
</p>

<p align="center">
  <a href="https://www.kevlops.com"><img alt="Website" src="https://img.shields.io/badge/live-kevlops.com-0B6168?style=flat-square"></a>
  <a href="https://www.kevlops.com/api/"><img alt="API docs" src="https://img.shields.io/badge/API-docs-8FD0C9?style=flat-square&labelColor=1C272C"></a>
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-1C272C?style=flat-square">
  <img alt="Hosted on GitHub Pages" src="https://img.shields.io/badge/hosted-GitHub%20Pages-1C272C?style=flat-square&logo=github">
  <a href="LICENSE"><img alt="Code licence: MIT" src="https://img.shields.io/badge/code-MIT-56656B?style=flat-square"></a>
</p>

# Kevlops

The personal portfolio of **Kevant Patel**, a software developer in Calgary focused on backend engineering for AI-integrated applications.

It's hand-written HTML, CSS and JavaScript with no framework, no build step and no trackers, served by GitHub Pages at **[www.kevlops.com](https://www.kevlops.com)**. Underneath the portfolio there's a working terminal, a public JSON API, a theme that follows Calgary's sunset, a hidden mountain range, and five project case studies with demos you can actually use.

**Kevlops** = *Kev* + *develops*. The **Δ** is the symbol for change; its three equal sides are the strongest shape in engineering, and with a snowcap it's the mountains west of Calgary.

---

## Features

| | Feature | How to use it |
|---|---|---|
| `~$` | **Interactive terminal** | The console in the hero is a real shell session. Type `help`, `projects`, `curl stack.json`, `date` or `theme dark`. ↑ ↓ for history, Tab to complete, Ctrl+L to clear. Phones get quick-command buttons. |
| `{ }` | **Static JSON API** | Public endpoints under [`/api/`](https://www.kevlops.com/api/), the same files the terminal reads. Try `curl https://www.kevlops.com/api/projects.json`. |
| `Δ` | **Secret Δ mode** | Type `delta` anywhere outside the terminal and form fields, tap the **Δ** button in the header (phones and tablets too), tap **Enter Δ mode** in the *There's more beneath the surface* section, or run `delta-mode`. Leave with Esc, the **Leave Δ mode** button, or by typing it again. |
| `▤` | **Work, with systems views** | Every project on the homepage has a diagram of how it works, with a play button, and a technology filter (Python, JavaScript, Azure, AI). |
| `→` | **Interactive case studies** | [TrueCare](https://www.kevlops.com/projects/truecare/) (blue-green release console, role-to-portal routing), [BeyondClassroom](https://www.kevlops.com/projects/beyondclassroom/) (step-through matching pipeline), [Oceanarium](https://www.kevlops.com/projects/oceanarium/) (booking-to-guide simulator), [Expense Splitter](https://www.kevlops.com/projects/expense-splitter/) (working calculator) and [Ourly](https://www.kevlops.com/projects/ourly/) (shift-board preview). Sample data is labelled as sample data. Terminal: `open truecare`. |
| `☾` | **Calgary day and night** | The site turns dark after sunset and light after sunrise **in Calgary**, wherever the visitor is. Override with the sun/moon button; `theme auto` follows Calgary again. |

<p align="center">
  <img src="docs/delta-mode.png" alt="Secret Δ mode: a three-layer snowcapped mountain range in the day theme and the night theme" width="100%">
</p>

## API

Read-only JSON, no key needed, callable from any site (GitHub Pages sends `Access-Control-Allow-Origin: *`).

| Endpoint | Returns | Shape |
|---|---|---|
| [`/api/index.json`](https://www.kevlops.com/api/index.json) | List of endpoints | object |
| [`/api/kevant.json`](https://www.kevlops.com/api/kevant.json) | Who I am and what I'm looking for | object |
| [`/api/projects.json`](https://www.kevlops.com/api/projects.json) | Projects with type, dates, summary, stack and case-study link | array |
| [`/api/stack.json`](https://www.kevlops.com/api/stack.json) | Tools I reach for first | object |
| [`/api/delta.json`](https://www.kevlops.com/api/delta.json) | Changelog, year by year | object |
| [`/api/contact.json`](https://www.kevlops.com/api/contact.json) | Email, LinkedIn, GitHub, website | object |

```js
const projects = await (await fetch('https://www.kevlops.com/api/projects.json')).json();
console.log(projects.map(p => p.name));
```

Full docs: **[kevlops.com/api](https://www.kevlops.com/api/)**

## How it's built

```
index.html             Homepage, styles inline, plus a tiny head script that picks the theme before first paint
assets/js/kevlops.js   Terminal, Δ mode, theme controls, Work filter and diagrams (no dependencies)
projects/<name>/       Case-study pages: truecare, beyondclassroom, oceanarium, expense-splitter, ourly
assets/css/case.css    Shared styles for the case studies
assets/js/case.js      The case-study demos, each started only if its markup is on the page
assets/js/theme-boot.js  Theme picker loaded in the head of the case-study pages
assets/projects/       Project screenshots as WebP, desktop and phone versions
api/                   Static JSON endpoints and the API docs page
assets/brand/          Logo files from the Kevlops Figma design system
assets/social/         Link-preview image
fonts/                 Self-hosted WOFF2: Sora, IBM Plex Sans (with Greek for Δ), JetBrains Mono
docs/                  README images
404.html · robots.txt · sitemap.xml · CNAME · .nojekyll
```

**Design decisions**

- **One source of truth.** The terminal fetches `/api/*.json`, so updating a JSON file updates both the site and the API.
- **No flash at night.** A ~1 KB inline script computes Calgary's sunrise and sunset with a standard solar-position formula and sets the theme before the page draws.
- **Theme by tokens.** Dark mode only swaps CSS custom properties from the brand palette, so every component follows automatically.
- **Δ mode costs nothing until used.** The SVG landscape is generated on first activation, sized to the real viewport, from a seeded generator so it looks the same on every visit.
- **Demos run in the browser.** The release console, matching pipeline, guide simulator, expense splitter and shift board are plain JavaScript state machines with no backend, so they never go down.
- **Keyboard and touch are equal.** Every feature works with a mouse, a keyboard or a touchscreen; nothing depends on a physical keyboard.

## Quality

Checked on 23 December 2026:

| Check | Result |
|---|---|
| Lighthouse, desktop | 100 Performance · 100 Accessibility · 100 Best Practices · 100 SEO on the homepage and case studies |
| Lighthouse, mobile | 96 to 100 Performance (local test server, no compression) · 100 · 100 · 100 |
| axe, WCAG 2.1 AA | 0 violations on all six pages in light and dark themes, desktop and phone, with demos in use |
| Devices | 1920, 1440, 1024, tablet 768, 600, phones 430, 390 and 360, landscape 844 and 932, with no horizontal overflow |
| Motion | `prefers-reduced-motion` turns off all movement |

## Run locally

```bash
git clone https://github.com/Kevant1302/kevlops.git
cd kevlops
python3 -m http.server 8000
# open http://localhost:8000
```

Use a local server rather than opening the file directly: paths start with `/` and the terminal fetches the JSON files.

## Deploy

Pushes to `main` deploy automatically with GitHub Pages (branch `main`, folder `/`). The custom domain `www.kevlops.com` is set in `CNAME`; DNS is on Cloudflare with HTTPS enforced by GitHub Pages.

## Brand

| Token | Hex | Use |
|---|---|---|
| Midnight | `#121B20` | Code surfaces, night background |
| Charcoal | `#1C272C` | Text, logo tile |
| Mint | `#8FD0C9` | Δ outline, highlights on dark |
| Deep Teal | `#0B6168` | Links and buttons on light |
| Ivory | `#F4F4EF` | Day background |
| Larch | `#C9A227` | Status and focus |

Type: **Sora SemiBold** for headings, **IBM Plex Sans** for body, **JetBrains Mono** for code.

## Licence

- **Code:** [MIT](LICENSE).
- **Fonts:** SIL Open Font License 1.1 (see `fonts/`).
- **Brand:** the Kevlops name, Δ symbol and logo files are not covered by the MIT licence. Please don't reuse them.

## Contact

**Kevant Patel**, Calgary, Alberta
[kevant.patel13@gmail.com](mailto:kevant.patel13@gmail.com) · [LinkedIn](https://www.linkedin.com/in/kevantpatel) · [GitHub](https://github.com/Kevant1302) · [kevlops.com](https://www.kevlops.com)
