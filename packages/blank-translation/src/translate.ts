import { checkTranslation, type Issue } from './check/check.ts';
import { isShortLabel } from './split.ts';

export type SourceMessage = {
  readonly id: string;
  /** The text in message format, such as `Hi <x0>{name}</x0>`. */
  readonly source: string;
  /** Where the text appears or what it means. Helps with short words such as "Open". */
  readonly context?: string;
};

export type ModelMessage = SourceMessage & {
  /** Set when the model's last answer was rejected. */
  readonly rejected?: { readonly target: string; readonly issues: readonly Issue[] };
};

export type ModelRequest = {
  readonly from: string;
  readonly to: string;
  readonly messages: readonly ModelMessage[];
  /** Your own style rules, from the setup file. */
  readonly instructions?: string;
  /** Aborted when the command stops or gives up on this call. Pass it to your HTTP client. */
  readonly signal?: AbortSignal;
  /**
   * True when a later model takes what this one leaves out. A small model can then leave out the
   * texts it would likely get wrong, such as a two-word label that needs its context.
   */
  readonly hasFallback?: boolean;
};

/** Translates a batch and returns the text for each `id`. Leave out an id that could not be translated. */
export type Model = {
  (request: ModelRequest): Promise<Readonly<Record<string, string>>>;
  /** Runs on this computer. The command sends it one batch at a time, without a time limit. */
  readonly local?: boolean;
  /** False for a model that cannot read `context`. A label of one or two words it translates waits for review. */
  readonly usesContext?: boolean;
};

export type TranslateResult =
  | {
      readonly id: string;
      readonly status: 'accepted' | 'review';
      readonly target: string;
      readonly issues: readonly Issue[];
      readonly attempts: number;
    }
  | {
      readonly id: string;
      readonly status: 'failed';
      readonly reason: string;
      readonly issues: readonly Issue[];
      readonly attempts: number;
    };

export type TranslateOptions = {
  /** One model, or several tried in order: a text that one leaves out or gets wrong goes to the next. */
  readonly model: Model | readonly Model[];
  readonly from: string;
  readonly to: string;
  readonly messages: readonly SourceMessage[];
  readonly instructions?: string;
  /** Called after each batch, so that finished work can be saved before the next one. */
  readonly onBatch?: (results: readonly TranslateResult[]) => void | Promise<void>;
};

const BATCH_SIZE = 20;
const PARALLEL = 3;
const MAX_ATTEMPTS = 3;

/** Translates messages and checks every answer. A rejected answer goes back to the model with its issues. */
export async function translateMessages(options: TranslateOptions): Promise<TranslateResult[]> {
  const results: TranslateResult[] = [];
  // Find a source text that can never pass before paying for it.
  const messages = options.messages.filter(({ id, source }) => {
    try {
      checkTranslation({
        source,
        target: source,
        locale: options.from,
        sourceLocale: options.from,
      });
      return true;
    } catch (error) {
      results.push({ id, status: 'failed', reason: describeError(error), issues: [], attempts: 0 });
      return false;
    }
  });

  const batches: SourceMessage[][] = [];
  for (let i = 0; i < messages.length; i += BATCH_SIZE)
    batches.push(messages.slice(i, i + BATCH_SIZE));

  const worker = async () => {
    for (let batch = batches.shift(); batch; batch = batches.shift()) {
      const done = await translateBatch(batch, options);
      results.push(...done);
      await options.onBatch?.(done);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  const order = new Map(options.messages.map((message, index) => [message.id, index]));
  return results.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

async function translateBatch(
  batch: readonly SourceMessage[],
  options: TranslateOptions,
): Promise<TranslateResult[]> {
  const models: readonly Model[] = Array.isArray(options.model) ? options.model : [options.model];
  const results: TranslateResult[] = [];
  const attempts = new Map<string, number>();
  let open: ModelMessage[] = [...batch];
  for (const [index, model] of models.entries()) {
    if (!open.length) break;
    open = await askModel(open, model, index < models.length - 1, options, results, attempts);
  }
  return results;
}

/**
 * Asks one model until every text is saved or failed. With a model after it, a text that this one
 * leaves out, gets rejected three times, or loses to an error is returned for the next model.
 */
async function askModel(
  start: readonly ModelMessage[],
  model: Model,
  hasFallback: boolean,
  { from, to, instructions }: TranslateOptions,
  results: TranslateResult[],
  attempts: Map<string, number>,
): Promise<ModelMessage[]> {
  const left: ModelMessage[] = [];
  let open = [...start];
  for (let round = 1; open.length > 0; round++) {
    const last = round === MAX_ATTEMPTS;
    for (const { id } of open) attempts.set(id, (attempts.get(id) ?? 0) + 1);
    const tries = (id: string) => attempts.get(id) ?? round;
    let answers: Readonly<Record<string, string>>;
    try {
      const request = {
        from,
        to,
        messages: open,
        ...(instructions ? { instructions } : {}),
        ...(hasFallback ? { hasFallback } : {}),
      };
      // A model function can return anything, so the type is only a promise.
      answers = (await model(request)) ?? {};
    } catch (error) {
      // The model helper has its own retries. One failed batch must not lose the others.
      if (hasFallback) return [...left, ...open];
      const reason = `the model call failed: ${describeError(error)}`;
      for (const { id, rejected } of open) {
        results.push({
          id,
          status: 'failed',
          reason,
          issues: rejected?.issues ?? [],
          attempts: tries(id),
        });
      }
      break;
    }
    const again: ModelMessage[] = [];
    for (const message of open) {
      const { id, source, context, rejected } = message;
      const target = Object.hasOwn(answers, id) ? answers[id] : undefined;
      if (typeof target !== 'string') {
        // A model that leaves a text out once will leave it out again. The next one may not.
        if (hasFallback) left.push(message);
        else if (last && rejected) {
          const reason = 'every answer was rejected';
          results.push({
            id,
            status: 'failed',
            reason,
            issues: rejected.issues,
            attempts: tries(id),
          });
        } else if (last) {
          const reason = 'the model gave no answer';
          results.push({ id, status: 'failed', reason, issues: [], attempts: tries(id) });
        } else again.push(message);
        continue;
      }
      const { verdict, issues } = checkTranslation({
        source,
        target,
        locale: to,
        sourceLocale: from,
        ...(context ? { context } : {}),
      });
      if (verdict !== 'reject') {
        // "Search messages" became "search shipments" in Polish: a correct sentence with the wrong sense.
        const guessed = model.usesContext === false && isShortLabel(source);
        const all: Issue[] = guessed
          ? [
              ...issues,
              {
                severity: 'review',
                code: 'no-context',
                detail: 'a short label translated without its context',
              },
            ]
          : [...issues];
        const status = verdict === 'accept' && !guessed ? 'accepted' : 'review';
        results.push({ id, status, target, issues: all, attempts: tries(id) });
      } else if (!last) again.push({ ...message, rejected: { target, issues } });
      else if (hasFallback) left.push({ ...message, rejected: { target, issues } });
      else {
        const reason = 'every answer was rejected';
        results.push({ id, status: 'failed', reason, issues, attempts: tries(id) });
      }
    }
    open = again;
  }
  return left;
}

const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
