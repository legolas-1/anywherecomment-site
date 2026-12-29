// The demo's list of saved comments, and one comment opened from it. Each function draws what it is given.
import { flyShot, makeShot } from './shot.js?v=72738c19';
import { TAGS, aiWordsOf, metaOf, wordsOf } from './try-draft.js?v=72738c19';

const THUMB = { width: 84, height: 54 };
const DETAIL_SHARE_OF_WINDOW = 0.45;
const FLASH_MS = 320;

const find = (selector, root) => root.querySelector(selector);

/** Writes a comment's words, tag colour, reminder and small line into its row. */
export function showRow(row, comment) {
  row.dataset.colour = comment.tag;
  row.classList.toggle('has-reminder', comment.hasReminder);
  find('[data-row-text]', row).textContent = wordsOf(comment);
  find('[data-row-meta]', row).textContent = metaOf(comment);
}

/** A new row for the list, with the comment's screenshot. `template` is the row kept in the page. */
export function makeRow(template, comment) {
  const row = template.content.firstElementChild.cloneNode(true);
  row.dataset.row = comment.id;
  find('[data-row-shot]', row).append(makeShot(comment, THUMB.width, THUMB.height));
  showRow(row, comment);
  return row;
}

/** Marks the row of one comment as the chosen one. */
export function selectRow(rows, id) {
  rows.querySelectorAll('[data-row]').forEach((row) => row.classList.toggle('is-selected', Number(row.dataset.row) === id));
}

/** Saving, as on a Mac: the window flashes and a copy of it shrinks into the row's picture. */
export function landRow({ row, flash, comment, view }) {
  const arrive = () => {
    row.classList.remove('is-coming');
    row.classList.add('is-new');
  };
  row.classList.add('is-coming');
  flash.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: FLASH_MS, easing: 'ease-out' });
  // Arriving matters more than how: a flight that fails still shows the picture.
  flyShot(comment, view, find('[data-row-shot]', row)).then(arrive, arrive);
}

/** Writes what can change after saving into the open comment: its small line, tag, reminder, the AI button and its card. */
export function showDetail(detail, comment) {
  const ai = aiWordsOf(comment);
  detail.dataset.colour = comment.tag;
  detail.dataset.comment = comment.id;
  detail.classList.toggle('has-reminder', comment.hasReminder);
  find('[data-detail-meta]', detail).textContent = metaOf(comment);
  find('[data-detail-tag]', detail).textContent = TAGS[comment.tag] ?? '';
  find('[data-ai]', detail).disabled = comment.isSentToAI;
  find('[data-ai-label]', detail).textContent = ai.label;
  find('[data-ai-hint]', detail).textContent = ai.hint;
}

function textLine(pin, index) {
  const line = document.createElement('li');
  const mark = document.createElement('i');
  const words = document.createElement('span');
  mark.className = 'try-mark';
  mark.textContent = index + 1;
  words.textContent = pin.text || 'No words for this pin';
  line.append(mark, words);
  return line;
}

/** Opens one comment beside the list: its screenshot with numbered pins, then its words. */
export function openDetail(detail, comment) {
  detail.hidden = false;
  showDetail(detail, comment);

  const frame = find('[data-detail-shot]', detail);
  const width = frame.clientWidth;
  const whole = (width * comment.region.height) / comment.region.width;
  const shot = makeShot(comment, width, Math.min(whole, window.innerHeight * DETAIL_SHARE_OF_WINDOW));
  shot.classList.add('is-large');
  frame.replaceChildren(shot);

  const texts = find('[data-detail-texts]', detail);
  texts.classList.toggle('is-single', comment.pins.length === 1);
  texts.replaceChildren(...comment.pins.map(textLine));
}

export function closeDetail(detail) {
  detail.hidden = true;
  find('[data-detail-shot]', detail).replaceChildren();
}
