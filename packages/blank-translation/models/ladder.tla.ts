// A model of translateBatch and askModel in src/translate.ts, checked with tla-ts: `npx tla models/ladder.tla.ts`.
// Two texts go to a list of two models, a local one and then a hosted one. On every call, each text can get
// a good answer, an answer the checks reject, or no answer, and the whole call can throw. The checker tries
// every combination and proves that each text ends exactly once.

type Text = 'a' | 'b';
type Answer = 'good' | 'rejected' | 'none';
type Where = 'open' | 'left' | 'saved' | 'failed';

const LAST_ROUND = 3;

/** 0 is the local model, 1 the hosted one, 2 means every model is done. */
let model = 0;
let round = 1;
/** "open": in the current call. "left": for the next model. "saved" and "failed": ended. */
const where: { a: Where; b: Where } = { a: 'open', b: 'open' };
/** How often each text ended: it must be exactly once when every model is done. */
const ended = { a: 0, b: 0 };
/** Set when a text that already ended is sent to a model again. */
let resent = false;

const hasFallback = () => model === 0;

const end = (text: Text, as: 'saved' | 'failed') => {
  if (where[text] === 'saved' || where[text] === 'failed') resent = true;
  where[text] = as;
  ended[text] += 1;
};

/** After a call: the next round, or the next model with what this one left, or done. */
const next = () => {
  const open = where.a === 'open' || where.b === 'open';
  if (open && round < LAST_ROUND) {
    round += 1;
    return;
  }
  if (model === 0 && (where.a === 'left' || where.b === 'left')) {
    model = 1;
    round = 1;
    if (where.a === 'left') where.a = 'open';
    if (where.b === 'left') where.b = 'open';
    return;
  }
  model = 2;
};

/** One text's answer, as askModel handles it. */
const handle = (text: Text, answer: Answer) => {
  if (where[text] !== 'open') return;
  const last = round === LAST_ROUND;
  if (answer === 'good') end(text, 'saved');
  else if (answer === 'none') {
    // A model that leaves a text out once will leave it out again. The next one may not.
    if (hasFallback()) where[text] = 'left';
    else if (last) end(text, 'failed');
  } else if (!last) {
    // Rejected: the same model gets it again with the reasons.
  } else if (hasFallback()) where[text] = 'left';
  else end(text, 'failed');
};

/** The model answers the call. */
export const answer = (forA: Answer, forB: Answer) => {
  if (model === 2) return;
  handle('a', forA);
  handle('b', forB);
  next();
};

/** The call throws. With a model after it, the texts go there; else they fail with the reason. */
export const fail = () => {
  if (model === 2) return;
  for (const text of ['a', 'b'] as const) {
    if (where[text] !== 'open') continue;
    if (hasFallback()) where[text] = 'left';
    else end(text, 'failed');
  }
  // The batch is over for this model, whatever round it was.
  round = LAST_ROUND;
  next();
};

/** No text ends twice. */
export const endsAtMostOnce = () => ended.a <= 1 && ended.b <= 1;

/** When every model is done, every text has ended: none is lost between the models. */
export const noTextIsLost = () => model !== 2 || (ended.a === 1 && ended.b === 1);

/** A text that ended is never sent to a model again. */
export const decidedStaysDecided = () => !resent;

/** No model is asked more often than the last round allows. */
export const roundsAreBounded = () => round >= 1 && round <= LAST_ROUND;
