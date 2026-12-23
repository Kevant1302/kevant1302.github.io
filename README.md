# kevlops.com

Source for **[kevlops.com](https://www.kevlops.com)**, the personal portfolio of Kevant Patel, under the Kevlops brand.

Plain HTML, CSS and JavaScript. No framework, no build step, no trackers.

## Things to try

- **API:** `curl https://www.kevlops.com/api/index.json` lists the endpoints (`kevant`, `delta`, `stack`, `projects`, `contact`). Docs: https://www.kevlops.com/api/
- **Terminal:** type `help` in the console on the homepage.
- **Secret Δ mode:** type `delta` anywhere outside the terminal, or tap **Enter Δ mode** in the “There’s more beneath the surface” section. `Esc` or **Leave Δ mode** to exit.
- **Day/night:** the site turns dark after sunset in Calgary. Use the sun/moon button to choose, or `theme auto` to follow Calgary again.

## Structure

```
index.html           The site (styles inline)
assets/js/kevlops.js Console, terminal, secret delta mode, day/night theme
api/                 Static JSON API and its docs page (also powers the homepage console)
404.html             Not-found page
favicon.svg, *.png   Icons
assets/brand/        Logo files (SVG) from the Kevlops design system
assets/social/       Link preview image
fonts/               Self-hosted WOFF2 fonts and their licences
robots.txt, sitemap.xml
.nojekyll            Tells GitHub Pages to serve files as-is
```

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Paths start with `/`, so open the site through a server, not by double-clicking the file.

## Brand

| Token | Hex |
|---|---|
| Charcoal | `#1C272C` |
| Mint | `#8FD0C9` |
| Deep Teal | `#0B6168` |
| Ivory | `#F4F4EF` |
| Larch | `#C9A227` |

Type: Sora SemiBold (headlines), IBM Plex Sans (body), JetBrains Mono (code).

## Licences

- Code: MIT.
- Fonts: SIL Open Font License 1.1 (see `fonts/`).
- The Kevlops name, delta symbol and logos are not covered by the MIT licence. Please don't reuse them.
