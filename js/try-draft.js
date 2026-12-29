// The comment a visitor writes in the demo, and what the list says about a saved one.
// Plain values in, plain values out: nothing here touches the page.

/**
 * @typedef {{ x: number, y: number, where: string, text: string }} Pin  A spot on the page, in the page's own measure.
 * @typedef {{ pins: Pin[], tag: string, hasReminder: boolean }} Draft  Its last pin is the one being written.
 * @typedef {{ x: number, y: number, width: number, height: number }} Region
 * @typedef {Draft & { id: number, isSentToAI: boolean, region: Region }} Comment
 */

/** The app's own tags, by the name the styles colour them with. */
export const TAGS = { later: 'Later', build: 'To build', remember: 'Remember', todo: 'Todo', idea: 'Idea' };

// What a click landed on, in the visitor's words. The first match wins.
const PLACES = [
  ['.brand', 'Logo'], ['h1 .tile', 'Picture in the heading'], ['h1', 'Heading'], ['.install', 'Install command'],
  ['.platform', 'Download button'], ['input', 'Email field'], ['.button, button', 'Button'], ['video', 'Video'],
  ['.stage', 'Picture'], ['summary, details', 'Question'], ['a', 'Link'], ['h2, h3', 'Heading'], ['p', 'Text'],
  ['.site-header', 'Top bar'], ['.site-footer', 'Footer'],
];

/** @param {number} count @param {string} word @returns {string} */
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** @param {{ closest: (selector: string) => unknown }} target @returns {string} */
export const placeOf = (target) => PLACES.find(([selector]) => target.closest(selector))?.[1] ?? 'This page';

/** The draft with one more pin. Without a draft it starts one. @param {Draft | null} draft @param {Pin} pin @returns {Draft} */
export function withPin(draft, pin) {
  return draft ? { ...draft, pins: [...draft.pins, pin] } : { pins: [pin], tag: '', hasReminder: false };
}

/** The draft with its last pin changed. @param {Draft} draft @param {Partial<Pin>} change @returns {Draft} */
export function withLastPin(draft, change) {
  const last = draft.pins.length - 1;
  return { ...draft, pins: draft.pins.map((pin, index) => (index === last ? { ...pin, ...change } : pin)) };
}

/** A comment needs words on one pin at least. @param {Draft} draft @returns {boolean} */
export const hasWords = (draft) => draft.pins.some((pin) => Boolean(pin.text));

/** @param {Draft} draft @param {{ id: number, isSentToAI: boolean, region: Region }} saved @returns {Comment} */
export const toComment = (draft, { id, isSentToAI, region }) => ({ ...draft, id, isSentToAI, region });

/** @param {{ pins: { text: string }[] }} comment @returns {string} */
export const wordsOf = (comment) => comment.pins.map((pin) => pin.text).filter(Boolean).join(' ');

/** The small line under a comment's words. @param {{ pins: { where: string }[], isSentToAI: boolean }} comment @returns {string} */
export function metaOf(comment) {
  const pinCount = comment.pins.length > 1 ? plural(comment.pins.length, 'pin') : '';
  return [pinCount, comment.pins[0].where, comment.isSentToAI ? 'Sent to AI' : 'just now'].filter(Boolean).join(' · ');
}

// The AI button of an opened comment: its words, and what its card says the real app would do.
const AI_WORDS = {
  ready: { label: 'Send to AI', hint: 'Connect your favourite AI in the app and it fixes this.' },
  sent: { label: 'Sent to AI', hint: 'Sent. In the app, your AI picks this up and fixes it.' },
};

/** @param {{ isSentToAI: boolean }} comment @returns {{ label: string, hint: string }} */
export const aiWordsOf = (comment) => ({ ...(comment.isSentToAI ? AI_WORDS.sent : AI_WORDS.ready) });

/** The corner of the comment box that lies on the pin. @param {{ opensRight: boolean, opensDown: boolean }} place @returns {string} */
export const cornerOf = ({ opensRight, opensDown }) => `${opensDown ? 'top' : 'bottom'}-${opensRight ? 'left' : 'right'}`;
