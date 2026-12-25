import { createTour, sleep } from './tour.js?v=4c490b52';

const ARRIVE_MS = 950;
const TRAVEL_MS = 1050;
const READY_MS = 600;
const LETTER_MS = 42;
const READ_MS = 900;
const SAVED_MS = 950;
const LEAVE_MS = 1200;
const RESUME_MS = 1200;
const VISIBLE_SHARE = 0.35;

/**
 * The screens of the sample Mac: which one shows, and the tour that pins a comment on each.
 * `pen` is the pointer of the demo: moveTo(spot), open(), write(text), save() and rest().
 */
export function startScreens(root, pen) {
  const scenes = [...root.querySelectorAll('[data-scene]')];
  const buttons = [...root.querySelectorAll('[data-go]')];
  const toggle = root.querySelector('[data-part="toggle"]');
  const target = root.querySelector('[data-part="target"]');
  let current = 0;
  let isPlaying = false;
  let resumeTimer = 0;

  const show = (next, { fromLeft = false } = {}) => {
    if (next === current) return;
    slide(scenes[current], scenes[next], fromLeft);
    current = next;
    buttons.forEach((button, index) => {
      if (index === next) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  };

  const play = async (index, signal) => {
    const scene = scenes[index];
    isPlaying = true;
    root.classList.add('is-touring');
    clearPins(scene);
    await sleep(ARRIVE_MS, signal);
    pen.moveTo(markedSpot(scene));
    await sleep(TRAVEL_MS, signal);
    pen.open();
    await sleep(READY_MS, signal);
    for (let end = 1; end <= scene.dataset.say.length; end += 1) {
      pen.write(scene.dataset.say.slice(0, end));
      await sleep(LETTER_MS, signal);
    }
    await sleep(READ_MS, signal);
    pen.save();
    await sleep(SAVED_MS, signal);
    pen.rest();
    await sleep(LEAVE_MS, signal);
  };

  const onStop = () => {
    isPlaying = false;
    root.classList.remove('is-touring');
    pen.rest();
  };

  const tour = createTour({ count: scenes.length, play, show, onStop, holds: ['offscreen'] });

  const setPaused = (isPaused) => {
    if (isPaused) tour.hold('person');
    else tour.release('person');
    root.classList.toggle('is-paused', isPaused);
    toggle.setAttribute('aria-label', isPaused ? 'Play' : 'Pause');
  };

  toggle.addEventListener('click', () => {
    pen.rest();
    root.classList.remove('has-saved');
    setPaused(!tour.isHeldBy('person'));
  });
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      setPaused(true);
      if (index === current) return; // Keeps a comment that is being written.
      pen.rest();
      show(index, { fromLeft: index < current });
      tour.goTo(index);
    });
  });
  // The visitor's own pointer takes over while it is on the screen.
  target.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(resumeTimer);
    root.classList.add('is-following');
    tour.hold('mouse');
  });
  root.querySelector('[data-part="screen"]').addEventListener('pointerleave', () => {
    root.classList.remove('is-following');
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => tour.release('mouse'), RESUME_MS);
  });
  target.addEventListener('focus', () => {
    if (target.matches(':focus-visible')) tour.hold('keyboard');
  });
  target.addEventListener('blur', () => tour.release('keyboard'));
  new IntersectionObserver(
    (entries) => {
      if (entries.at(-1).intersectionRatio >= VISIBLE_SHARE) tour.release('offscreen');
      else tour.hold('offscreen');
    },
    { threshold: [0, VISIBLE_SHARE] },
  ).observe(root);

  setPaused(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return {
    scene: () => scenes[current],
    isPlaying: () => isPlaying,
    /** The visitor pinned something, so the screen stays until they press Play. */
    stay: () => setPaused(true),
  };
}

/** Moves one screen out and the next one in, always starting the next one just outside the edge. */
function slide(from, to, fromLeft) {
  to.style.transition = 'none';
  to.classList.toggle('is-past', fromLeft);
  void to.offsetWidth; // Applies the start position before the movement begins.
  to.style.transition = '';
  from.classList.toggle('is-past', !fromLeft);
  from.classList.remove('is-current');
  to.classList.remove('is-past');
  to.classList.add('is-current');
}

const clearPins = (scene) => scene.querySelectorAll('.pin').forEach((pin) => pin.remove());

/** The spot the tour points at: `data-mark` holds a place inside its element, in percent. */
function markedSpot(scene) {
  const mark = scene.querySelector('[data-mark]');
  const [x, y] = mark.dataset.mark.split(' ').map((percent) => Number(percent) / 100);
  const [outer, inner] = [scene.getBoundingClientRect(), mark.getBoundingClientRect()];
  return {
    x: (inner.left - outer.left + inner.width * x) / outer.width,
    y: (inner.top - outer.top + inner.height * y) / outer.height,
  };
}
