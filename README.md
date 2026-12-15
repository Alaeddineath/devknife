<p align="center"><img src="docs/banner.svg" alt="DevKnife" width="100%"></p>

# DevKnife

**Every small developer tool, in one fast, private, offline tab.**

Paste a JWT, some JSON, a timestamp or a cron line into DevKnife and it guesses what it is and opens the right tool. Everything runs in your browser: nothing is uploaded, there is no tracking, and it keeps working with no connection.

## Tools

| Tool | What it does |
| --- | --- |
| **JSON** | Format, minify and sort keys; exact line and column for errors; repair of common mistakes (comments, trailing commas, single quotes); tree view; path queries like `$.releases[1].tag`; convert to YAML or TypeScript interfaces. Big numbers keep every digit. |
| **Text diff** | Line diff with word-level highlights, side by side or as a unified patch; ignore whitespace or case; compare two JSON documents by structure. |
| **JWT** | Decode header and payload with readable claims and expiry; verify HS256/384/512 signatures; sign new tokens. |
| **Encoders** | Base64 (and URL-safe), URL encoding, HTML entities and hex, both ways, plus a URL inspector that lists every part and query parameter. |
| **Timestamps** | Seconds, milliseconds, micro and nanoseconds or any date; ISO, RFC 2822, relative time, ISO week; a live clock and as many time zones as you like. |
| **Cron** | Plain-language description (English, French or Arabic) and the next runs, in local time or UTC. |
| **Hashes** | MD5, SHA-1, SHA-256, SHA-384, SHA-512 and CRC-32 at once, HMAC with a key, and paste a hash to find which one matches. |
| **Generators** | UUID v4 and v7, strong passwords with an entropy meter, hex tokens, and a UUID inspector that reads the version and the time inside v1, v6 and v7. |
| **Regex** | Live matching with highlights, groups and replace, a pattern library, a cheat sheet; runs in a worker so a runaway pattern cannot freeze the page. |
| **Number bases** | Binary, octal, decimal and hex of any size, plus two's complement for 8 to 64 bits. |
| **Text case** | camelCase, PascalCase, snake_case, CONSTANT_CASE, kebab-case, Title Case, slugs and more; sort, dedupe, trim lines; counts. |
| **Colours** | HEX, RGB, HSL and OKLCH; WCAG contrast check with a live preview; a 50 to 900 shade scale. |

## Nice touches

- **Smart paste** on the home page detects 14 kinds of input.
- **Command palette** with <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> or <kbd>/</kbd>.
- **Light and dark themes**, following your system by default.
- **English, French and Arabic**, with a full right-to-left layout.
- **Remembers your inputs** per tool in local storage, with a button to forget them all.
- **Installable** as an app and **works offline** thanks to a service worker.
- **No dependencies, no build step.** Plain HTML, CSS and JavaScript.

## Run it

Open `index.html` in a browser, or serve the folder to get offline mode and installation:

```sh
npm start          # serves the folder on http://localhost:8000
```

It is a static site, so it also works on GitHub Pages: in the repository settings, open **Pages** and publish from the `main` branch.

## Tests

The engines (JSON parser, diff, encoders, JWT, time, cron, hashes, colours, number bases, text case, regex, detection) and the translations are covered by Node's built-in test runner, with no packages to install:

```sh
npm test
```

## Project layout

```
index.html, styles.css    page and design
app.js                    routing, home page, palette, theme and language
tools.js                  the 12 tool screens
ui.js, i18n.js            helpers and translations
lib/                      the engines, usable on their own in Node or the browser
test/                     node:test suites
sw.js, manifest.webmanifest  offline support
```

## Licence

[MIT](LICENSE)
