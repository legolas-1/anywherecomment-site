// The demo on the first screen of the home page. Half a second after landing an orange pill invites. In the demo
// the page behaves as a Mac does under the app: a click pins, the app's comment box opens on the spot, saving
// takes a screenshot, and the comment joins the list on the left, which stays in view while the page scrolls.
// Nothing is stored or sent.
import { placePanel } from './placement.js?v=f779a03c';
import { regionOf, windowNow } from './shot.js?v=f779a03c';
import { TAGS, cornerOf, hasWords, placeOf, plural, toComment, withLastPin, withPin } from './try-draft.js?v=f779a03c';
import { isShortcut, stepBackOf } from './try-keys.js?v=f779a03c';
import { closeDetail, landRow, makeRow, openDetail, selectRow, showDetail, showRow } from './try-list.js?v=f779a03c';

const INVITE_MS = 500;
const MAX_COMMENTS = 20;
const EDGE = 12;
const PANEL = { width: 372, height: 250 }; // The comment box at its widest and tallest, as in the app.
const NOT_THE_PAGE = '[data-try], [data-consent]';
const KEEPS_THE_KEYBOARD = 'button, textarea, .try-list, .try-detail, [data-consent]';
const HAS_ITS_OWN_RETURN = 'a, button, input, textarea, select, summary';
const WARNING = 'Press Esc again to discard this comment.';

/** Starts the demo. `ui` holds its pill, hint, list and templates, and lies over the page. */
export function startTry(ui, page = document) {
  const { body } = page;
  const view = page.defaultView;
  const find = (selector, root = ui) => root.querySelector(selector);
  const findAll = (selector, root = ui) => [...root.querySelectorAll(selector)];
  const [pinLayer, frost, flash, rows, detail] = ['.try-pins', '[data-frost]', '.try-flash', '[data-rows]', '.try-detail'].map((selector) => find(selector));
  if (!pinLayer || !frost || !flash || !rows || !detail) return;
  const isCalm = view.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = view.matchMedia('(hover: none)').matches;

  /** Saved comments, newest first. */
  let comments = [];
  /** The comment being written. Its last pin is the one the open box belongs to. */
  let draft = null;
  let composer = null;
  /** What had the keyboard before the box opened. It gets it back when the box closes. */
  let opener = null;
  let nextId = 1;

  const inDemo = () => body.classList.contains('is-demo');
  const field = () => find('textarea', composer);
  const middleOf = (part) => {
    const box = part.getBoundingClientRect();
    return { x: box.left + box.width / 2 + view.scrollX, y: box.top + box.height / 2 + view.scrollY };
  };
  // A press of Return or Space on something has no place of its own: its spot is the middle of that thing.
  const spotOf = (event) => (event.detail > 0 ? { x: event.pageX, y: event.pageY } : middleOf(event.target));
  const underFrost = (event) => page.elementsFromPoint(event.clientX, event.clientY).find((part) => !part.closest('[data-try]')) ?? body;

  function showCount() {
    find('[data-count]').textContent = plural(comments.length, 'comment');
  }

  // ───── Writing a comment ─────

  /** The draft with what is typed in the open box written into its last pin. */
  const draftNow = () => (draft && composer ? withLastPin(draft, { text: field().value.trim() }) : draft);

  function showStage() {
    body.classList.toggle('is-composing', Boolean(composer));
    body.classList.toggle('is-next', Boolean(draft) && !composer);
  }

  /** The draft's pins as numbered marks. The pin under the open box has the box in its place. */
  function drawPins() {
    findAll('.try-pin', pinLayer).forEach((mark) => mark.remove());
    const pins = draft?.pins ?? [];
    (composer ? pins.slice(0, -1) : pins).forEach((pin, index) => {
      const mark = page.createElement('i');
      mark.className = 'try-pin';
      mark.textContent = index + 1;
      mark.style.left = `${pin.x}px`;
      mark.style.top = `${pin.y}px`;
      pinLayer.append(mark);
    });
  }

  /** The keyboard goes back to where it was before the box opened. The pill is gone in the demo: the hint stands in for it. */
  function giveKeyboardBack() {
    const isStillThere = Boolean(opener?.isConnected) && opener !== body && !opener.closest('[data-enter]');
    (isStillThere ? opener : find('.try-hint')).focus({ preventScroll: true });
    opener = null;
  }

  function closeComposer() {
    const wasOpen = Boolean(composer);
    composer?.remove();
    composer = null;
    showStage();
    drawPins();
    if (wasOpen) giveKeyboardBack(); // After the stage is shown: the hint is hidden while the box is open.
  }

  function dropDraft() {
    draft = null;
    closeComposer();
  }

  function showChoices() {
    composer.dataset.colour = draft.tag;
    find('[data-tag-name]', composer).textContent = TAGS[draft.tag] ?? 'Tag';
    findAll('[data-tag]', composer).forEach((chip) => chip.setAttribute('aria-pressed', String(Boolean(draft.tag) && chip.dataset.tag === draft.tag)));
    find('[data-remind]', composer).setAttribute('aria-pressed', String(draft.hasReminder));
  }

  /** The box grows out of its sharp corner, which lies on the pin. Near an edge another corner is the sharp one. */
  function placeBox(form, pin) {
    const seen = windowNow(page);
    const panel = { width: Math.min(PANEL.width, seen.width - 2 * EDGE), height: PANEL.height };
    const place = placePanel({ x: pin.x - seen.x, y: pin.y - seen.y, panel, stage: seen });
    form.dataset.corner = cornerOf(place);
    form.style.setProperty('--shift', `${place.shift}px`);
    form.style.left = `${pin.x}px`;
    form.style.top = `${pin.y}px`;
  }

  /** Opens the comment box on the draft's last pin and frosts the rest of the page. */
  function openComposer() {
    if (!composer) opener = page.activeElement;
    composer?.remove();
    const pin = draft.pins.at(-1);
    composer = find('#try-composer').content.firstElementChild.cloneNode(true);
    field().value = pin.text;
    if (draft.pins.length > 1) field().placeholder = `Add a comment for pin ${draft.pins.length}`;
    find('[data-pin-count]', composer).textContent = draft.pins.length;
    placeBox(composer, pin);
    frost.style.setProperty('--x', `${pin.x}px`);
    frost.style.setProperty('--y', `${pin.y}px`);
    showChoices();
    drawPins();
    pinLayer.append(composer);
    showStage();
    composer.getBoundingClientRect(); // Drawn small once, so it grows from its corner.
    composer.classList.add('is-open');
    field().focus({ preventScroll: !isTouch }); // A phone scrolls the box clear of its keyboard.
  }

  function placePin(spot, target) {
    draft = withPin(draft, { ...spot, where: placeOf(target), text: '' });
    openComposer();
  }

  /** A click beside the open box moves its pin there. What was typed stays. */
  function movePin(spot, target) {
    draft = withLastPin(draftNow(), { ...spot, where: placeOf(target) });
    openComposer();
  }

  /** The + in the box: this pin is set, the next click places another one for the same comment. */
  function addPin() {
    draft = draftNow();
    closeComposer();
  }

  function chooseTag(tag) {
    draft = { ...draft, tag: Object.hasOwn(TAGS, tag) ? tag : '' };
    composer.classList.remove('is-picking');
    showChoices();
  }

  function toggleReminder() {
    draft = { ...draft, hasReminder: !draft.hasReminder };
    showChoices();
  }

  /** No words yet: the box shakes its head. With the box closed it opens again to ask for them. */
  function refuse() {
    if (!composer) {
      openComposer();
      return;
    }
    composer.classList.remove('is-wrong');
    composer.getBoundingClientRect(); // Starts the shake again when it is already shaking.
    composer.classList.add('is-wrong');
    field().focus({ preventScroll: true });
  }

  /** The new comment takes the top of the list, and its screenshot flies in. */
  function listComment(comment, seen) {
    const row = makeRow(find('#try-row'), comment);
    rows.prepend(row);
    findAll('[data-row]', rows).slice(MAX_COMMENTS).forEach((old) => old.remove());
    rows.scrollTo(0, 0);
    selectRow(rows, comment.id);
    showCount();
    if (!isCalm) landRow({ row, flash, comment, view: seen });
  }

  function saveComment({ isSentToAI = false } = {}) {
    const ready = draftNow();
    if (!ready) return;
    if (!hasWords(ready)) {
      refuse();
      return;
    }
    const seen = windowNow(page);
    const comment = toComment(ready, { id: nextId, isSentToAI, region: regionOf(ready.pins, seen) });
    nextId += 1;
    comments = [comment, ...comments].slice(0, MAX_COMMENTS);
    dropDraft();
    body.classList.add('has-comments');
    listComment(comment, seen);
  }

  // ───── The demo itself, and one comment opened from the list ─────

  function enterDemo() {
    closeDetail(detail);
    body.classList.remove('is-invited');
    body.classList.add('is-demo');
  }

  function leaveDemo() {
    const hadKeyboard = Boolean(page.activeElement?.closest('.try-hint'));
    dropDraft();
    body.classList.remove('is-demo');
    body.classList.add('is-invited');
    if (hadKeyboard || page.activeElement?.closest('.try-hint')) find('[data-enter]').focus({ preventScroll: true });
  }

  /** "Done" and the shortcut leave the demo. Words already written become a comment: they are not thrown away. */
  function finishDemo() {
    const written = draftNow();
    if (written && hasWords(written)) saveComment();
    leaveDemo();
  }

  /** Closes the opened comment. The keyboard goes to the box if one is open, else from the comment to its row. */
  function hideComment() {
    const hadKeyboard = detail.contains(page.activeElement);
    closeDetail(detail);
    if (composer) field().focus({ preventScroll: true });
    else if (hadKeyboard) find('.is-selected', rows)?.focus({ preventScroll: true });
  }

  /** The warning's place is always in the box, so that its words are read aloud when they come. */
  function showWarning(isWarned) {
    if (!composer) return;
    composer.classList.toggle('is-warned', isWarned);
    find('.try-ink-warn', composer).textContent = isWarned ? WARNING : '';
  }

  const ESC_STEPS = {
    'close-comment': hideComment,
    warn: () => showWarning(true),
    discard: dropDraft,
    'reopen-box': openComposer,
    leave: leaveDemo,
    nothing: () => {},
  };

  function stepBack() {
    const written = draftNow();
    const step = stepBackOf({
      hasOpenComment: !detail.hidden,
      hasBox: Boolean(composer),
      hasDraft: Boolean(draft),
      hasWords: Boolean(written) && hasWords(written),
      isWarned: Boolean(composer?.classList.contains('is-warned')),
      inDemo: inDemo(),
    });
    ESC_STEPS[step]();
  }

  function showComment(id, { isByKeyboard = false } = {}) {
    const comment = comments.find((one) => one.id === id);
    if (!comment) return;
    selectRow(rows, id);
    openDetail(detail, comment);
    if (isByKeyboard) find('[data-close]', detail).focus({ preventScroll: true });
  }

  function sendToAI(id) {
    comments = comments.map((comment) => (comment.id === id ? { ...comment, isSentToAI: true } : comment));
    const sent = comments.find((comment) => comment.id === id);
    const row = findAll('[data-row]', rows).find((one) => Number(one.dataset.row) === id);
    if (!sent || !row) return;
    const hadKeyboard = page.activeElement === find('[data-ai]', detail);
    showDetail(detail, sent);
    showRow(row, sent);
    if (hadKeyboard) find('[data-close]', detail).focus({ preventScroll: true }); // The button it was on is now switched off.
  }

  // ───── Clicks and keys ─────

  // A click on the page itself. In the demo it pins, and the thing under it does not act.
  page.addEventListener('click', (event) => {
    if (event.target.closest(NOT_THE_PAGE)) return;
    closeDetail(detail);
    if (!inDemo()) return;
    event.preventDefault();
    event.stopPropagation();
    (composer ? movePin : placePin)(spotOf(event), event.target);
  }, true);

  // The page must not take the typing place away from the comment box.
  page.addEventListener('mousedown', (event) => {
    if (inDemo() && !event.target.closest(KEEPS_THE_KEYBOARD)) event.preventDefault();
  }, true);

  const CONTROLS = [
    ['[data-enter]', (control, event) => {
      enterDemo();
      const heading = page.querySelector('main h1'); // Not a copy of it in a screenshot: a copy holds no main.
      if (event.detail === 0 && heading) placePin(middleOf(heading), heading); // By keyboard: the first pin is given.
    }],
    ['[data-exit]', finishDemo],
    ['[data-finish]', () => saveComment()],
    ['[data-frost]', (control, event) => movePin(spotOf(event), underFrost(event))],
    ['[data-more]', addPin],
    ['[data-cancel]', dropDraft],
    ['[data-pick]', () => composer.classList.add('is-picking')],
    ['[data-tag]', (control) => chooseTag(control.dataset.tag)],
    ['[data-remind]', toggleReminder],
    ['[data-row]', (control, event) => showComment(Number(control.dataset.row), { isByKeyboard: event.detail === 0 })],
    ['[data-close]', hideComment],
    ['[data-ai]', () => sendToAI(Number(detail.dataset.comment))],
  ];

  ui.addEventListener('click', (event) => {
    for (const [selector, act] of CONTROLS) {
      const control = event.target.closest(selector);
      if (!control) continue;
      act(control, event);
      if (composer?.contains(control)) field().focus({ preventScroll: true });
      return;
    }
  });

  pinLayer.addEventListener('submit', (event) => {
    event.preventDefault();
    saveComment();
  });

  pinLayer.addEventListener('input', () => showWarning(false));

  page.addEventListener('keydown', (event) => {
    const isReturn = event.key === 'Enter' && !event.isComposing;
    const isTyping = Boolean(composer) && event.target === field();
    if (isReturn && isTyping && !event.shiftKey) {
      event.preventDefault();
      saveComment({ isSentToAI: event.ctrlKey });
    } else if (isReturn && draft && !composer && !event.target.closest(HAS_ITS_OWN_RETURN)) {
      event.preventDefault();
      saveComment();
    } else if (event.key === 'Escape' && !event.isComposing) stepBack();
    else if (isShortcut(event)) {
      event.preventDefault();
      (inDemo() ? finishDemo : enterDemo)();
    }
  });

  showCount();
  view.setTimeout(() => {
    if (!inDemo()) body.classList.add('is-invited');
  }, INVITE_MS);
}
