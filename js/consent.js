const STORAGE_KEY = 'statistics-choice';
const CHOICES = ['allowed', 'refused'];

/** Reads the remembered choice. Private windows can block storage, which counts as no choice. */
export function readChoice(storage) {
  try {
    const choice = storage.getItem(STORAGE_KEY);
    return CHOICES.includes(choice) ? choice : null;
  } catch {
    return null;
  }
}

function saveChoice(storage, choice) {
  try {
    storage.setItem(STORAGE_KEY, choice);
  } catch {
    // Storage is blocked: the choice holds for this page, and the question returns on the next one.
  }
}

const COOKIE_SECONDS = 425 * 24 * 60 * 60; // 14 months, as the privacy policy says.

/** Loads Google Analytics. Called only after the visitor pressed Allow. */
export function loadAnalytics(page, id) {
  const view = page.defaultView;
  view[`ga-disable-${id}`] = false;
  if (view.gtag) return;
  view.dataLayer = view.dataLayer ?? [];
  view.gtag = function gtag() {
    view.dataLayer.push(arguments); // gtag.js reads the arguments object itself, not an array.
  };
  view.gtag('js', new Date());
  view.gtag('config', id, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: COOKIE_SECONDS,
    cookie_update: false,
  });
  const script = page.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  page.head.append(script);
}

/** Stops counting at once and removes the cookies that Google Analytics set. */
export function stopAnalytics(page, id) {
  page.defaultView[`ga-disable-${id}`] = true;
  const names = page.cookie.split('; ').map((pair) => pair.split('=')[0]).filter((name) => name.startsWith('_ga'));
  const { hostname } = page.location;
  names.forEach((name) => {
    page.cookie = `${name}=; max-age=0; path=/`;
    page.cookie = `${name}=; max-age=0; path=/; domain=.${hostname}`;
  });
}

/** Shows the question once, remembers the answer, and lets the footer link reopen it. */
export function startConsent(page, storage = safeStorage(page)) {
  const bar = page.querySelector('[data-consent]');
  if (!bar) return;
  const id = bar.dataset.analyticsId;
  const opener = page.querySelector('[data-consent-open]');
  const view = page.defaultView;
  const choice = readChoice(storage);
  let isReopened = false;

  if (choice === 'allowed') loadAnalytics(page, id);
  bar.hidden = choice !== null;
  opener.hidden = false;

  opener.addEventListener('click', () => {
    isReopened = true;
    bar.hidden = false;
    bar.focus();
  });
  bar.addEventListener('click', (event) => {
    const picked = event.target.closest('[data-consent-choice]')?.dataset.consentChoice;
    if (!picked) return;
    saveChoice(storage, picked);
    if (picked === 'allowed') loadAnalytics(page, id);
    else stopAnalytics(page, id);
    bar.hidden = true;
    // Back to where the visitor was: the footer link, or the start of the page on a first visit.
    (isReopened ? opener : page.querySelector('main')).focus({ preventScroll: true });
  });

  // Another tab may have said no, also while this page waited in the browser's back list.
  const followChoice = () => {
    if (view.gtag && readChoice(storage) === 'refused') stopAnalytics(page, id);
  };
  view.addEventListener('storage', followChoice);
  view.addEventListener('pageshow', followChoice);
}

function safeStorage(page) {
  try {
    return page.defaultView.localStorage;
  } catch {
    return null;
  }
}
