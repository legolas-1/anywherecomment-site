/** Waits, and rejects as soon as the signal is aborted, so a running tour stops at once. */
export const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, ms);
    signal.addEventListener('abort', stop, { once: true });
  });

/**
 * Plays one screen after the other for as long as nothing holds it back.
 * Several things can hold it at the same time: the mouse, the keyboard, scrolling away, the pause button.
 *   play(index, signal)  acts on one screen
 *   show(index)          brings a screen in
 *   onStop()             cleans up at once when a screen is interrupted
 */
export function createTour({ count, play, show, onStop, holds = [] }) {
  const reasons = new Set(holds);
  let index = 0;
  let controller = null;

  const run = async () => {
    controller = new AbortController();
    const { signal } = controller;
    try {
      while (!signal.aborted) {
        await play(index, signal);
        signal.throwIfAborted();
        index = (index + 1) % count;
        show(index);
      }
    } catch (error) {
      if (!signal.aborted) throw error;
    }
  };

  const stop = () => {
    if (!controller) return;
    controller.abort();
    controller = null;
    onStop();
  };

  const startIfFree = () => {
    if (!reasons.size && !controller) run();
  };

  return {
    start: startIfFree,
    hold(reason) {
      reasons.add(reason);
      stop();
    },
    release(reason) {
      reasons.delete(reason);
      startIfFree();
    },
    isHeldBy: (reason) => reasons.has(reason),
    goTo(next) {
      stop();
      index = next;
      show(index);
      startIfFree();
    },
  };
}
