import { escapeHTML as esc, SUBJECTS, REGIONS } from './utilities.js?v=atlas-1';
import { icon } from './icons.js?v=atlas-1';

export const urlFor = path => new URL('../' + path, import.meta.url).href;
export const routes = { chart: urlFor('html/chart.html'), map: urlFor('html/map.html') };
export const $ = selector => document.querySelector(selector);
export const sortLabels = {
  rank: 'World rank', name: 'University name', score: 'Overall score',
  academic: 'Academic reputation', employer: 'Employer reputation',
  citations: 'Citations', hindex: 'H-index', change: 'Rank change',
};

export function options(map) {
  return Object.entries(map).map(([key, value]) =>
    `<option value="${esc(key)}">${esc(value)}</option>`).join('');
}

function dropdown(id, label, symbol, contents) {
  return `<label class="control" for="${id}">
    ${icon(symbol)}<span class="sr-only">${label}</span><span class="choice" aria-hidden="true"></span>${icon('down')}
    <select id="${id}" aria-label="${label}">${contents}</select>
  </label>`;
}

const brand = `<a class="brand" href="${urlFor('')}" aria-label="UniSeek home">
  <img src="${urlFor('images/uniseek.svg')}" width="36" height="36" alt="">UniSeek</a>`;

export function shell(isMap) {
  return `
    <header class="masthead">
      <div class="wrap top">
        ${brand}
        <nav class="main-nav" aria-label="Main">
          <a class="discover" href="${urlFor('')}" data-action="discover">${icon('compass')}Discover</a>
          <button data-action="open-compare">${icon('compare')}Compare<span class="badge" id="comparison-count" hidden></span></button>
          <a class="header-saved" data-action="saved" href="${routes.chart}?saved=1">${icon('bookmark')}Saved<span class="badge" id="saved-count">0</span></a>
        </nav>
        <div class="header-actions">
          <button class="about" data-action="about" aria-label="About the data">${icon('info')}<span>About the data</span></button>
          <button class="square theme" data-action="theme" aria-label="Toggle dark mode">${icon('moon')}${icon('sun')}</button>
        </div>
      </div>
    </header>
    <main id="main">
      <section class="hero" aria-labelledby="hero-title">
        <div class="art"></div>
        <div class="wrap">
          <h1 id="hero-title">Find your <em>university</em></h1>
          <p id="intro">Explore world university rankings by subject and location.</p>
          <label class="search">
            ${icon('search')}
            <input id="university-search" type="search" autocomplete="off" maxlength="200"
              aria-label="Search universities or countries" placeholder="Search universities or countries…" aria-keyshortcuts="/" disabled>
            <kbd aria-hidden="true">/</kbd>
          </label>
        </div>
      </section>
      <section class="wrap results-panel" id="results" aria-busy="true" aria-labelledby="results-heading">
        <div class="line">
          <div class="heading">
            <h2 id="results-heading">University rankings</h2>
            <span class="edition">QS 2021</span>
          </div>
          <div class="switch" role="group" aria-label="Results view">
            <a href="${routes.chart}" data-view="chart" ${!isMap ? 'aria-current="page"' : ''}>${icon('list')} List</a>
            <a href="${routes.map}" data-view="map" ${isMap ? 'aria-current="page"' : ''}>${icon('map')} Map</a>
          </div>
        </div>
        <div id="controls" hidden></div>
        <p id="status" aria-live="polite" class="sr-only"></p>
        <div id="results-body"><p class="initial">Loading rankings…</p></div>
        <div id="other-results" hidden></div>
        <div class="results-end" hidden>
          <span id="result-count"></span><a href="#main">Back to top ${icon('rise')}</a>
        </div>
      </section>
    </main>
    <footer class="wrap">
      ${brand}
      <p>© Jose Zhang Haozhe · QS 2021 data</p>
      <button data-action="about">About UniSeek</button>
      <a href="https://github.com/josezhz/uniseek">GitHub ↗</a>
    </footer>
    <div id="compare-tray" hidden></div>
    <dialog aria-labelledby="dialog-title" id="dialog"><div class="dialog-inner"></div></dialog>
    <div role="status" id="toast" hidden></div>`;
}

export function controls(codes) {
  const countries = Object.fromEntries(Object.keys(codes).sort().map(name => [name, name]));
  return `
    <button class="filter-toggle control" aria-expanded="false" aria-controls="filter-form">
      ${icon('filter')} Filters<span id="filter-count"></span>
    </button>
    <div class="toolbar">
      <form id="filter-form" novalidate>
        ${dropdown('select-subject', 'Subject ranking', 'cap', options({ ...SUBJECTS, overall: 'Overall' }))}
        ${dropdown('location', 'Country or region', 'globe', `
          <option value="">All locations</option>
          <optgroup label="Regions">${options(REGIONS)}</optgroup>
          <optgroup label="Countries & territories">${options(countries)}</optgroup>`)}
        <div class="rank-option">
          <button type="button" class="control" id="rank-toggle" aria-expanded="false" aria-controls="rank-menu">
            ${icon('ranks')} <span>Rank range</span> ${icon('down')}
          </button>
          <div class="rank-menu" id="rank-menu" hidden>
            <h3>World rank</h3>
            <div class="ranges">${[10, 25, 50].map(n => `<button type="button" data-action="rank" data-max="${n}">Top ${n}</button>`).join('')}</div>
            <div class="bounds">
              <label>From<input id="select-rank-s" type="number" min="1" max="50" required aria-describedby="rank-error"></label>
              <label>To<input id="select-rank-e" type="number" min="1" max="50" required aria-describedby="rank-error"></label>
            </div>
            <p id="rank-error" role="alert" hidden>Enter a range from 1 to 50, starting with the lower rank.</p>
            <div class="rank-actions"><button type="button" data-action="rank" data-max="50">Reset</button>
              <button class="primary" type="submit">Apply range</button></div>
          </div>
        </div>
        <button type="button" class="reset" data-action="reset" hidden>Reset filters</button>
        <button class="primary mobile-apply" type="button" data-action="collapse">Show results</button>
      </form>
      <div class="sort-group">
        ${dropdown('sort', 'Sort by', 'sort', options(sortLabels))}
        <button class="square export" data-action="export" title="Download results as CSV" aria-label="Download results as CSV">${icon('download')}</button>
      </div>
    </div>`;
}
