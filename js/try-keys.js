// What a key means in the demo. Nothing here touches the page, so the tests can ask it directly.

/**
 * What Esc does next, one step at a time: the opened comment first, then the comment being written
 * (a warning before words are lost), then the pins that wait for a next one, and the demo last.
 * @param {{ hasOpenComment: boolean, hasBox: boolean, hasDraft: boolean, hasWords: boolean, isWarned: boolean, inDemo: boolean }} now
 * @returns {'close-comment' | 'warn' | 'discard' | 'reopen-box' | 'leave' | 'nothing'}
 */
export function stepBackOf({ hasOpenComment, hasBox, hasDraft, hasWords, isWarned, inDemo }) {
  if (hasOpenComment) return 'close-comment';
  if (hasBox) return hasWords && !isWarned ? 'warn' : 'discard';
  if (hasDraft) return 'reopen-box';
  return inDemo ? 'leave' : 'nothing';
}

/**
 * Control Option N, the app's own shortcut. AltGr also counts as Control with Alt, and on some
 * keyboards it is how a letter is typed: that is writing, not the shortcut.
 * @param {KeyboardEvent} event
 * @returns {boolean}
 */
export function isShortcut(event) {
  return event.code === 'KeyN' && event.ctrlKey && event.altKey && !event.getModifierState('AltGraph');
}
