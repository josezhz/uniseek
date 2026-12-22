import { escapeHTML as esc, SUBJECTS, METRICS, SORT_METRICS, rankChange, formatScore, metricValue } from './utilities.js?v=atlas-1';
import { icon, laurels } from './icons.js?v=atlas-1';
import { urlFor } from './layout.js?v=atlas-1';

const marks = new Map([
  ['Massachusetts Institute of Technology (MIT)', 'mit'],
  ['Harvard University', 'harvard'],
  ['Stanford University', 'stanford'],
  ['ETH Zurich - Swiss Federal Institute of Technology', 'eth'],
  ['University of Oxford', 'oxford'],
  ['University of Cambridge', 'cambridge'],
  ['University of California, Berkeley (UCB)', 'berkeley'],
  ['Georgia Institute of Technology', 'georgia'],
  ['Imperial College London', 'imperial'],
]);
const abbreviations = {
  'ETH Zurich - Swiss Federal Institute of Technology': 'ETH Zurich',
  'KAIST - Korea Advanced Institute of Science & Technology': 'KAIST',
};

export function shortName(row) {
  return abbreviations[row.Institution] ?? row.Institution;
}

export function mark(row) {
  const name = row.Institution;
  const id = marks.get(name);
  if (id) return `<img class="mark mark-${id}" src="${urlFor('images/marks/' + id + '.png')}" alt="">`;
  const initial = name.match(/\(([A-Z]{2,5})\)/)?.[1] ||
    name.replace(/^(The )?University of /, '').split(/[\s-]+/).slice(0, 2).map(word => word[0]).join('');
  return `<span aria-hidden="true" class="mark monogram tone-${name.length % 6}">${esc(initial.toUpperCase())}</span>`;
}

export function locationText(row, codes) {
  return `<span class="place"><img src="${urlFor('vendor/flags/' + codes[row.Location] + '.svg')}" alt="">${esc(row.Location)}</span>`;
}

export function standings(row) {
  const rank = row[2021];
  return `<span class="rank podium-${esc(rank)}">${+rank <= 3 ? laurels() : ''}${esc(rank)}</span>`;
}

export function movement(row) {
  const value = rankChange(row);
  const tip = value == null ? '2020 rank unavailable' :
    `${value === 0 ? 'Unchanged' : (value > 0 ? 'Up ' : 'Down ') + Math.abs(value)} from rank ${row[2020]} in 2020`;
  return `<span class="movement ${value > 0 ? 'up' : value < 0 ? 'fall' : ''}" title="${esc(tip)}">
    <span class="sr-only">${esc(tip)}</span>
    ${value ? icon('rise') : ''}<span aria-hidden="true">${value ? Math.abs(value) : '—'}</span></span>`;
}

export function bar(value) {
  const width = Math.min(100, Math.max(0, metricValue(value) ?? 0));
  return `<span class="bar" aria-hidden="true"><span style="width:${width}%"></span></span>`;
}

export function bookmark(row, saved, subject) {
  const selected = saved.has(row.Institution);
  return `<button class="square save-button" data-action="save" data-rank="${row[2021]}" data-subject="${subject}"
    title="${selected ? 'Remove from saved' : 'Save university'}" aria-pressed="${selected}"
    aria-label="Save ${esc(row.Institution)}">${icon('bookmark')}</button>`;
}

export function checkbox(row, compared) {
  return `<label class="tick">
    <input type="checkbox" class="compare-checkbox" data-rank="${row[2021]}"
      aria-label="Compare ${esc(row.Institution)}" ${compared.has(row) ? 'checked' : ''}>
    ${icon('check')}<span class="small-label">Compare</span></label>`;
}

function scoreCell(row, metric) {
  return `<div class="score-cell"><strong>${formatScore(row[metric])}</strong>${bar(row[metric])}</div>`;
}

export function table(rows, state) {
  const { codes, saved, compared, filters } = state;
  const { sort, subject } = filters;
  const metric = SORT_METRICS[sort] || 'Score';
  const label = METRICS.find(([key]) => key === metric)[1];
  function sortable(text, value) {
    const selected = sort === value;
    const asc = ['rank', 'name'].includes(value) !== filters.reverse;
    return `<th scope="col" ${selected ? 'aria-sort="' + (asc ? 'ascending' : 'descending') + '"' : ''}>
      <button data-action="sort" data-sort="${value}">${text} ${icon(selected ? 'rise' : 'sort', !asc && selected ? 'reverse' : '')}</button></th>`;
  }
  return `<div class="table-shell">
    <table class="ranking-table">
      <caption class="sr-only">QS 2021 · ${esc(SUBJECTS[subject])}. Change shows places gained or lost since 2020.</caption>
      <thead><tr>
        ${sortable('Rank', 'rank')}${sortable('University', 'name')}
        <th scope="col">Location</th>
        ${sortable(label, metric === 'Score' ? 'score' : sort)}
        ${sortable('Change <span class="since">vs 2020</span>', 'change')}
        <th scope="col" class="select-col">Compare</th>
        <th scope="col"><span class="sr-only">Save</span></th>
      </tr></thead>
      <tbody>${rows.map(row => `
        <tr data-rank="${row[2021]}">
          <td>${standings(row)}</td>
          <td><div class="school">
            ${mark(row)}
            <div><button class="university-name" data-action="detail" data-rank="${row[2021]}">${esc(shortName(row))}</button>
            ${locationText(row, codes)}</div>
          </div></td>
          <td>${locationText(row, codes)}</td>
          <td>${scoreCell(row, metric)}</td>
          <td>${movement(row)}</td>
          <td class="select-col">${checkbox(row, compared)}</td>
          <td>${bookmark(row, saved, subject)}</td>
        </tr>`).join('')}</tbody>
    </table>
  </div>`;
}

export function mapCards(rows, { saved, compared, codes, filters }) {
  const metric = SORT_METRICS[filters.sort] || 'Score';
  return rows.map(row => `<article class="map-result" data-rank="${row[2021]}">
    <div class="school">${mark(row)}
      <div><button class="university-name" data-action="locate" data-rank="${row[2021]}">${esc(shortName(row))}</button>
      ${locationText(row, codes)}</div>
      ${bookmark(row, saved, filters.subject)}
    </div>
    <div class="map-meta"><strong>#${row[2021]}</strong><span>${formatScore(row[metric])} / 100</span> ${movement(row)}
      <button class="link" data-action="detail" data-rank="${row[2021]}">Details ${icon('forward')}</button>
      ${checkbox(row, compared)}
    </div>
  </article>`).join('');
}

export function popup(row, codes) {
  return `<div class="map-popup">
    ${mark(row)}<h3>${esc(shortName(row))}</h3>${locationText(row, codes)}
    <p>Rank <b>#${row[2021]}</b> · Score <b>${formatScore(row.Score)}</b></p>
    <button class="primary" data-action="detail" data-rank="${row[2021]}">View scores ${icon('forward')}</button>
  </div>`;
}

export function emptyState(filters, hasSaved) {
  const emptyList = filters.saved && !hasSaved;
  return `<div class="empty-state">${icon(emptyList ? 'bookmark' : 'search')}
    <h3>${emptyList ? 'No saved universities yet' : 'No universities found'}</h3>
    <p>${emptyList ? 'Use the bookmark beside any university to add it here.' :
      'Try a different university, location, or rank range.'}</p>
    <button class="primary" data-action="${emptyList ? 'discover' : 'reset'}">${emptyList ? 'Explore rankings' : 'Reset filters'}</button></div>`;
}

export function otherResults(others, { codes, saved }) {
  return `<h3>In other rankings</h3>
    <p>These universities appear in a different top 50. Select one to see its subject scores.</p>
    <div class="other-grid">${others.map(({ subject, row }) => `
      <article class="school">${mark(row)}
        <div><button class="university-name" data-action="detail" data-subject="${subject}" data-rank="${row[2021]}">${esc(shortName(row))}</button>
          ${locationText(row, codes)}<small>${esc(SUBJECTS[subject])} · #${row[2021]}</small>
        </div>${bookmark(row, saved, subject)}
      </article>`).join('')}</div>`;
}
