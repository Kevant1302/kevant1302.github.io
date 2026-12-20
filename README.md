# kevant1302.github.io

Source for **[kevant1302.github.io](https://kevant1302.github.io)**, the personal portfolio of Kevant Patel, under the Kevlops brand.

Plain HTML and CSS with a small script for the API console. No framework, no build step, no trackers.

## Structure

```
index.html           The site (styles and script are inline)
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
