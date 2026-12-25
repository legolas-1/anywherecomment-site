// Runs before the page is drawn, so a picked view never flashes the other one first. view.js does the rest.
try {
  const view = localStorage.getItem('view');
  if (view === 'light' || view === 'dark') document.documentElement.dataset.view = view;
} catch {
  // Storage is blocked: the page follows the Mac.
}
