// A model of takeLock and releaseLock in src/cli/store.ts, checked with tla-ts: `npx tla models/lock.tla.ts`.
// Two runs, A and B, start while a lock from a killed run is on disk. Each step below is one file
// system call, so the checker tries every order in which the two runs can make them.

type Run = 'A' | 'B';
type Owner = 'none' | 'dead' | Run;
type Step = 'link' | 'read' | 'stale' | 'recheck' | 'remove' | 'inside' | 'held' | 'done';

/** Who the lock file names. "dead" is a process that was killed while it held the lock. */
let lock: Owner = 'dead';
/** The second lock that a run takes before it removes a stale one, so that only one run removes it. */
let breaker: 'none' | Run = 'none';
const step: { A: Step; B: Step } = { A: 'link', B: 'link' };
const seen: { A: Owner; B: Owner } = { A: 'none', B: 'none' };

/** link(ready, path): fails when a lock file exists. */
export const link = (run: Run) => {
  if (step[run] !== 'link') return;
  if (lock === 'none') {
    lock = run;
    step[run] = 'inside';
  } else step[run] = 'read';
};

/** readFile(path): a live owner means the lock is held; a dead or missing one means it is stale. */
export const read = (run: Run) => {
  if (step[run] !== 'read') return;
  seen[run] = lock;
  step[run] = lock === 'A' || lock === 'B' ? 'held' : 'stale';
};

/** link(ready, path + '.break'): only one run at a time may remove a stale lock. */
export const takeBreaker = (run: Run) => {
  if (step[run] !== 'stale') return;
  if (breaker === 'none') {
    breaker = run;
    step[run] = 'recheck';
  } else step[run] = 'link';
};

/** readFile(path) again, while holding the breaker: another run may have replaced the lock already. */
export const recheck = (run: Run) => {
  if (step[run] !== 'recheck') return;
  seen[run] = lock;
  step[run] = 'remove';
};

/**
 * rm(path) only when the second read still names a dead owner, then rm(breaker), then link again.
 * A missing lock is not removed: another run may have taken it since, and rm would delete theirs.
 * The checker found that case. A dead lock cannot change in between, because only the breaker's
 * holder removes one.
 */
export const remove = (run: Run) => {
  if (step[run] !== 'remove') return;
  if (seen[run] === 'dead') lock = 'none';
  breaker = 'none';
  step[run] = 'link';
};

/** releaseLock: the run that holds the lock removes it. */
export const release = (run: Run) => {
  if (step[run] !== 'inside') return;
  lock = 'none';
  step[run] = 'done';
};

/** Never two runs inside at once. */
export const oneRunInside = () => !(step.A === 'inside' && step.B === 'inside');

/** A run inside is the owner the lock file names. */
export const insideOwnsTheLock = () =>
  (step.A !== 'inside' || lock === 'A') && (step.B !== 'inside' || lock === 'B');
