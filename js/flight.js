// The paper plane's flight off the screen. The route is the one drawn by hand: a gentle rise,
// a flat stretch, then a steep climb out of the top right. The plane grows as it comes closer.

import { planeFaces } from './plane.js?v=bf009a4b';

/** How many times its first size the plane reaches. */
export const GROWTH = 10;
export const FLIGHT_MS = 1900;
const LATE_MS = 200;
const SVG = 'http://www.w3.org/2000/svg';

// Where the folded plane's middle is in the feather's box, and its size as a part of the box's width.
const REST = { x: 0.6, y: 0.39, size: 0.36 };
const REST_HEADING = -45; // The folded plane in the field points up and to the right.
const FLAT_ROLL = -180; // Flat, as on paper.
const AIR_ROLL = -145; // In the air it shows a wing and its body.
const AIR_PITCH = 18;
const LIFT_OFF = 0.3; // The part of the flight in which it turns from flat into the air.
// How far it leans to the side, by the part of the flight: one way while the route levels out, the other into the climb.
const BANKS = [[0, 0], [0.4, -16], [0.72, -4], [1, 14]];

// The drawn line, from its start (0, 0) to its end (1, 1): how far across, how far up.
const ROUTE = [[0, 0], [0.1, 0.115], [0.27, 0.2], [0.475, 0.247], [0.59, 0.29], [0.736, 0.39], [0.852, 0.558], [0.91, 0.7], [0.968, 0.865], [1, 1]];
const SPAN_PARTS = 12;

/** A smooth line through the points, as many short straight parts. */
function smooth(points) {
  const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  const line = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let part = 0; part < SPAN_PARTS; part += 1) {
      const t = part / SPAN_PARTS;
      line.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
    }
  }
  return [...line, points.at(-1)];
}
const LINE = smooth(ROUTE);

/** Where the line is after `distance`, and which way it heads there, in degrees. */
function along(line, lengths, distance) {
  let i = 1;
  while (i < line.length - 1 && lengths[i] < distance) i += 1;
  const [from, to] = [line[i - 1], line[i]];
  const part = (distance - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
  return {
    x: from[0] + (to[0] - from[0]) * part,
    y: from[1] + (to[1] - from[1]) * part,
    heading: (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI,
  };
}

function bankAt(progress) {
  const next = BANKS.findIndex(([at]) => at >= progress);
  if (next <= 0) return BANKS[0][1];
  const [[fromAt, from], [toAt, to]] = [BANKS[next - 1], BANKS[next]];
  return from + (to - from) * ((progress - fromAt) / (toAt - fromAt));
}

/**
 * The plane at one moment of the flight, `progress` from 0 to 1. `from` is where its middle starts
 * on the window, `size` the pixels from its middle to its nose there, and `width` the window's width.
 * Gives where it is, its size, and how it is turned, as planeFaces takes them.
 */
export function flightPose({ from, size, width }, progress) {
  const across = Math.max(width * 0.97 - from.x, width * 0.35);
  const up = from.y + size * GROWTH * 1.3; // Far enough above the top edge to hide the plane at full size.
  const line = LINE.map(([u, v]) => [u * across, 0 - v * up]);
  const lengths = line.reduce((all, p, i) => [...all, i ? all[i - 1] + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0], []);
  const done = progress ** 2; // Slow at first, then faster and faster.
  const { x, y, heading } = along(line, lengths, done * lengths.at(-1));
  const lifted = Math.min(1, progress / LIFT_OFF);
  const eased = lifted * lifted * (3 - 2 * lifted);
  return {
    x: from.x + x,
    y: from.y + y,
    size: size * (1 + (GROWTH - 1) * done ** 1.3),
    heading: REST_HEADING + (heading - REST_HEADING) * eased,
    roll: FLAT_ROLL + (AIR_ROLL - FLAT_ROLL) * eased + bankAt(progress),
    pitch: AIR_PITCH * eased,
  };
}

/** Draws the plane into `sky` as it is in `pose`. */
function draw(sky, doc, pose) {
  planeFaces(pose).forEach((face, i) => {
    if (!sky.children[i]) sky.append(doc.createElementNS(SVG, 'polygon'));
    const shape = sky.children[i];
    shape.setAttribute('points', face.points.map(([x, y]) => `${(pose.x + x).toFixed(1)},${(pose.y + y).toFixed(1)}`).join(' '));
    shape.setAttribute('fill', face.fill);
    shape.setAttribute('stroke', face.fill); // Closes the hairline between two faces.
  });
}

/** Puts the plane on the window where the feather's `box` is, and lets it fly. Returns its drawing. */
export function launchPlane(win, box) {
  const doc = win.document;
  const sky = doc.createElementNS(SVG, 'svg');
  sky.setAttribute('class', 'quill-flight');
  sky.setAttribute('aria-hidden', 'true');
  const start = { from: { x: box.left + box.width * REST.x, y: box.top + box.height * REST.y }, size: box.width * REST.size, width: win.innerWidth };
  draw(sky, doc, flightPose(start, 0));
  doc.body.append(sky);
  win.setTimeout(() => sky.remove(), FLIGHT_MS + LATE_MS); // A hidden tab draws no frames. The plane still has to go.

  const began = win.performance.now();
  const step = (now) => {
    const progress = Math.min(1, Math.max(0, (now - began) / FLIGHT_MS));
    draw(sky, doc, flightPose(start, progress));
    if (progress < 1) win.requestAnimationFrame(step);
    else sky.remove();
  };
  win.requestAnimationFrame(step);
  return sky;
}
