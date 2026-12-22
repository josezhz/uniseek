// Set the user's chosen colors before the first paint, even on a slow connection.
try {
  if (localStorage.getItem('uniseek:theme') === 'dark') document.documentElement.dataset.theme = 'dark';
} catch { /* Use the default theme when storage is unavailable. */ }
