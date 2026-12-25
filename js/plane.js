// The paper plane: a folded dart of four flat faces, turned in space and drawn as plain triangles.
// In the plane's own measure x runs to the nose, y along the wings and z up, the nose one unit from the middle.

const CAMERA = 900; // How far away the eye is, in pixels. Closer makes the nose loom more.
const SHADOW = [176, 88, 8];
const ORANGE = [255, 159, 67]; // The logo's orange, as --sample in styles.css.
const SHINE = [255, 196, 128];
const BODY_DIM = 0.72; // The body sits under the wings, so it is darker.

const NOSE = [1, 0, 0];
const RIDGE_LEFT = [-1, -0.06, 0];
const RIDGE_RIGHT = [-1, 0.06, 0];
const KEEL = [-1, 0, -0.36];
const FACES = [
  { kind: 'wing', points: [NOSE, RIDGE_LEFT, [-1, -0.62, 0.1]] },
  { kind: 'wing', points: [NOSE, [-1, 0.62, 0.1], RIDGE_RIGHT] },
  { kind: 'body', points: [NOSE, KEEL, RIDGE_LEFT] },
  { kind: 'body', points: [NOSE, RIDGE_RIGHT, KEEL] },
];

const unit = ([x, y, z]) => { const length = Math.hypot(x, y, z) || 1; return [x / length, y / length, z / length]; };
const LIGHT = unit([-0.35, -0.6, 0.72]); // From the top left, in front of the page.

const turn = (degrees) => { const angle = (degrees * Math.PI) / 180; return [Math.cos(angle), Math.sin(angle)]; };
const rollBy = ([x, y, z], [c, s]) => [x, y * c - z * s, y * s + z * c];
const pitchBy = ([x, y, z], [c, s]) => [x * c - z * s, y, x * s + z * c];
const headBy = ([x, y, z], [c, s]) => [x * c - y * s, x * s + y * c, z];
const blend = (from, to, part) => from.map((value, i) => Math.round(value + (to[i] - value) * part));

/** How bright a face is, from 0 to 1: how squarely the side we see meets the light. */
function brightness([a, b, c]) {
  const [u, v] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]];
  const normal = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const seen = normal[2] < 0 ? normal.map((part) => -part) : normal;
  return 0.2 + 0.62 * Math.max(0, seen[0] * LIGHT[0] + seen[1] * LIGHT[1] + seen[2] * LIGHT[2]);
}

function colour(light) {
  const mixed = light < 0.5 ? blend(SHADOW, ORANGE, light * 2) : blend(ORANGE, SHINE, light * 2 - 1);
  return `rgb(${mixed.join(' ')})`;
}

/**
 * The plane's faces as they look from the front, the farthest first. `size` is the pixels from its
 * middle to its nose. `heading` turns it on the page (0 points right, -90 up), `roll` turns it about
 * its own length (-180 lies flat, seen from below) and `pitch` brings the nose toward the eye.
 * Each face has its three corners, in pixels from the plane's middle, and its fill colour.
 */
export function planeFaces({ size, heading, roll, pitch }) {
  const [rolled, pitched, headed] = [turn(roll), turn(pitch), turn(heading)];
  return FACES.map(({ kind, points }) => {
    const turned = points.map((point) => headBy(pitchBy(rollBy(point, rolled), pitched), headed));
    const light = brightness(turned) * (kind === 'body' ? BODY_DIM : 1);
    return {
      kind,
      depth: (turned[0][2] + turned[1][2] + turned[2][2]) / 3,
      fill: colour(light),
      points: turned.map(([x, y, z]) => { const near = CAMERA / (CAMERA - z * size); return [x * size * near, y * size * near]; }),
    };
  }).sort((a, b) => a.depth - b.depth);
}
