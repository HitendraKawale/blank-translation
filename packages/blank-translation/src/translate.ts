import { checkTranslation, type Issue } from './check/check.ts';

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
};

/** Translates a batch and returns the text for each `id`. Leave out an id that could not be translated. */
export type Model = (request: ModelRequest) => Promise<Readonly<Record<string, string>>>;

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
  readonly model: Model;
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
  { model, from, to, instructions }: TranslateOptions,
): Promise<TranslateResult[]> {
  const results: TranslateResult[] = [];
  let open: ModelMessage[] = [...batch];
  for (let attempts = 1; open.length > 0; attempts++) {
    const last = attempts === MAX_ATTEMPTS;
    let answers: Readonly<Record<string, string>>;
    try {
      const request = { from, to, messages: open, ...(instructions ? { instructions } : {}) };
      // A model function can return anything, so the type is only a promise.
      answers = (await model(request)) ?? {};
    } catch (error) {
      // The model helper has its own retries. One failed batch must not lose the others.

      const reason = `the model call failed: ${describeError(error)}`;
      for (const { id, rejected } of open) {
        results.push({ id, status: 'failed', reason, issues: rejected?.issues ?? [], attempts });
      }
      break;
    }
    const again: ModelMessage[] = [];
    for (const message of open) {
      const { id, source, context } = message;
      const target = Object.hasOwn(answers, id) ? answers[id] : undefined;
      if (typeof target !== 'string') {
        if (last) {
          const reason = 'the model gave no answer';
          results.push({ id, status: 'failed', reason, issues: [], attempts });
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
        const status = verdict === 'accept' ? 'accepted' : 'review';
        results.push({ id, status, target, issues, attempts });
      } else if (last) {
        const reason = 'every answer was rejected';
        results.push({ id, status: 'failed', reason, issues, attempts });
      } else again.push({ ...message, rejected: { target, issues } });
    }
    open = again;
  }
  return results;
}

const describeError = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
