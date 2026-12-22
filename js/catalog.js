import { SUBJECTS, filterUniversities, rankOf, matches, normalize } from './utilities.js?v=atlas-1';

// Keep one identity per school, with a separate score record for each ranking.
export function buildCatalog(rankings) {
  const catalog = new Map();
  for (const subject of Object.keys(SUBJECTS)) {
    for (const row of rankings[subject]) {
      const { Institution: name } = row;
      if (!catalog.has(name)) catalog.set(name, { name, entries: new Map() });
      catalog.get(name).entries.set(subject, row);
    }
  }
  return catalog;
}

export function findAcrossSubjects(catalog, filters, regions, saved) {
  const q = normalize(filters.q);
  if (!q && !filters.saved) return [];
  const results = [];
  for (const school of catalog.values()) {
    if (school.entries.has(filters.subject) || (filters.saved && !saved.has(school.name))) continue;
    const subject = [...school.entries.keys()].find(key => {
      const row = school.entries.get(key);
      return (!filters.region || filters.region === regions[row.Location])
        && (!filters.country || row.Location === filters.country)
        && matches(row, q) && rankOf(row[2021]) >= filters.min && rankOf(row[2021]) <= filters.max;
    });
    if (subject) results.push({ subject, row: school.entries.get(subject) });
  }
  return results.sort((a, b) => a.row.Institution.localeCompare(b.row.Institution));
}

export function resultsFor(rankings, catalog, filters, regions, saved) {
  return {
    rows: filterUniversities(rankings, filters, regions, saved),
    others: findAcrossSubjects(catalog, filters, regions, saved),
  };
}

// The URL stores published ranks within one fixed 2021 subject, never user input as markup.
export function readComparison(search, ranking) {
  const values = new URLSearchParams(search).get('compare')?.split(',') ?? [];
  const byRank = new Map(ranking.map(row => [String(row[2021]), row]));
  return new Set([...new Set(values)].filter(rank => byRank.has(rank)).slice(0, 3).map(rank => byRank.get(rank)));
}
