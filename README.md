![Weather by MALZ OFFICIAL](assets/banner.svg)

# Weather

Find local weather and a seven-day forecast with Open-Meteo.

[Open live demo](https://malzofficially-png.github.io/malz-weather/) · [Mobile screenshot](https://malzofficially-png.github.io/malz-weather/screenshots/mobile.png) · [Build status](https://github.com/malzofficially-png/malz-weather/actions)

![Desktop screenshot from Chrome](https://malzofficially-png.github.io/malz-weather/screenshots/desktop.png)

## Features

- Switch between Celsius and Fahrenheit for current and daily readings without another request. The browser remembers your choice. Missing measurements appear as a dash.
- Enter a city and select Search.
- The first match opens automatically.
- Switch between light and dark themes. The browser remembers your choice.
- Use the same tool on a phone, tablet or desktop.

## Tech stack

HTML, CSS and JavaScript with Open-Meteo geocoding and forecast APIs. No build step is required.

## Installation

```sh
git clone https://github.com/malzofficially-png/malz-weather.git
cd malz-weather
python3 -m http.server 8000
```

Open [localhost](http://localhost:8000/) in a modern browser.

## Usage

Enter a city and select Search. The first match opens automatically. Choose another match for a more precise region. Open-Meteo receives the query and coordinates when you search. The test uses controlled responses for a reproducible forecast and missing-city case. Live weather needs an internet connection.

## Folder structure

| Path | Purpose |
| --- | --- |
| `index.html` | Accessible markup, search and social metadata |
| `css/` | Color themes, motion and responsive layout |
| `js/` | Interactions and application logic |
| `assets/` | Original SVG artwork, icon and banner |
| `tests/` | Node.js unit tests and Playwright browser checks |
| `.github/workflows/` | Tests and GitHub Pages deployment |
| `screenshots/` | Generated during deployment by headless Chrome |

## Tests and deployment

Run the unit tests with `node --test tests/*.test.cjs`. They use only Node.js.

Install Node.js 22 and Google Chrome. From the project root, run

```sh
npm install --no-save --ignore-scripts playwright-core@1.55.0
CHROME=$(command -v google-chrome) node tests/browser.cjs
```

Set `CHROME` to the local browser executable if it is installed elsewhere. The workflow checks four viewport widths and both themes. On a successful push to `main`, it deploys the app and screenshots to GitHub Pages with the source set to GitHub Actions.

## License and author

[MIT](LICENSE) · [MALZ OFFICIAL](https://github.com/malzofficially-png).
