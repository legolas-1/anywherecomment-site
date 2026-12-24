const EDGE = 12;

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

export const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
