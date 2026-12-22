# UniSeek

Explore **116 universities across 24 countries and territories** in the project's historical QS 2021 ranking data. Search all six lists, compare scores within a subject, and bookmark schools in your browser.

![UniSeek ranking list, location and subject filters, and the illustrated campus header](images/preview.webp)

## Explore

- Search by institution or location. Press `/` to focus the search box. If a school appears only in another top 50, it shows up under **In other rankings**.
- Choose a subject, location, or rank range. Select a table heading again to reverse the order. The rank and movement columns always show the original ranking and its change from 2020.
- Open a university to see the five recorded scores, switch between subject rankings, locate its campus, or copy a link to the profile.
- Compare up to three universities from the same list. Each metric highlights its highest score, including ties. Changing subjects clears the comparison.
- Switch between **List** and **Map** while keeping filters and comparison selections. At world scale, select an overlapping marker to choose from nearby universities.
- Save universities on this device. Export the filtered rows of the active ranking as CSV, in the current sort order.

## Run locally

Use Node.js 20 or later. The app needs no build, application server, API key, or runtime npm installation.

```sh
git clone https://github.com/josezhz/uniseek.git
cd uniseek
npm start
```

Open [127.0.0.1:8000](http://127.0.0.1:8000/). Any static HTTP server works. ES modules and data requests need HTTP instead of opening the HTML from disk.

Example links on the local server:

- [Engineering and technology in Singapore](http://127.0.0.1:8000/html/chart.html?subject=engineering_and_technology&country=Singapore)
- [European universities in the overall top 25](http://127.0.0.1:8000/html/map.html?region=europe&max=25)
- [Compare the top three universities](http://127.0.0.1:8000/?compare=1,2,3&open=compare)

## Data and privacy

The source files are `json/qs_2021_with_latlng.json` and `json/countries_info.json`. Each of six lists contains 50 entries: overall, arts and humanities, engineering and technology, life sciences and medicine, natural sciences, and social sciences and management. Names link records across lists. In this snapshot, each published 2021 rank identifies one school within a list.

All scores use the recorded values on a 0–100 scale. UniSeek does not recalculate the overall score. A positive change means a school rose in rank from 2020 to 2021. Consult [QS](https://www.topuniversities.com/) for current rankings and methodology.

Saved names and the theme preference live in browser storage. With storage disabled, bookmarks work until the current page is closed or reloaded. Copying a profile or comparison link shares only the subject and selected ranks. The world overview, markers, and ranking data are bundled locally. Zooming in requests street tiles from OpenStreetMap. If unavailable, the overview and campus coordinates remain usable.

## Tests

```sh
npm ci
npm test
npx playwright install chromium --only-shell
npm run test:e2e
```

The data suite covers numeric sorting, filters, ties, movement, cross-subject search, URL validation, bookmarks, and CSV escaping. The browser suite checks desktop and phone layouts, navigation, dialog focus, storage failures, shared links, downloads, failed data requests, and map interactions with street tiles blocked.

On Linux, Playwright may need `npx playwright install-deps chromium`. To use an existing compatible Chromium executable, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

## Structure and hosting

- `index.html` and `html/chart.html` open the rankings. `html/map.html` opens the map.
- `js/app.js` handles events and URL state. `js/layout.js`, `js/results.js` and `js/dialogs.js` render the controls and views.
- `js/catalog.js` links schools across subjects. `js/utilities.js` loads, filters, sorts, and exports records.
- `js/map.js` loads Leaflet only on the map route. `json/world.json` contains simplified land and border geometries for the overview.
- `css/` defines the responsive layouts, themes, and map styles.

Serve the repository root with a static host such as GitHub Pages. Asset paths resolve relative to the app, including under the `/uniseek/` subpath. When publishing an incompatible update to the frontend, bump the `v=atlas-1` release tag in the three HTML files and their module imports together. This prevents browsers from mixing cached scripts or styles from different deployments. The existing [Pages site](https://josezhz.github.io/uniseek/) follows its configured publishing branch.

## Credits

- Original project and data preparation: Jose Zhang Haozhe. [QS World University Rankings 2021](https://www.topuniversities.com/university-rankings/world-university-rankings/2021); coordinates from the project's original geocoding work.
- Map: [Leaflet 1.9.4](vendor/leaflet/LICENSE), [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), and [Natural Earth](https://www.naturalearthdata.com/) via [world-atlas](https://github.com/topojson/world-atlas) ([license](json/world.LICENSE)). The overview uses 110m land and borders rounded to two decimals, split at the date line.
- [DM Sans](vendor/dm-sans/LICENSE) and [Newsreader Italic](vendor/newsreader/LICENSE) via [Fontsource](https://fontsource.org/), SIL Open Font License. Newsreader is subset to the lowercase display lettering.
- [flag-icons](https://github.com/lipis/flag-icons) ([license](vendor/flags/LICENSE)) and [university marks and credits](images/marks/README.md).
- Original campus illustration created for UniSeek with OpenAI image generation. Legacy assets: [LOGO.com](https://logo.com/) and [Flaticon](https://www.flaticon.com/).
