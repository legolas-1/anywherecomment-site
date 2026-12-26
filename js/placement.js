const EDGE = 12;
const COACH_GAP = 48; // The pointer and the space beside it.

/**
 * Where the comment box opens, so its sharp corner stays on the picked spot.
 * When neither side has room, `shift` says how far to slide the box sideways.
 */
export function placePanel({ x, y, panel, stage }) {
  const roomRight = stage.width - EDGE - x;
  const roomLeft = x - EDGE;
  const opensRight = roomRight >= panel.width || roomRight >= roomLeft;
  const missing = Math.max(0, panel.width - (opensRight ? roomRight : roomLeft));
  const roomDown = stage.height - EDGE - y;
  const opensDown = roomDown >= panel.height || roomDown >= y - EDGE;
  return { opensRight, opensDown, shift: opensRight ? 0 - missing : missing };
}

/** The window under a point: the one in front where several overlap, or -1 on the bare desktop. */
export function windowAt({ x, y }, windows) {
  const isUnder = ({ left, top, right, bottom }) => x >= left && x <= right && y >= top && y <= bottom;
  return windows.reduce((found, box, index) => {
    if (!isUnder(box)) return found;
    return found === -1 || box.order > windows[found].order ? index : found;
  }, -1);
}

/** The side of the pointer for its one line of text: the right, unless only the left has room for it. */
export function coachSide({ x, label, width }) {
  const isCutOff = x + COACH_GAP + label > width;
  return isCutOff && x >= COACH_GAP + label ? 'left' : 'right';
}

export const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
