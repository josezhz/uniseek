import { SUBJECTS, METRICS, escapeHTML as esc, formatScore, metricValue } from './utilities.js?v=atlas-1';
import { mark, shortName, locationText, bar, bookmark, movement } from './results.js?v=atlas-1';
import { icon } from './icons.js?v=atlas-1';
import { options } from './layout.js?v=atlas-1';

export const closeButton = `<button class="square close" data-action="close" aria-label="Close dialog">${icon('close')}</button>`;
function columnName(row) {
  const name = shortName(row);
  const acronym = name.match(/\(([A-Z]{2,5})\)/)?.[1];
  if (!acronym || acronym === 'NTU') return esc(name);
  return `<span class="full-name">${esc(name)}</span><abbr class="short-name" title="${esc(name)}">${acronym}</abbr>`;
}

const share = `<button data-action="copy" class="button">${icon('share')} Copy link</button>`;

export function profile(row, subject, state) {
  const { saved, compared, catalog, codes, filters } = state;
  const school = catalog.get(row.Institution);
  const sameList = subject === filters.subject;
  const selected = compared.has(row);
  const subjects = [...school.entries].map(([key, entry]) =>
    `<button aria-pressed="${key === subject}" data-rank="${entry[2021]}" data-subject="${key}" data-action="profile-ranking">
      <span>${esc(SUBJECTS[key])}</span><b>#${entry[2021]}</b>
    </button>`).join('');
  return `${closeButton}
    <div class="profile-name">${mark(row)}${locationText(row, codes)}</div>
    <h2 id="dialog-title">${esc(row.Institution)}</h2>
    <div class="subject-line">${esc(SUBJECTS[subject])} · QS 2021</div>
    <div class="rank-box">
      <div>World rank<strong>#${row[2021]}</strong></div>
      <div>2020 rank<strong>#${row[2020]}</strong></div>
      <div>Change<strong>${movement(row)}</strong></div>
    </div>
    <div class="metrics">${METRICS.map(([key, label]) => `<div class="metric-row">
      <span>${label}</span>${bar(row[key])}<strong>${formatScore(row[key])}</strong></div>`).join('')}</div>
    <h3>Rankings by subject</h3>
    <div class="profile-ranks">${subjects}</div>
    <div class="dialog-actions">
      ${bookmark(row, saved, subject)}${share}
      <button class="square" data-action="show-map" aria-label="Show on map" title="Show on map">${icon('location')}</button>
      ${sameList ? `<button class="primary" data-action="toggle-profile-compare" aria-pressed="${selected}">
        ${icon(selected ? 'check' : 'compare')} ${selected ? 'In comparison' : 'Compare'}</button>` :
        `<button class="primary" data-action="open-ranking">View ranking ${icon('forward')}</button>`}
    </div>`;
}

export function comparison(state) {
  const { compared, filters, rankings, codes } = state;
  const rows = [...compared];
  const available = Object.fromEntries(rankings[filters.subject].filter(row => !compared.has(row))
    .map(row => [row[2021], '#' + row[2021] + ' · ' + row.Institution]));
  return `${closeButton}<h2 id="dialog-title">Compare universities</h2>
    <p class="subject-line">${esc(SUBJECTS[filters.subject])} · QS 2021</p>
    ${rows.length < 3 ? `<label class="add-school">${icon('plus')}
      <select id="add-school" aria-label="Add a university to compare">
        <option value="">Add a university (${rows.length} of 3)</option>${options(available)}</select>${icon('down')}</label>` : ''}
    ${!rows.length ? `<div class="empty-state">${icon('compare')}<h3>Start a comparison</h3>
      <p>Choose two or three universities from this ranking to compare their scores side by side.</p>
      <button class="button" data-action="close">Browse universities</button></div>` : `
      <div class="comparison-scroll" role="region" aria-label="Side-by-side scores" tabindex="0">
        <table class="comparison-table" style="--columns:${rows.length}">
          <thead><tr><th scope="col">University</th>${rows.map(row => `<th scope="col">
            <button data-action="uncompare" class="square remove" data-rank="${row[2021]}" aria-label="Remove ${esc(row.Institution)}">${icon('close')}</button>
            ${mark(row)}${columnName(row)}${locationText(row, codes)}</th>`).join('')}
          </tr></thead>
          <tbody>
            <tr><th scope="row">World rank</th>${rows.map(row => `<td>#${row[2021]} ${movement(row)}</td>`).join('')}</tr>
            ${METRICS.map(([key, label]) => {
              const max = Math.max(...rows.map(row => metricValue(row[key]) ?? -Infinity));
              return `<tr><th scope="row">${label}</th>${rows.map(row => {
                const best = rows.length > 1 && metricValue(row[key]) === max;
                return `<td class="${best ? 'best' : ''}"><strong>${formatScore(row[key])}</strong>
                  ${best ? '<span class="sr-only">Highest score</span>' : ''}${bar(row[key])}</td>`;
              }).join('')}</tr>`;
            }).join('')}
          </tbody>
        </table>
      </div><p class="note">${rows.length > 1 ? 'The highest score for each measure is highlighted. All scores are out of 100.' :
        'Add a second university to see how their scores compare.'}</p>
      <div class="dialog-actions">${share}<button class="primary" data-action="close">Done</button></div>`}`;
}

export const about = `${closeButton}
  <h2 id="dialog-title">About the data</h2>
  <div class="about-text"><p>UniSeek is an independent explorer by Jose Zhang Haozhe. It uses a historical snapshot of the QS 2021 rankings, with 50 institutions in each of six lists.</p>
  <h3>How to read a ranking</h3>
  <p>Choose Overall or one of five subject areas. Scores use a 0–100 scale. Each list has its own methodology, so compare universities within one list.</p>
  <p>The overall score is the recorded score for that ranking. Academic and employer reputation, citations, and H-index give you four more ways to compare.</p>
  <h3>What changed?</h3>
  <p>An up arrow means the school rose in rank from 2020 to 2021. A dash means its rank stayed the same. Filters and sorting never change the published rank.</p>
  <p>Your bookmarks are stored in this browser. Shared profile and comparison links include only the selected subject and universities.</p>
  <a class="link" href="https://www.topuniversities.com/university-rankings/world-university-rankings/2021" target="_blank" rel="noopener noreferrer">View QS rankings ↗</a></div>`;
