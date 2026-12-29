export const COPY_SHOWN_MS = 2000;
export const COPY_MESSAGES = { copied: 'Copied', failed: 'Could not copy. Select the command instead.' };

/** Starts the copy button beside the install command. `box` holds the command, the button and the notice. */
export function startCopy(box, { clipboard = globalThis.navigator?.clipboard, later = setTimeout } = {}) {
  const button = box.querySelector('[data-copy-button]');
  const source = box.querySelector('[data-copy-text]');
  const status = box.querySelector('[role="status"]');
  if (!button || !source || !status) return;
  let shown = 0;

  const show = (outcome) => {
    shown += 1;
    const mine = shown;
    box.dataset.copy = outcome;
    status.textContent = COPY_MESSAGES[outcome];
    later(() => {
      if (mine !== shown) return; // A later press has its own timer.
      delete box.dataset.copy;
      status.textContent = '';
    }, COPY_SHOWN_MS);
  };

  button.addEventListener('click', async () => {
    try {
      if (!clipboard) throw new Error('This browser has no clipboard.');
      await clipboard.writeText(source.textContent);
      show('copied');
    } catch {
      // Refused, or not a secure page: the command can still be selected by hand.
      show('failed');
    }
  });
}
