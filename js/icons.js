// Inline stroke icons share a 24-unit grid and inherit the current theme.
const paths = {
  search: '<circle cx="10.7" cy="10.7" r="7.3"/><path d="m16.2 16.2 4.7 4.7"/>',
  globe: '<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M3 12h18M5 6.5q7 3 14 0M5 17.5q7-3 14 0"/>',
  ranks: '<path d="M4 20V11h5v9m0 0V4h6v16m0 0v-6h5v6M2 20h20"/>',
  compass: '<circle cx="12" cy="12" r="9.5"/><path d="m16.4 7.6-2.8 6-6 2.8 2.8-6z"/>',
  location: '<path d="M19.5 10c0 5-7.5 11.5-7.5 11.5S4.5 15 4.5 10a7.5 7.5 0 1 1 15 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  map: '<path d="m2 5 6-2.5 8 3L22 3v16l-6 2.5-8-3L2 21zm6-2.5v16m8-13v16"/>',
  list: '<path d="M8.5 5.5H21m-12.5 6.5H21M8.5 18.5H21M3 5.5h.6M3 12h.6M3 18.5h.6"/>',
  bookmark: '<path d="M5.25 4.75a2 2 0 0 1 2-2h9.5a2 2 0 0 1 2 2V21L12 16.8 5.25 21Z"/>',
  compare: '<path d="M9 6H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h5m6-14h5a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-5M12 2v20"/>',
  moon: '<path d="M20.7 13.4A9 9 0 0 1 10.6 3.3a9 9 0 1 0 10.1 10.1Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  filter: '<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4"/>',
  check: '<path d="m4.5 12 5 5 10-10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  rise: '<path d="M12 20V4m-6 6 6-6 6 6"/>',
  forward: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  share: '<path d="m10 14 4-4m-6 1-3.5 3.5a4 4 0 0 0 5.7 5.7L14 16.5M10 7.5l3.8-3.7a4 4 0 0 1 5.7 5.7L16 13"/>',
  sort: '<path d="M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4"/>',
  info: '<circle cx="12" cy="12" r="9.25"/><path d="M12 11v5m0-9v.25" stroke-width="2.2"/>',
  cap: '<path d="m1.5 9 10.5-5 10.5 5L12 14 1.5 9Zm4.5 3v5q6 4.5 12 0v-5m4.5-3v7"/>',
  fit: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
};

export function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" width="20" height="20"
    stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

export function laurels() {
  const sprig = `<path d="M15 29Q1 23 6 9" stroke="currentColor" stroke-width="1.2" fill="none"/>
    <path d="M6 13Q4 7 10 4q.3 5-4 9m-1 4Q0 15 2 9q4 3 3 8m0 1q-1-5 5-7 0 4-5 7m1.5 5Q0 22 0 16q5 1 6.5 7m1 0q-3-5 2-8 2 4-2 8m4 5q-6 2-9-5 5 0 9 5m1-1q-6-2-3.5-7 4 2 3.5 7"/>`;
  return `<svg class="laurels" aria-hidden="true" viewBox="0 0 42 33" fill="currentColor">${sprig}<g transform="translate(42) scale(-1 1)">${sprig}</g></svg>`;
}
