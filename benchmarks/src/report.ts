import type { Language } from './case.ts';
import type { CaseResult, LanguageRun, Usage } from './runner.ts';

/** One engine and language, as saved in `results/<engine>/<language>.json`. */
export type ResultFile = {
  readonly engine: string;
  readonly model: string;
  readonly language: Language;
  readonly date: string;
  readonly machine: string;
  /** Sentences per reference set. */
  readonly sample: number;
  /** Why this engine has no result for the language, such as a missing Opus-MT model. */
  readonly unavailable?: string;
  readonly modelMB?: number;
  readonly peakMemoryMB?: number;
  readonly run?: LanguageRun;
};

/** App sizes for the cost table. 40 characters is an assumed average for interface text, not a measurement. */
const APP_SIZES = [300, 3000, 30000] as const;
const CHARACTERS_PER_MESSAGE = 40;

/** The results as a Markdown page: quality, cost, failures. */
export function renderReport(files: readonly ResultFile[]): string {
  const engines = [...new Set(files.map((f) => f.engine))].sort();
  const out: string[] = ['# Benchmark results', ''];
  const machines = [...new Set(files.map((f) => f.machine))];
  const dates = [...new Set(files.map((f) => f.date))].sort();
  out.push(
    `Measured on ${machines.join('; ')}, on ${dates.join(', ')}. Written by \`pnpm bench\`; see the README next to this folder for what each number means.`,
    '',
  );
  for (const engine of engines) {
    const runs = files.filter((f) => f.engine === engine).sort(byLanguage);
    out.push(
      `## ${engine}`,
      '',
      `Model: \`${runs[0]?.model.replace(/-[a-z]+$/, '-*') ?? ''}\`.`,
      '',
    );
    out.push(...summary(runs), '', ...cost(runs), '', ...bySuite(runs), '', ...register(runs), '');
  }
  out.push(...wrong(files));
  return `${out.join('\n').trimEnd()}\n`;
}

function summary(runs: readonly ResultFile[]): string[] {
  const rows = [
    '| Language | Translated | Accepted | Checks passed | Accepted but wrong | chrF general | chrF legal |',
    '| --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const file of runs) {
    if (!file.run) {
      rows.push(
        `| ${file.language} | ${file.unavailable?.split(':')[0] ?? 'no result'} | | | | | |`,
      );
      continue;
    }
    const { cases, references } = file.run;
    const translated = cases.filter((c) => c.status !== 'left-out' && c.status !== 'error');
    const accepted = cases.filter((c) => c.status === 'accepted');
    const checks = cases.flatMap((c) => c.checks);
    const chrf = (name: string) => references.find((r) => r.name === name)?.chrF.toFixed(1) ?? '';
    rows.push(
      `| ${file.language} | ${ratio(translated.length, cases.length)} | ${ratio(accepted.length, cases.length)} | ${ratio(checks.filter((c) => c.pass).length, checks.length)} | ${accepted.filter(isWrong).length} of ${accepted.length} | ${chrf('flores')} | ${chrf('dgt')} |`,
    );
  }
  return [
    '"Translated": texts the model took; the rest go to the next model in the list or wait for a person. "Accepted": saved without review. "Accepted but wrong": accepted by the checker, yet a check below failed, so it would ship.',
    '',
    ...rows,
  ];
}

function cost(runs: readonly ResultFile[]): string[] {
  const measured = runs.filter((f): f is ResultFile & { run: LanguageRun } => f.run !== undefined);
  if (!measured.length) return [];
  const rows = [
    '| Language | Load, s | Wall s per 1,000 characters | CPU s per 1,000 characters | Peak memory, MB | Model on disk, MB |',
    '| --- | --- | --- | --- | --- | --- |',
  ];
  let wall = 0;
  let cpu = 0;
  let count = 0;
  for (const file of measured) {
    // A run without reference sentences (--sample 0) has no rate, and stays out of the projection.
    const rate = perThousand(file.run.references.map((r) => r.usage));
    if (rate) {
      wall += rate.wall;
      cpu += rate.cpu;
      count++;
    }
    rows.push(
      `| ${file.language} | ${file.run.load.wallSeconds.toFixed(1)} | ${rate?.wall.toFixed(1) ?? ''} | ${rate?.cpu.toFixed(1) ?? ''} | ${file.peakMemoryMB ?? ''} | ${file.modelMB ?? ''} |`,
    );
  }
  if (!count)
    return [
      '### Cost',
      '',
      ...rows,
      '',
      'No reference sentences were translated, so there is no rate to project.',
    ];
  const all = count === 1 ? '1 language' : `${count} languages`;
  const projection = [
    `| Messages | Wall time, 1 language | Wall time, ${all} | CPU hours, ${all} |`,
    '| --- | --- | --- | --- |',
    ...APP_SIZES.map((messages) => {
      const thousands = (messages * CHARACTERS_PER_MESSAGE) / 1000;
      const oneWall = (thousands * wall) / count;
      return `| ${messages.toLocaleString('en')} | ${duration(oneWall)} | ${duration(thousands * wall)} | ${((thousands * cpu) / 3600).toFixed(2)} |`;
    }),
  ];
  return [
    '### Cost',
    '',
    'Rates come from the reference sentences, after the model is loaded. Load time is paid once per run and language. Wall time depends on what else the machine is doing; CPU time is the steadier number. A language whose wall time is far above the others with a similar CPU time was slowed by other work.',
    '',
    ...rows,
    '',
    `A whole app translated from nothing, at an assumed ${CHARACTERS_PER_MESSAGE} characters per message. Later runs translate only new and changed text.`,
    '',
    ...projection,
  ];
}

function bySuite(runs: readonly ResultFile[]): string[] {
  const measured = runs.filter((f) => f.run);
  const suites = [...new Set(measured.flatMap((f) => f.run?.cases.map((c) => c.suite) ?? []))];
  if (!suites.length) return [];
  const rows = [
    `| Suite | ${measured.map((f) => f.language).join(' | ')} |`,
    `| --- |${measured.map(() => ' --- |').join('')}`,
  ];
  for (const suite of suites) {
    const cells = measured.map((f) => {
      const cases = f.run?.cases.filter((c) => c.suite === suite) ?? [];
      const checks = cases.flatMap((c) => c.checks);
      const taken = cases.filter((c) => c.status === 'accepted' || c.status === 'review').length;
      return checks.length
        ? `${ratio(checks.filter((c) => c.pass).length, checks.length)}`
        : `${taken} of ${cases.length} saved`;
    });
    rows.push(`| ${suite} | ${cells.join(' | ')} |`);
  }
  return [
    '### Checks passed by suite',
    '',
    'A suite without checks shows how many of its texts were saved.',
    '',
    ...rows,
  ];
}

// The formal and informal "you", as whole words.
const FORMS: Partial<Record<Language, { formal: RegExp; informal: RegExp }>> = {
  de: {
    formal: /(?<!\p{L})(Sie|Ihr|Ihre|Ihnen|Ihren|Ihrem|Ihrer|Ihres)(?!\p{L})/u,
    informal: /(?<!\p{L})(du|dich|dir|dein|deine|deinen|deinem|deiner|deines)(?!\p{L})/iu,
  },
  fr: {
    formal: /(?<!\p{L})(vous|votre|vos)(?!\p{L})/iu,
    informal: /(?<!\p{L})(tu|toi|ton|ta|tes)(?!\p{L})/iu,
  },
  ru: {
    formal: /(?<!\p{L})(вы|вас|вам|вами|ваш\p{L}*)(?!\p{L})/iu,
    informal: /(?<!\p{L})(ты|тебя|тебе|тобой|тво\p{L}+)(?!\p{L})/iu,
  },
};

function register(runs: readonly ResultFile[]): string[] {
  const rows = ['| Language | Formal | Informal | Both in one text |', '| --- | --- | --- | --- |'];
  for (const file of runs) {
    const forms = FORMS[file.language];
    if (!forms || !file.run) continue;
    let formal = 0;
    let informal = 0;
    let both = 0;
    for (const { target } of file.run.cases) {
      if (!target) continue;
      const f = forms.formal.test(target);
      const i = forms.informal.test(target);
      if (f && i) both++;
      else if (f) formal++;
      else if (i) informal++;
    }
    rows.push(`| ${file.language} | ${formal} | ${informal} | ${both} |`);
  }
  if (rows.length === 2) return [];
  return [
    '### Form of "you"',
    '',
    'Texts that address the reader formally or informally. An app should use one form.',
    '',
    ...rows,
  ];
}

function wrong(files: readonly ResultFile[]): string[] {
  const rows = [
    '| Engine | Language | Case | Failed check | Translation |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const file of [...files].sort(byLanguage)) {
    for (const c of file.run?.cases ?? []) {
      if (!isWrong(c)) continue;
      const failed = c.checks.filter((check) => !check.pass).map((check) => check.check);
      rows.push(
        `| ${file.engine} | ${file.language} | ${c.suite}/${c.id} | ${failed.join('; ')} | ${cell(c.target ?? '')} |`,
      );
    }
  }
  if (rows.length === 2) return [];
  return [
    '## Accepted but wrong',
    '',
    'Every translation the checker accepted although a check failed. These would ship without review.',
    '',
    ...rows,
  ];
}

const isWrong = (c: CaseResult) => c.status === 'accepted' && c.checks.some((check) => !check.pass);

function perThousand(usages: readonly Usage[]): { wall: number; cpu: number } | undefined {
  const characters = usages.reduce((sum, u) => sum + u.characters, 0);
  if (!characters) return undefined;
  const wall = usages.reduce((sum, u) => sum + u.wallSeconds, 0);
  const cpu = usages.reduce((sum, u) => sum + u.cpuSeconds, 0);
  return { wall: (wall * 1000) / characters, cpu: (cpu * 1000) / characters };
}

const ratio = (part: number, whole: number) =>
  whole ? `${Math.round((100 * part) / whole)}% (${part}/${whole})` : '';

function duration(seconds: number): string {
  if (seconds < 90) return `${Math.round(seconds)} s`;
  if (seconds < 5400) return `${Math.round(seconds / 60)} min`;
  return `${(seconds / 3600).toFixed(1)} h`;
}

const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\n/g, ' ');

const byLanguage = (a: ResultFile, b: ResultFile) =>
  a.engine.localeCompare(b.engine) || a.language.localeCompare(b.language);
