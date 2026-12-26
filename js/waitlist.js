import { startQuill } from './quill.js?v=0ecb71f6';

export const MAX_EMAIL_LENGTH = 254;
// The first character is a letter or digit, as in sheet/Code.gs.
const EMAIL = /^[\p{L}\p{N}_][^\s@<>"(),:;[\]\\]{0,63}@(?:[^\s@<>"(),:;[\]\\.]+\.)+[^\s@<>"(),:;[\]\\.]{2,}$/u;
const TIMEOUT_MS = 15000;

export const MESSAGES = {
  empty: 'Enter your email address.',
  invalid: 'Enter an address like name@example.com.',
  long: `Use an address with at most ${MAX_EMAIL_LENGTH} characters.`,
  offline: 'No connection. Check your internet and try again.',
  failed: 'Your address was not saved. Try again, or write to support@anywherecomment.app.',
  success: 'You’re on the list. We’ll email you when it’s ready.',
  soon: 'Not out yet. Leave your email and we’ll tell you when it’s ready.', // After a press on a download button.
};

export const normalizeEmail = (value) => value.trim().toLowerCase();

/** Returns 'empty', 'long' or 'invalid', or null when the address can be sent. */
export function emailProblem(email) {
  if (!email) return 'empty';
  if (email.length > MAX_EMAIL_LENGTH) return 'long';
  return EMAIL.test(email) && !email.includes('..') ? null : 'invalid';
}

/** Checks and sends one address. Returns the name of the message to show. */
export async function joinWaitlist({ value, trap = '', endpoint, send = fetch, isOnline = () => navigator.onLine }) {
  const email = normalizeEmail(value);
  const problem = emailProblem(email);
  if (problem) return problem;
  if (trap) return 'success'; // Only a bot fills the hidden field. Nothing is sent.
  if (!endpoint) return 'failed';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await send(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // Google's script takes no other type from a page.
      body: JSON.stringify({ email }),
      credentials: 'omit',
      signal: controller.signal,
    });
    return response.ok && (await response.json()).ok === true ? 'success' : 'failed';
  } catch {
    return isOnline() ? 'failed' : 'offline';
  } finally {
    clearTimeout(timer);
  }
}

/** Connects one form on the page. `quill` is its feather. */
export function startWaitlist(form, send, quill = startQuill(form.querySelector('[data-quill]'))) {
  const input = form.elements.namedItem('email');
  const trap = form.elements.namedItem('leave_empty');
  const button = form.querySelector('button[type="submit"]');
  const message = form.querySelector('[role="status"]');
  const label = button.textContent;

  const show = (outcome) => {
    const needsFix = ['empty', 'invalid', 'long'].includes(outcome);
    form.dataset.outcome = outcome;
    message.textContent = MESSAGES[outcome] ?? '';
    if (needsFix) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    if (outcome && outcome !== 'success') input.focus();
  };

  input.addEventListener('input', () => {
    if (!form.dataset.outcome) return;
    show('');
    quill.rest();
  });

  for (const platform of form.querySelectorAll('[data-platform]')) {
    platform.addEventListener('click', () => show('soon'));
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    input.readOnly = true;
    button.textContent = 'Joining…';
    if (!emailProblem(normalizeEmail(input.value))) quill.send(); // It folds while the address is on its way.
    const outcome = await joinWaitlist({ value: input.value, trap: trap.value, endpoint: form.dataset.endpoint, send });
    if (outcome === 'success') await quill.flyAway();
    else quill.wrong();
    button.disabled = false;
    input.readOnly = false;
    button.textContent = label;
    show(outcome);
    if (outcome === 'success') {
      form.reset();
      message.focus(); // The field that had the focus is gone now.
    }
  });
}
