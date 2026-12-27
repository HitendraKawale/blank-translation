// A model of the popover's save in src/editor/overlay.ts, checked with tla-ts: `npx tla models/editor-save.tla.ts`.
// A person edits two texts, A and B. A save is three steps with awaits between them: send, the answer,
// then the fresh state. The person can open another text or type at any point, and the checker tries
// every order.

type Text = 'A' | 'B';
type Save = 'idle' | 'sending' | 'loading';

/** Which popover is open. */
let open: 'none' | Text = 'none';
/** Words typed in a popover and not saved yet. */
const draft = { A: false, B: false };
const save: { A: Save; B: Save } = { A: 'idle', B: 'idle' };
/** Whether the popover was still this save's own when the answer came. */
const owned = { A: false, B: false };
/** Set when a save closes or replaces a popover that holds unsaved words of another text. */
let lost = false;

const other = (text: Text): Text => (text === 'A' ? 'B' : 'A');

/** The person opens a text: the toolbar, a click, or an arrow. Leaving a draft is their own choice. */
export const openText = (text: Text) => {
  if (open === text) return;
  if (open !== 'none') draft[open] = false;
  open = text;
};

/** The person types. The fields are disabled while the save of this popover runs. */
export const type = (text: Text) => {
  if (open !== text || save[text] !== 'idle') return;
  draft[text] = true;
};

/** Approve: what is in the fields is sent. */
export const send = (text: Text) => {
  if (open !== text || save[text] !== 'idle' || !draft[text]) return;
  save[text] = 'sending';
  draft[text] = false;
};

/** The answer: close only this save's own popover. */
export const answer = (text: Text) => {
  if (save[text] !== 'sending') return;
  owned[text] = open === text;
  if (owned[text]) open = 'none';
  save[text] = 'loading';
};

/** The fresh state arrived: go to the next text only if this save's popover was open and nothing else is. */
export const loaded = (text: Text) => {
  if (save[text] !== 'loading') return;
  save[text] = 'idle';
  if (!owned[text] || open !== 'none') return;
  // Going to the next text replaces whatever is open. Words typed there would be lost.
  if (open !== 'none' && draft[open]) lost = true;
  if (open !== 'none') draft[open] = false;
  open = other(text);
};

/** A person never loses unsaved words to a save of another text. */
export const noDraftIsLost = () => !lost;

/** Nothing typed while a save of the same popover runs, so what was sent is what was typed. */
export const noTypingDuringSave = () =>
  !(draft.A && save.A !== 'idle') && !(draft.B && save.B !== 'idle');
