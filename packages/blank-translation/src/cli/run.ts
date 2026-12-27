import { Cause, Effect, Exit, Runtime } from 'effect';

/**
 * Runs a command to its exit code: 0 done, 1 failed, 2 a setup problem, 130 interrupted.
 *
 * Ctrl+C and SIGTERM interrupt the command, so every finalizer runs: the lock is released and running model
 * calls are aborted. A failure prints its message once. A defect, which is our bug, prints its stack.
 */
export const runCommand = <E extends { readonly message: string }>(
  program: Effect.Effect<boolean, E>,
): Promise<number> =>
  new Promise((resolve) => {
    const runMain = Runtime.makeRunMain(({ fiber, teardown }) => {
      const interrupt = () => fiber.interruptUnsafe(fiber.id);
      process.once('SIGINT', interrupt);
      process.once('SIGTERM', interrupt);
      fiber.addObserver((exit) => {
        process.removeListener('SIGINT', interrupt);
        process.removeListener('SIGTERM', interrupt);
        if (Exit.isSuccess(exit)) resolve(exit.value ? 0 : 1);
        else teardown(exit, resolve);
      });
    });
    runMain(
      program.pipe(
        Effect.tapError((error) => Effect.sync(() => console.error(error.message))),
        Effect.tapDefect((defect) =>
          Effect.sync(() => console.error(Cause.pretty(Cause.die(defect)))),
        ),
      ),
      { disableErrorReporting: true },
    );
  });
