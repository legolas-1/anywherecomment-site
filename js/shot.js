// The screenshot of a demo comment: a lifeless copy of the page as it stood, scaled down, with a mark on each
// pinned spot. A copy, not a picture, because a page cannot photograph itself without outside code.

const NOT_IN_THE_PICTURE = '[data-try], [data-consent], script, template';
const PIN_MARGIN = 48;
const FLY_MS = 620;

const clamp = (value, low, high) => Math.max(low, Math.min(value, Math.max(low, high)));

/** The page keeps one `main`: a script that looks for it must never find a copy first. */
function copyAsPlainBox(part, page) {
  const box = page.createElement('div');
  box.className = part.className;
  box.append(...part.cloneNode(true).childNodes);
  return box;
}

/** A copy of the page at its real size. It cannot be clicked, read aloud or found by its names. */
function copyPage(page) {
  const copy = page.createElement('div');
  copy.className = 'try-shot-page';
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  copy.style.width = `${page.documentElement.clientWidth}px`;
  for (const part of page.body.children) {
    if (!part.matches(NOT_IN_THE_PICTURE)) copy.append(part.localName === 'main' ? copyAsPlainBox(part, page) : part.cloneNode(true));
  }
  copy.querySelectorAll('[id]').forEach((part) => part.removeAttribute('id'));
  copy.querySelectorAll('video, source, iframe').forEach((part) => {
    part.removeAttribute('src');
    part.removeAttribute('autoplay');
  });
  return copy;
}

/** The part of the page a visitor sees now, in the page's own measure. */
export function windowNow(page = document) {
  const view = page.defaultView;
  return { x: view.scrollX, y: view.scrollY, width: page.documentElement.clientWidth, height: view.innerHeight };
}

/**
 * What a screenshot covers: the window as it stood, stretched up or down to hold every pin.
 * @param {{ x: number, y: number }[]} pins
 * @param {{ x: number, y: number, width: number, height: number }} view
 */
export function regionOf(pins, view) {
  const top = Math.max(0, Math.min(view.y, ...pins.map((pin) => pin.y - PIN_MARGIN)));
  const bottom = Math.max(view.y + view.height, ...pins.map((pin) => pin.y + PIN_MARGIN));
  return { x: view.x, y: top, width: view.width, height: bottom - top };
}

/**
 * The screenshot, `width` wide. Without a `height` it shows the whole region; with one it fills the box and
 * keeps the pins in the middle.
 * @param {{ pins: { x: number, y: number }[], region: { x: number, y: number, width: number, height: number } }} comment
 */
export function makeShot(comment, width, height = (width * comment.region.height) / comment.region.width, page = document) {
  const { pins, region } = comment;
  const scale = Math.max(width / region.width, height / region.height);
  const seen = { width: width / scale, height: height / scale };
  const middle = {
    x: pins.reduce((sum, pin) => sum + pin.x, 0) / pins.length,
    y: pins.reduce((sum, pin) => sum + pin.y, 0) / pins.length,
  };
  const left = clamp(middle.x - seen.width / 2, region.x, region.x + region.width - seen.width);
  const top = clamp(middle.y - seen.height / 2, region.y, region.y + region.height - seen.height);

  const shot = page.createElement('span');
  shot.className = 'try-shot';
  shot.style.width = `${width}px`;
  shot.style.height = `${height}px`;
  const copy = copyPage(page);
  copy.style.transform = `scale(${scale}) translate(${-left}px, ${-top}px)`;
  shot.append(copy);
  pins.forEach((pin, index) => {
    const mark = page.createElement('i');
    mark.className = 'try-mark';
    mark.textContent = index + 1;
    mark.style.left = `${(pin.x - left) * scale}px`;
    mark.style.top = `${(pin.y - top) * scale}px`;
    shot.append(mark);
  });
  return shot;
}

/** A copy of the window shrinks into its place in the list, as a screenshot on a Mac does. Resolves on arrival. */
export function flyShot(comment, view, target, page = document) {
  const to = target.getBoundingClientRect();
  const flyer = makeShot({ ...comment, region: view }, view.width, view.height, page);
  flyer.classList.add('try-flyer', 'is-large');
  flyer.dataset.try = '';
  page.body.append(flyer);
  const landed = `translate(${to.left}px, ${to.top}px) scale(${to.width / view.width}, ${to.height / view.height})`;
  return flyer.animate(
    [{ transform: 'none', offset: 0 }, { transform: 'translate(1.5%, 1.5%) scale(0.97)', offset: 0.22 }, { transform: landed, offset: 1 }],
    { duration: FLY_MS, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
  ).finished.finally(() => flyer.remove());
}
