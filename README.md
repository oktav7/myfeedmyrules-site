# The website

One page that says what the extension does and sends people to the store, with a privacy page and a terms page. No cookies, no trackers, nothing loaded from other servers.

- `site.config.js`: the name, the addresses, the email. Change it there, never in the pages.
- `src/`: the pages. `top.html` is the line at the top of every page, with the brand and the button; it stays in place while the page scrolls. `bottom.html` is the links and the small print at the end of every page. A new page needs a title, a description, a canonical address and `<!--bottom-->`; the build says what is missing. `build.js` fills in the facts and writes `docs/`, which GitHub Pages serves.
- `film/`: the film on the home page, "What did you come for?": 2560 by 1440 in HEVC, 1920 by 1080 in H.264 for browsers without it, 1280 by 720 in H.264 at 1.6 Mbit/s for phones, and the still. Every spoken word stands in the picture, so there is no caption track: an iPhone switched it on by itself and showed the words twice. The film loads only when someone presses play. The build stops at a file over 60 MB, because GitHub Pages allows about 100 GB of traffic a month.
- Build: `~/.bun/bin/bun build.js`. With the link-preview image too: `--images`. `--strict` stops when something is missing or does not match the extension.
- Look at it: `~/.bun/bin/bun serve.js`, then http://127.0.0.1:8791

`/privacy/` is the address in the store listing: it must never move. A push to `main` publishes, so every push needs Ed's go.
