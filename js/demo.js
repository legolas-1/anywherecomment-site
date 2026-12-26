import { clamp, coachSide, placePanel } from './placement.js?v=0ecb71f6';
import { startScreens } from './screens.js?v=0ecb71f6';

const PRESS_MS = 90;
const TICK_MS = 900;
const SMALL_STEP = 12;
const LARGE_STEP = 48;
const MAX_PINS = 6;
const THUMB_SCALE = 0.42;
const REST = { x: 0.5, y: 0.62 };
const HANDOVER = { x: 0.3, y: 0.5 }; // Left of the middle, so “Tap anything” fits beside it on a phone.
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The sample Mac in the hero: pick a spot, type, save. Nothing is stored or sent. */
export function startDemo(root) {
  const part = (name) => root.querySelector(`[data-part="${name}"]`);
  const [screen, target, ink, body, text, app, row, status, invite, coach] =
    ['screen', 'target', 'ink', 'body', 'text', 'app', 'row', 'status', 'try', 'coach'].map(part);
  const layers = ['desk', 'scenes'].map(part);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let spot = null; // Share of the window's width and height, so it survives resizing.
  let timer = 0;
  let isKeyboard = false;
  let screens = null;

  const box = () => ({ left: target.offsetLeft, top: target.offsetTop, width: target.offsetWidth, height: target.offsetHeight });
  const setState = (state) => {
    ink.dataset.state = state;
    root.dataset.state = state;
    body.inert = state !== 'open' || root.classList.contains('is-touring');
  };

  const moveTo = (next) => {
    spot = { x: clamp(next.x, 0, 1), y: clamp(next.y, 0, 1) };
    const { left, top, width, height } = box();
    coach.dataset.side = coachSide({ x: left + spot.x * width, label: coach.offsetWidth, width: screen.clientWidth });
    ink.parentElement.style.setProperty('--x', `${left + spot.x * width}px`);
    ink.parentElement.style.setProperty('--y', `${top + spot.y * height}px`);
  };

  const fromPointer = (event) => {
    const bounds = target.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) / bounds.width, y: (event.clientY - bounds.top) / bounds.height };
  };

  const later = (callback, delay) => {
    clearTimeout(timer);
    timer = setTimeout(callback, delay);
  };

  const rest = () => {
    clearTimeout(timer);
    delete ink.dataset.opens;
    setState('pointer');
  };

  const place = () => {
    const { left, top, width, height } = box();
    const panel = { width: body.offsetWidth, height: body.offsetHeight };
    const stage = { width: screen.clientWidth, height: screen.clientHeight };
    const { opensRight, opensDown, shift } = placePanel({ x: left + spot.x * width, y: top + spot.y * height, panel, stage });
    ink.dataset.opens = `${opensDown ? 'down' : 'up'}-${opensRight ? 'right' : 'left'}`;
    ink.style.setProperty('--shift', `${shift}px`);
  };

  const open = () => {
    app.textContent = screens.scene().dataset.scene;
    place();
    setState('open');
    if (!calm.matches) {
      ink.classList.add('is-pressed');
      later(() => ink.classList.remove('is-pressed'), PRESS_MS);
    }
  };

  /** Opens the box for the visitor. Focus at once: phones show the keyboard only while the tap is being handled. */
  const openForVisitor = () => {
    root.classList.add('is-yours', 'has-started');
    screens.showAt(spot);
    open();
    text.focus({ preventScroll: true });
  };

  /** Back to the sample screen. The focus ring shows only when the keyboard opened the box. */
  const leaveBox = () => target.focus({ preventScroll: true, focusVisible: isKeyboard });

  /** “Try it”: the tour stops and the pointer is the visitor's. */
  const handOver = (event) => {
    screens.stay();
    rest();
    root.classList.add('is-yours');
    moveTo(HANDOVER);
    target.focus({ preventScroll: true, focusVisible: event.detail === 0 });
  };

  const cancel = () => {
    text.value = '';
    rest();
    leaveBox();
  };

  const save = () => {
    const comment = text.value.trim();
    if (!comment) {
      text.focus();
      return;
    }
    addPin(screens.scene(), spot);
    showRow({ row, layers, spot, comment, where: screens.scene().dataset.scene });
    root.classList.add('has-saved');
    text.value = '';
    status.textContent = '';
    setState('saved');
    leaveBox();
    later(rest, TICK_MS);
    // Its own timer: a quick next click must not cancel the message. The delay keeps it after the focus change.
    setTimeout(() => { status.textContent = `Saved: ${comment}. This is a demo, so nothing is stored.`; }, TICK_MS);
  };

  invite.addEventListener('click', handOver);
  target.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse' && ink.dataset.state === 'pointer') moveTo(fromPointer(event));
  });
  target.addEventListener('click', (event) => {
    screens.stay();
    if (ink.dataset.state === 'saved') {
      if (event.detail > 1) return; // The second half of a double-click on the save button.
      rest();
    }
    isKeyboard = event.detail === 0; // Return or Space: keep the current spot.
    if (!isKeyboard) moveTo(fromPointer(event));
    openForVisitor();
  });
  target.addEventListener('keydown', (event) => {
    const arrow = ARROWS[event.key];
    if (!arrow || ink.dataset.state !== 'pointer') return;
    event.preventDefault();
    const step = event.shiftKey ? LARGE_STEP : SMALL_STEP;
    const { width, height } = box();
    moveTo({ x: spot.x + (arrow[0] * step) / width, y: spot.y + (arrow[1] * step) / height });
  });
  root.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && ink.dataset.state === 'open' && !screens.isPlaying() && !isComposing(event)) cancel();
  });
  text.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || isComposing(event)) return;
    event.preventDefault();
    save();
  });
  ink.addEventListener('submit', (event) => {
    event.preventDefault();
    save();
  });
  new ResizeObserver(() => {
    moveTo(spot);
    if (ink.dataset.state === 'open') place();
  }).observe(root);

  moveTo(REST);
  setState('pointer');
  screens = startScreens(root, {
    moveTo,
    open,
    write: (words) => { text.value = words; },
    save: () => {
      addPin(screens.scene(), spot);
      text.value = '';
      setState('saved');
    },
    rest: () => {
      text.value = '';
      rest();
    },
  });
}

/** True while an input method, such as Japanese, still owns the key. Safari only says so with 229. */
const isComposing = (event) => event.isComposing || event.keyCode === 229;

/** A small mark on the spot. Percentages keep it there when the window changes size. */
function createPin(spot) {
  const pin = document.createElement('span');
  pin.className = 'pin';
  pin.style.left = `${spot.x * 100}%`;
  pin.style.top = `${spot.y * 100}%`;
  return pin;
}

function addPin(scene, spot) {
  scene.append(createPin(spot));
  const pins = scene.querySelectorAll('.pin');
  if (pins.length > MAX_PINS) pins[0].remove();
}

/** The saved comment, with a small picture of the spot like the app's list. */
function showRow({ row, layers, spot, comment, where }) {
  const part = (name) => row.querySelector(`[data-part="${name}"]`);
  const frame = part('thumb');
  const picture = document.createElement('div'); // Its own screen, so the copy keeps its proportions.
  picture.className = 'mac-screen';
  const { offsetWidth: width, offsetHeight: height } = layers[0];
  const slide = (size, share, view) => clamp(view / 2 - share * size * THUMB_SCALE, view - size * THUMB_SCALE, 0);
  picture.style.width = `${width}px`;
  picture.style.height = `${height}px`;
  picture.style.transform = `translate(${slide(width, spot.x, frame.clientWidth)}px, ${slide(height, spot.y, frame.clientHeight)}px) scale(${THUMB_SCALE})`;
  picture.append(...layers.map((layer) => layer.cloneNode(true)));
  picture.querySelectorAll('.pin').forEach((pin) => pin.remove());
  picture.append(createPin(spot));
  frame.replaceChildren(picture);
  part('comment').textContent = comment;
  part('where').textContent = where;
}
