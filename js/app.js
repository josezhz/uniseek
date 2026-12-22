import {
  DEFAULT_FILTERS, SUBJECTS, REGIONS, filterQuery, loadData, readFilters, readSaved, toCSV,
  escapeHTML as esc,
} from './utilities.js?v=atlas-1';
import { buildCatalog, resultsFor, readComparison } from './catalog.js?v=atlas-1';
import { controls, shell, $, routes } from './layout.js?v=atlas-1';
import { comparison, profile, about } from './dialogs.js?v=atlas-1';
import { table, mapCards, popup, emptyState, otherResults, mark, shortName } from './results.js?v=atlas-1';
import { createMapView, mapShell } from './map.js?v=atlas-1';
import { icon } from './icons.js?v=atlas-1';

const isMap = document.body.dataset.view === 'map';
const state = { filters: readFilters(location.search), ready: false };
const params = new URLSearchParams(location.search);
const initialAbout = location.hash === '#about';
const app = $('#app');
app.innerHTML = shell(isMap);
const dialog = $('#dialog');
let profileEntry, mapView, toastTimer, rows = [];
let inMemoryOnly = false;

function restoreSaved() {
  try { return readSaved(localStorage); } catch { return new Set(); }
}

function announce(message) {
  clearTimeout(toastTimer);
  const toast = $('#toast');
  (dialog.open ? dialog : app).append(toast);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3400);
}

function rowFor(rank, subject = state.filters.subject) {
  return state.rankings[subject]?.find(row => row[2021] === String(rank));
}

function comparisonQuery() {
  return [...state.compared].map(row => row[2021]).join(',');
}

function query(filters = state.filters) {
  const search = new URLSearchParams(filterQuery(filters));
  if (state.compared.size) search.set('compare', comparisonQuery());
  return search.size ? '?' + search : '';
}

function updateLinks() {
  const suffix = query();
  for (const link of document.querySelectorAll('a[data-view]')) {
    link.href = routes[link.dataset.view] + suffix;
  }
  const base = { ...DEFAULT_FILTERS, subject: state.filters.subject };
  $('.discover').href = routes.chart + query(base);
  $('.header-saved').href = routes.chart + query({ ...base, saved: true });
  history.replaceState(null, '', location.pathname + suffix);
}

function sync() {
  const f = state.filters;
  $('#university-search').value = f.q;
  $('#select-subject').value = f.subject;
  $('#location').value = f.country || f.region;
  $('#sort').value = f.sort;
  for (const select of document.querySelectorAll('.control select')) {
    const choice = select.parentElement.querySelector('.choice');
    choice.textContent = select.selectedOptions[0].textContent;
    select.parentElement.classList.toggle('active', select.value !== '' && !['rank', 'overall'].includes(select.value));
  }
  const range = f.min !== 1 || f.max !== 50;
  $('#rank-toggle span').textContent = !range ? 'Rank range' : f.min === 1 ? 'Top ' + f.max : `Rank ${f.min}–${f.max}`;
  $('#rank-toggle').classList.toggle('active', range);
  $('#select-rank-s').value = f.min;
  $('#select-rank-e').value = f.max;
  for (const button of document.querySelectorAll('.ranges button')) {
    button.setAttribute('aria-pressed', String(f.min === 1 && f.max === Number(button.dataset.max)));
  }
  const count = [range, f.region || f.country, f.subject !== 'overall'].filter(Boolean).length;
  $('#filter-count').textContent = count ? ` (${count})` : '';
  $('.reset').hidden = !(count || f.q || f.sort !== 'rank' || f.reverse);
  $(f.saved ? '.discover' : '.header-saved').removeAttribute('aria-current');
  $(f.saved ? '.header-saved' : '.discover').setAttribute('aria-current', 'page');
  $('#results-heading').textContent = f.saved ? 'Saved universities' : 'University rankings';
  $('#hero-title').innerHTML = f.saved ? 'Your <em>shortlist</em>' : 'Find your <em>university</em>';
  $('#intro').textContent = f.saved ? 'Review saved universities and compare their scores.' :
    'Explore world university rankings by subject and location.';
  const hint = f.saved ? 'Search saved universities' : 'Search universities or countries';
  $('#university-search').placeholder = hint + '…';
  $('#university-search').setAttribute('aria-label', hint);
  document.querySelector('.search').classList.toggle('filled', Boolean(f.q));
}

function render() {
  sync();
  const result = resultsFor(state.rankings, state.catalog, state.filters, state.regions, state.saved);
  rows = result.rows;
  const { others } = result;
  const f = state.filters;
  const count = `${rows.length} ${rows.length === 1 ? 'university' : 'universities'} · ${SUBJECTS[f.subject]}`;
  $('#result-count').textContent = count;
  $('#status').textContent = count + (others.length ? `, ${others.length} in other rankings` : '');
  $('.results-panel').setAttribute('aria-busy', 'false');
  $('.results-end').hidden = !rows.length;
  $('.export').disabled = !rows.length;
  $('.export').title = `Download ${rows.length} results from ${SUBJECTS[f.subject]} (CSV)`;
  const empty = others.length
    ? `<p class="other-hint">No matches in ${esc(SUBJECTS[f.subject])}. See other rankings below.</p>`
    : emptyState(f, state.saved.size > 0);
  if (isMap) {
    $('.map-shell').hidden = !rows.length;
    $('#map-empty').innerHTML = rows.length ? '' : empty;
    $('#map-results').innerHTML = mapCards(rows, state);
    $('#map-results').scrollTop = 0;
    if (rows.length) mapView?.render(rows, row => popup(row, state.codes));
  } else {
    $('#results-body').innerHTML = rows.length ? table(rows, state) : empty;
  }
  $('#other-results').hidden = !others.length;
  $('#other-results').innerHTML = others.length ? otherResults(others, state) : '';
  updateSelection();
}

function updateSelection() {
  const { compared, saved } = state;
  $('#saved-count').textContent = saved.size;
  $('#comparison-count').hidden = !compared.size;
  $('#comparison-count').textContent = compared.size;
  for (const button of document.querySelectorAll('.save-button')) {
    const selected = saved.has(rowFor(button.dataset.rank, button.dataset.subject).Institution);
    button.setAttribute('aria-pressed', String(selected));
    button.title = selected ? 'Remove from saved' : 'Save university';
  }
  for (const input of document.querySelectorAll('.compare-checkbox')) {
    input.checked = compared.has(rowFor(input.dataset.rank));
  }
  const tray = $('#compare-tray');
  tray.hidden = !compared.size;
  document.body.classList.toggle('comparing', compared.size > 0);
  tray.innerHTML = `
    <strong>${compared.size} of 3 selected</strong>
    <div class="tray-list">${[...compared].map(row =>
      `<button data-action="uncompare" data-rank="${row[2021]}" title="Remove ${esc(row.Institution)}"
        aria-label="Remove ${esc(row.Institution)}">${mark(row)}<span>${esc(shortName(row))}</span>${icon('close')}</button>`).join('')}</div>
    <button data-action="clear-compare">Clear</button>
    <button class="primary" data-action="open-compare">${compared.size === 1 ? 'Add another' : 'Compare'} ${icon('forward')}</button>`;
  updateLinks();
}

function toggleCompared(row) {
  const { compared } = state;
  if (compared.has(row)) compared.delete(row);
  else if (compared.size < 3) compared.add(row);
  else announce('Compare up to 3 universities. Remove one to add another.');
  updateSelection();
}

function toggleSaved(row) {
  const { saved } = state;
  if (saved.has(row.Institution)) saved.delete(row.Institution);
  else saved.add(row.Institution);
  try {
    localStorage.setItem('uniseek:saved', JSON.stringify([...saved]));
  } catch { inMemoryOnly = true; }
  if (state.filters.saved) render();
  else updateSelection();
  const text = saved.has(row.Institution) ? 'Saved' : 'Removed from saved';
  announce(inMemoryOnly ? text + ' for this session only. Browser storage is unavailable.' : text + ' · ' + shortName(row));
}

function resetFilters(changes = {}) {
  const subject = changes.subject ?? 'overall';
  if (state.filters.subject !== subject) state.compared.clear();
  state.filters = { ...DEFAULT_FILTERS, ...changes };
  render();
}

function changeSubject(subject) {
  if (state.compared.size && subject !== state.filters.subject) {
    state.compared.clear();
    announce('Comparison cleared for the new subject.');
  }
  state.filters.subject = subject;
  render();
}

function showDialog(kind, content) {
  dialog.querySelector('.dialog-inner').innerHTML = content;
  dialog.dataset.kind = kind;
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector('.close').focus({ preventScroll: true });
  dialog.scrollTop = 0;
}

function showProfile(row, subject = state.filters.subject) {
  profileEntry = { row, subject };
  showDialog('profile', profile(row, subject, state));
}

function showComparison() {
  const previous = dialog.open && dialog.dataset.kind === 'comparison';
  showDialog('comparison', comparison(state));
  if (previous) ($('#add-school') ?? $('.dialog-actions .primary'))?.focus({ preventScroll: true });
}

function shareLink() {
  const url = new URL(routes.chart);
  if (dialog.dataset.kind === 'profile') {
    url.searchParams.set('subject', profileEntry.subject);
    url.searchParams.set('school', profileEntry.row[2021]);
  } else {
    url.searchParams.set('subject', state.filters.subject);
    url.searchParams.set('compare', comparisonQuery());
    url.searchParams.set('open', 'compare');
  }
  return url.href;
}

async function copyLink() {
  const link = shareLink();
  try {
    await navigator.clipboard.writeText(link);
    announce('Link copied');
  } catch {
    let input = $('#share-url');
    if (!input) {
      input = document.createElement('input');
      input.id = 'share-url';
      input.setAttribute('aria-label', 'Copy this link');
      input.readOnly = true;
      $('.dialog-actions').after(input);
    }
    input.value = link;
    input.select();
  }
}

function downloadResults() {
  const blob = new Blob(['\ufeff', toCSV(rows, state.filters.subject)], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `uniseek-2021-${state.filters.subject}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}

function toggleRankMenu(open) {
  $('#rank-menu').hidden = !open;
  $('#rank-toggle').setAttribute('aria-expanded', String(open));
  $('#rank-error').hidden = true;
  if (open) {
    $('#select-rank-s').value = state.filters.min;
    $('#select-rank-e').value = state.filters.max;
  }
}

function applyRange(min, max) {
  if (![min, max].every(n => Number.isInteger(n) && n >= 1 && n <= 50) || min > max) {
    $('#rank-error').hidden = false;
    return;
  }
  Object.assign(state.filters, { min, max });
  toggleRankMenu(false);
  $('#rank-toggle').focus();
  render();
}

function toggleMobileFilters(open) {
  $('.filter-toggle').setAttribute('aria-expanded', String(open));
  $('#filter-form').classList.toggle('open', open);
  if (!open) toggleRankMenu(false);
}

function navigateProfile(toMap) {
  const { row, subject } = profileEntry;
  const dest = new URL(toMap ? routes.map : routes.chart);
  dest.searchParams.set('subject', subject);
  if (toMap) dest.searchParams.set('focus', row[2021]);
  else dest.searchParams.set('q', row.Institution);
  if (subject === state.filters.subject && state.compared.size) dest.searchParams.set('compare', comparisonQuery());
  location.assign(dest);
}

function toggleTheme() {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('.theme').setAttribute('aria-pressed', String(dark));
  try { localStorage.setItem('uniseek:theme', dark ? 'dark' : 'light'); } catch { /* Session only */ }
}

function handleAction(event) {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const { action, rank, subject = state.filters.subject, max, sort } = control.dataset;
  if (action === 'theme') return toggleTheme();
  if (action === 'about') return showDialog('about', about);
  if (action === 'close') return dialog.close();
  if (!state.ready) return;

  const row = rank ? rowFor(rank, subject) : null;
  const f = state.filters;
  switch (action) {
    case 'saved':
    case 'discover':
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (isMap && !inMemoryOnly && control.href) return;
      event.preventDefault();
      resetFilters({ subject: f.subject, saved: action === 'saved' });
      window.scrollTo(0, 0);
      break;
    case 'collapse':
      if (!$('#rank-menu').hidden) {
        applyRange($('#select-rank-s').valueAsNumber, $('#select-rank-e').valueAsNumber);
        if (!$('#rank-error').hidden) return;
      }
      toggleMobileFilters(false);
      $('.filter-toggle').focus();
      break;
    case 'rank': applyRange(1, Number(max)); break;
    case 'reset':
      resetFilters({ saved: f.saved });
      $('#university-search').focus({ preventScroll: true });
      break;
    case 'sort':
      f.reverse = f.sort === sort && !f.reverse;
      f.sort = sort;
      render();
      document.querySelector(`[data-sort="${sort}"]`)?.focus({ preventScroll: true });
      break;
    case 'export': downloadResults(); break;
    case 'save': toggleSaved(row); break;
    case 'detail':
    case 'profile-ranking':
      showProfile(row, subject);
      if (action === 'profile-ranking') $('.profile-ranks [aria-pressed="true"]').focus({ preventScroll: true });
      break;
    case 'show-map': navigateProfile(true); break;
    case 'open-ranking': navigateProfile(false); break;
    case 'copy': copyLink(); break;
    case 'toggle-profile-compare':
      toggleCompared(profileEntry.row);
      showProfile(profileEntry.row);
      $('[data-action="toggle-profile-compare"]').focus({ preventScroll: true });
      break;
    case 'open-compare': showComparison(); break;
    case 'uncompare':
      toggleCompared(row);
      if (dialog.open) showComparison();
      break;
    case 'clear-compare': state.compared.clear(); updateSelection(); break;
    case 'locate':
      if (mapView) mapView.focus(row);
      else showProfile(row);
      break;
    case 'fit': mapView?.fit(); break;
  }
}

function bindControls() {
  $('#university-search').disabled = false;
  $('#university-search').addEventListener('input', event => {
    state.filters.q = event.target.value;
    render();
  });
  $('#select-subject').addEventListener('change', event => changeSubject(event.target.value));
  $('#location').addEventListener('change', event => {
    const value = event.target.value;
    state.filters.country = Object.hasOwn(state.codes, value) ? value : '';
    state.filters.region = Object.hasOwn(REGIONS, value) ? value : '';
    render();
  });
  $('#sort').addEventListener('change', event => {
    state.filters.sort = event.target.value;
    state.filters.reverse = false;
    render();
  });
  $('#rank-toggle').addEventListener('click', () => toggleRankMenu($('#rank-menu').hidden));
  $('#filter-form').addEventListener('submit', event => {
    event.preventDefault();
    applyRange($('#select-rank-s').valueAsNumber, $('#select-rank-e').valueAsNumber);
  });
  $('.filter-toggle').addEventListener('click', () => toggleMobileFilters(!$('#filter-form').classList.contains('open')));
  document.addEventListener('click', event => {
    if (!event.target.closest('.rank-option, .mobile-apply')) toggleRankMenu(false);
  });
  document.addEventListener('change', event => {
    if (event.target.matches('.compare-checkbox')) toggleCompared(rowFor(event.target.dataset.rank));
    if (event.target.id === 'add-school' && event.target.value) {
      toggleCompared(rowFor(event.target.value));
      showComparison();
    }
  });
  document.addEventListener('keydown', event => {
    if (dialog.open) return;
    if (event.key === 'Escape' && !$('#rank-menu').hidden) {
      toggleRankMenu(false);
      $('#rank-toggle').focus();
    } else if (event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !event.target.matches('input, select, textarea')) {
      event.preventDefault();
      $('#university-search').focus();
      $('#university-search').select();
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === 'uniseek:saved' || event.key === null) {
      state.saved = restoreSaved();
      if (state.filters.saved) render();
      else updateSelection();
    }
  });
}

async function boot() {
  $('.results-panel').setAttribute('aria-busy', 'true');
  if (isMap) $('#results-body').innerHTML = mapShell + '<div id="map-empty"></div>';
  let data;
  try {
    data = await loadData();
  } catch {
    $('.results-panel').setAttribute('aria-busy', 'false');
    $('#results-body').innerHTML = `<div class="empty-state" role="alert">
      <h3>Rankings couldn’t load</h3><p>Check your connection and try again.</p>
      <button id="retry-load" class="primary">Try again</button></div>`;
    $('#retry-load').addEventListener('click', boot, { once: true });
    return;
  }
  const { rankings, countries } = data;
  const f = state.filters;
  const codes = countries.country_code[0];
  if (!Object.hasOwn(codes, f.country)) f.country = '';
  if (f.country) f.region = '';
  if (f.min > f.max) [f.min, f.max] = [f.max, f.min];
  Object.assign(state, {
    rankings, codes, regions: countries.region[0], catalog: buildCatalog(rankings),
    saved: restoreSaved(), compared: readComparison(location.search, rankings[f.subject]),
  });
  $('#controls').innerHTML = controls(codes);
  if (isMap) mapView = await createMapView($('#map'), $('#map-status'));
  $('#controls').hidden = false;
  bindControls();
  state.ready = true;
  $('.main-nav button').disabled = false;
  render();
  const school = rowFor(params.get('school'));
  const focus = rowFor(params.get('focus'));
  if (school) showProfile(school);
  else if (params.get('open') === 'compare') showComparison();
  else if (isMap && rows.includes(focus)) mapView?.focus(focus);
  if (initialAbout) showDialog('about', about);
}

$('.main-nav button').disabled = true;
$('.theme').setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'dark'));
app.addEventListener('click', handleAction);
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  $('#toast').hidden = true;
  app.append($('#toast'));
  dialog.querySelector('.dialog-inner').replaceChildren();
});
boot();
