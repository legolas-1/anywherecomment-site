// The feather in the waiting-list field. It folds into a paper plane when an address is sent,
// flies off the screen once the address is saved, and shakes when something is wrong.
import { launchPlane } from './flight.js?v=bf009a4b';

const lerp = (from, to, t) => from + (to - from) * t;
const between = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** An outline as curves. A step of three points is a curve, a step of one point is a straight line. */
function outline(start, steps) {
  const points = [start];
  let at = start;
  for (const step of steps) {
    const curve = step.length === 3 ? step : [between(at, step[0], 1 / 3), between(at, step[0], 2 / 3), step[0]];
    points.push(...curve);
    at = curve[2];
  }
  return points;
}

// Both outlines have nine curves and start at the tip, so each point of the feather has its place on the plane.
// The feather is the one in lib/logo.mjs, with its small round nib written as a curve.
const FEATHER = outline([77, 17], [
  [[52, 19], [33, 34], [29, 60]],
  [[23, 80]],
  [[21.9, 83.3], [26.9, 84.9], [28, 81.6]],
  [[33, 66.6]],
  [[54, 69.6], [65, 60.6], [69, 50.6]],
  [[59, 51.6]],
  [[67, 47.6], [72, 42.6], [74, 35.6]],
  [[65, 36.6]],
  [[72, 31.6], [76, 25.6], [77, 17]],
]);
const NOSE = [80, 19];
const LEFT_WING = [16, 41];
const MIDDLE = [45, 54];
const LOW_WING = [58, 83];
const PLANE = outline(NOSE, [
  [LEFT_WING], [MIDDLE], [MIDDLE], [MIDDLE], [LOW_WING],
  [between(LOW_WING, NOSE, 0.25)], [between(LOW_WING, NOSE, 0.5)], [between(LOW_WING, NOSE, 0.75)], [NOSE],
]);
const VEIN = [[33, 66], [38, 52], [47, 41], [60, 32]];
const CREASE = outline(MIDDLE, [[[74, 25]]]);

const PLANE_EDGE = 3; // Width of the outline that rounds the plane's corners.
const FOLD_MS = 420;
const UNFOLD_MS = 240;
const TAKE_OFF_MS = 380; // The plane pulls back and starts to climb before the form makes way for the thanks.
const LATE_MS = 120;

const rounded = (value) => Math.round(value * 100) / 100;
const point = ([x, y]) => `${rounded(x)} ${rounded(y)}`;
const mix = (from, to, t) => from.map((p, i) => between(p, to[i], t));
const settle = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; // Goes a little past the end and comes back.

function pathOf(points, isClosed) {
  let d = `M${point(points[0])}`;
  for (let i = 1; i < points.length; i += 3) d += `C${point(points[i])} ${point(points[i + 1])} ${point(points[i + 2])}`;
  return isClosed ? `${d}Z` : d;
}

/** The drawing at one moment of the fold: 0 is the feather, 1 is the paper plane. */
export function quillPaths(fold) {
  return {
    shape: pathOf(mix(FEATHER, PLANE, fold), true),
    line: pathOf(mix(VEIN, CREASE, fold), false),
    edge: rounded(Math.max(0, fold) * PLANE_EDGE),
  };
}

const NO_QUILL = { send: async () => {}, flyAway: async () => {}, wrong: () => {}, rest: () => {} };

/** Connects the feather of one form. Without a feather it returns one that does nothing. */
export function startQuill(el, win = globalThis) {
  if (!el) return NO_QUILL;
  const [shape, line] = el.querySelectorAll('path');
  const form = el.closest('form');
  const isCalm = () => win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((resolve) => win.setTimeout(resolve, ms));
  let fold = 0;
  let run = 0;

  const draw = (value) => {
    const paths = quillPaths(value);
    fold = value;
    shape.setAttribute('d', paths.shape);
    shape.setAttribute('stroke-width', String(paths.edge));
    line.setAttribute('d', paths.line);
  };

  const foldTo = (target, ms) => new Promise((resolve) => {
    const mine = ++run;
    const finish = () => {
      if (mine === run) draw(target);
      resolve();
    };
    if (isCalm()) return finish();
    const from = fold;
    const began = win.performance.now();
    const step = (now) => {
      if (mine !== run) return;
      const t = Math.min(1, (now - began) / ms);
      draw(lerp(from, target, settle(t)));
      if (t < 1) win.requestAnimationFrame(step);
      else resolve();
    };
    win.requestAnimationFrame(step);
    win.setTimeout(finish, ms + LATE_MS); // A hidden tab draws no frames. The fold still has to end.
  });

  /** The plane leaves the form. It flies on the window itself, so nothing can cut it off. */
  const flyAway = async () => {
    run += 1;
    draw(1);
    const box = el.getBoundingClientRect();
    el.dataset.state = 'gone';
    if (isCalm()) return;
    try {
      launchPlane(win, box);
    } catch {
      return; // The flight is only for show. The form goes on without it.
    }
    await wait(TAKE_OFF_MS);
  };

  return {
    send() {
      el.dataset.state = 'sending';
      form.classList.remove('is-wrong'); // Or the shake of an earlier try would stay in place of the waiting motion.
      return foldTo(1, FOLD_MS);
    },
    flyAway,
    wrong() {
      el.dataset.state = 'wrong';
      form.classList.remove('is-wrong');
      void form.offsetWidth; // Lets the shake play again on a second wrong try.
      form.classList.add('is-wrong');
      foldTo(0, UNFOLD_MS);
    },
    rest() {
      delete el.dataset.state;
      form.classList.remove('is-wrong');
      foldTo(0, UNFOLD_MS);
    },
  };
}
