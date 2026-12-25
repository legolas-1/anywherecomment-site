const STORAGE_KEY = 'view'; // early-view.js reads the same one.
const PAGE_COLOURS = { light: '#ffffff', dark: '#141414' };

/** The view the visitor picked, or null while the page follows the Mac. */
export function savedView(storage) {
  try {
    const view = storage.getItem(STORAGE_KEY);
    return Object.keys(PAGE_COLOURS).includes(view) ? view : null;
  } catch {
    return null;
  }
}

function saveView(storage, view) {
  try {
    if (view) storage.setItem(STORAGE_KEY, view);
    else storage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is blocked: the pick holds for this page only.
  }
}

function safeStorage(page) {
  try {
    return page.defaultView.localStorage;
  } catch {
    return null;
  }
}

/** Starts the light and dark switch in the header. */
export function startView(page, storage = safeStorage(page)) {
  const button = page.querySelector('[data-view-switch]');
  if (!button) return;
  const root = page.documentElement;
  const darkMac = page.defaultView.matchMedia('(prefers-color-scheme: dark)');
  const macView = () => (darkMac.matches ? 'dark' : 'light');
  const otherView = () => ((root.dataset.view ?? macView()) === 'dark' ? 'light' : 'dark');

  const show = (picked) => {
    if (picked) root.dataset.view = picked;
    else delete root.dataset.view;
    const label = `Switch to ${otherView()} view`;
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.setAttribute('data-shows', otherView() === 'dark' ? 'moon' : 'sun');
    page.querySelectorAll('[data-theme-color]').forEach((bar) => {
      bar.content = PAGE_COLOURS[picked ?? bar.dataset.themeColor];
    });
  };

  show(savedView(storage));
  button.hidden = false;
  button.addEventListener('click', () => {
    const next = otherView();
    const picked = next === macView() ? null : next;
    saveView(storage, picked);
    show(picked);
  });
  darkMac.addEventListener('change', () => show(root.dataset.view));
  page.defaultView.addEventListener('storage', () => show(savedView(storage)));
}
