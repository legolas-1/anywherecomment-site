import { windowAt } from './placement.js?v=0ecb71f6';
import { createTour, sleep } from './tour.js?v=0ecb71f6';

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
 * The three windows of the sample Mac, all open at once: which one is in front, and the tour that pins a comment on each.
 * `pen` is the pointer of the demo: moveTo(spot), open(), write(text), save() and rest().
 */
export function startScreens(root, pen) {
  const scenes = [...root.querySelectorAll('[data-scene]')];
  const windows = scenes.map((scene) => scene.querySelector('[data-window]'));
  const toggle = root.querySelector('[data-part="toggle"]');
  const target = root.querySelector('[data-part="target"]');
  let current = 0;
  let front = scenes.length;
  let isPlaying = false;
  let resumeTimer = 0;

  /** Brings a window to the front. The others keep their order behind it. */
  const show = (next) => {
    if (next === current) return;
    scenes[current].classList.remove('is-current');
    scenes[next].classList.add('is-current');
    front += 1;
    scenes[next].style.zIndex = String(front);
    current = next;
  };

  /** Brings the window under a spot to the front, or the Finder for the bare desktop. The menu bar belongs to the app in front. */
  const showAt = (spot) => {
    const { left, top, width, height } = target.getBoundingClientRect();
    const point = { x: left + spot.x * width, y: top + spot.y * height };
    if (point.y <= scenes[current].querySelector('.menu-bar').getBoundingClientRect().bottom) return;
    const boxes = windows.map((el, index) => {
      const box = el.getBoundingClientRect();
      return { left: box.left, top: box.top, right: box.right, bottom: box.bottom, order: Number(scenes[index].style.zIndex) };
    });
    show(Math.max(0, windowAt(point, boxes)));
  };

  const play = async (index, signal) => {
    const scene = scenes[index];
    isPlaying = true;
    root.classList.add('is-touring');
    show(index); // The visitor may have brought another window to the front.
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
    root.classList.remove('has-saved', 'has-started', 'is-yours');
    setPaused(!tour.isHeldBy('person'));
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
      if (entries.at(-1).intersectionRatio >= VISIBLE_SHARE) {
        root.classList.add('is-seen');
        tour.release('offscreen');
      } else tour.hold('offscreen');
    },
    { threshold: [0, VISIBLE_SHARE] },
  ).observe(root);

  scenes.forEach((scene, index) => { scene.style.zIndex = String(index === current ? scenes.length : index); });
  setPaused(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return {
    scene: () => scenes[current],
    showAt,
    isPlaying: () => isPlaying,
    /** The visitor pinned something, so the screen stays until they press Play. */
    stay: () => setPaused(true),
  };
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
