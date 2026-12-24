export const MAX_EMAIL_LENGTH = 254;
const EMAIL = /^[^\s@<>"(),:;[\]\\]{1,64}@(?:[^\s@<>"(),:;[\]\\.]+\.)+[^\s@<>"(),:;[\]\\.]{2,}$/;
const TIMEOUT_MS = 15000;

export const MESSAGES = {
  empty: 'Enter your email address.',
  invalid: 'Enter an address like name@example.com.',
  long: `Use an address with at most ${MAX_EMAIL_LENGTH} characters.`,
  offline: 'No connection. Check your internet and try again.',
  failed: 'Your address was not saved. Try again, or write to support@anywherecomment.app.',
  success: 'You are on the list. We will write to you about the release.',
};

export const normalizeEmail = (value) => value.trim().toLowerCase();

/** Returns 'empty', 'long' or 'invalid', or null when the address can be sent. */
export function emailProblem(email) {
  if (!email) return 'empty';
  if (email.length > MAX_EMAIL_LENGTH) return 'long';
  return EMAIL.test(email) && !email.includes('..') ? null : 'invalid';
}

/** The exact body the waiting list accepts: two fields, nothing else. */
export const waitlistBody = (email) => ({
  fields: { email: { stringValue: email }, source: { stringValue: 'website' } },
});

/** Checks and sends one address. Returns the name of the message to show. */
export async function joinWaitlist({ value, trap = '', endpoint, send = fetch }) {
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
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(waitlistBody(email)),
      credentials: 'omit',
      signal: controller.signal,
    });
    return response.ok ? 'success' : 'failed';
  } catch {
    // Without our own time limit, fetch throws only when there is no connection.
    return controller.signal.aborted ? 'failed' : 'offline';
  } finally {
    clearTimeout(timer);
  }
}

/** Connects one form on the page. */
export function startWaitlist(form, send) {
  const input = form.elements.namedItem('email');
  const trap = form.elements.namedItem('leave_empty');
  const button = form.querySelector('button');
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
    if (form.dataset.outcome) show('');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    input.readOnly = true;
    button.textContent = 'Joining…';
    const outcome = await joinWaitlist({ value: input.value, trap: trap.value, endpoint: form.dataset.endpoint, send });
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
