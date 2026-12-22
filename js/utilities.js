export const SUBJECTS = {
  overall: 'Overall rankings',
  arts_and_humanities: 'Arts & Humanities',
  engineering_and_technology: 'Engineering & Technology',
  life_sciences_and_medicine: 'Life Sciences & Medicine',
  natural_sciences: 'Natural Sciences',
  social_sciences_and_management: 'Social Sciences & Management',
};

export const REGIONS = {
  asia: 'Asia', europe: 'Europe', latin_america: 'Latin America',
  north_america: 'North America', oceania: 'Oceania',
};

export const METRICS = [
  ['Score', 'Overall score'], ['Academic', 'Academic reputation'],
  ['Employer', 'Employer reputation'], ['Citations', 'Citations'], ['H', 'H-index'],
];

export const SORT_METRICS = {
  score: 'Score', academic: 'Academic', employer: 'Employer', citations: 'Citations', hindex: 'H',
};

export const DEFAULT_FILTERS = Object.freeze({
  subject: 'overall', country: '', region: '', min: 1, max: 50,
  q: '', sort: 'rank', reverse: false, saved: false,
});

export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export function rankOf(value) {
  const rank = Number.parseInt(String(value).replace(/^=/, ''), 10);
  return Number.isFinite(rank) ? rank : Infinity;
}

export function metricValue(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function formatScore(value) {
  const number = metricValue(value);
  return number === null ? '—' : number.toFixed(1);
}

export function readFilters(search = '') {
  const params = new URLSearchParams(search);
  const rank = key => {
    const value = Number(params.get(key));
    return Number.isInteger(value) && value >= 1 && value <= 50 ? value : DEFAULT_FILTERS[key];
  };
  return {
    subject: Object.hasOwn(SUBJECTS, params.get('subject')) ? params.get('subject') : 'overall',
    country: params.get('country') || '',
    region: Object.hasOwn(REGIONS, params.get('region')) ? params.get('region') : '',
    min: rank('min'), max: rank('max'), q: (params.get('q') || '').slice(0, 200),
    sort: ['rank', 'name', 'change', ...Object.keys(SORT_METRICS)].includes(params.get('sort')) ? params.get('sort') : 'rank',
    reverse: params.get('reverse') === '1',
    saved: params.get('saved') === '1',
  };
}

export function filterQuery(filters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== DEFAULT_FILTERS[key]) params.set(key, value === true ? '1' : String(value));
  }
  return params.toString() ? `?${params}` : '';
}

export function normalize(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();
}

export function matches(uni, query) {
  return normalize(uni.Institution).includes(query) || normalize(uni.Location).includes(query);
}

export function rankChange(uni) {
  const change = rankOf(uni['2020']) - rankOf(uni['2021']);
  return Number.isFinite(change) ? change : null;
}

export function filterUniversities(data, filters, regions, saved = new Set()) {
  const query = normalize(filters.q);
  const result = (data[filters.subject] || []).filter(uni => {
    const rank = rankOf(uni['2021']);
    return rank >= filters.min && rank <= filters.max
      && (!filters.country || uni.Location === filters.country)
      && (!filters.region || regions[uni.Location] === filters.region)
      && (!query || matches(uni, query))
      && (!filters.saved || saved.has(uni.Institution));
  });
  const sortMetric = SORT_METRICS[filters.sort];
  const direction = filters.reverse ? -1 : 1;
  return result.sort((a, b) => {
    if (filters.sort === 'name') return direction * a.Institution.localeCompare(b.Institution);
    if (sortMetric || filters.sort === 'change') {
      const left = sortMetric ? metricValue(a[sortMetric]) : rankChange(a);
      const right = sortMetric ? metricValue(b[sortMetric]) : rankChange(b);
      if (left === null && right !== null) return 1;
      if (right === null && left !== null) return -1;
      if (left !== right) return direction * (right - left);
    }
    const rankOrder = rankOf(a['2021']) - rankOf(b['2021']);
    return (filters.sort === 'rank' ? direction * rankOrder : rankOrder) || a.Institution.localeCompare(b.Institution);
  });
}

let dataRequest;
export function loadData() {
  if (!dataRequest) {
    dataRequest = Promise.all(['qs_2021_with_latlng', 'countries_info'].map(async name => {
      const response = await fetch(new URL(`../json/${name}.json`, import.meta.url));
      if (!response.ok) throw new Error(`Could not load ${name}`);
      return response.json();
    })).then(([rankings, countries]) => ({ rankings, countries })).catch(error => {
      dataRequest = undefined;
      throw error;
    });
  }
  return dataRequest;
}

export function readSaved(storage) {
  try {
    const values = JSON.parse(storage.getItem('uniseek:saved') || '[]');
    return new Set(Array.isArray(values) ? values.filter(value => typeof value === 'string') : []);
  } catch { return new Set(); }
}

export function toCSV(universities, subject) {
  const cell = value => {
    let text = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const rows = [['Year', 'Subject', 'Rank', 'University', 'Country', ...METRICS.map(([, label]) => label)],
    ...universities.map(uni => [2021, SUBJECTS[subject], uni['2021'], uni.Institution, uni.Location, ...METRICS.map(([key]) => uni[key])])];
  return rows.map(row => row.map(cell).join(',')).join('\r\n');
}
