import { EDITOR_PATH } from '../editor-path.ts';
import { NEAT_ANNOTATIONS } from './neat-annotations.ts';
import { STYLES } from './styles.ts';

// The editor in the page: a toolbar, notes drawn next to the texts that need a person, and a popover
// to edit a text where it appears. Plain DOM, so it does not depend on the app's React version.

type Issue = { severity: 'review' | 'reject'; code: string; detail: string };
type Case = { key: string; label: string; source: string; value: string };
type Fields =
  { kind: 'text'; value: string } | { kind: 'choice'; name: string; choice: string; cases: Case[] };
type Text = {
  id: string;
  source: string;
  context?: string;
  places: string[];
  elements: { id: number; name: string; label: string }[];
  state: 'accepted' | 'review' | 'missing';
  issues: Issue[];
  fields: Fields;
};
type State = { sourceLocale: string; locale: string; direction: 'ltr' | 'rtl'; texts: Text[] };
type Item = { element: Element; text: Text };

const ISSUES: Record<string, string> = {
  malformed: 'the format is broken',
  'no-words': 'no words',
  untranslated: 'still the source text',
  unchanged: 'same as the source',
  'wrong-script': 'letters from another script',
  commentary: 'reads like a note',
  'context-leaked': 'context copied in',
  repetition: 'words repeat',
  'too-long': 'much longer than the source',
  'value-lost': 'a link, address or number changed',
  'term-missing': 'a glossary word is missing',
  'date-order': "a date in the source's order",
  'no-context': 'translated without context',
  'choice-lost': 'a plural or select is missing',
  'case-missing': 'a case is missing',
  'case-unknown': 'a case this language lacks',
  'variable-lost': 'a variable is missing',
  'variable-unknown': 'a variable the source lacks',
  'variable-repeated': 'a variable repeats',
  'tag-lost': 'an element is missing',
  'tag-unknown': 'an element the source lacks',
  'tag-emptied': 'an element lost its words',
  'tag-split': 'an element is split',
  'tag-moved': 'an element moved',
};

const ICONS = {
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4',
  notes:
    'M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  previous: 'M6 15l6-6 6 6',
  next: 'M6 9l6 6 6-6',
  hide: 'M6 6l12 12M18 6 6 18',
};

const MAC = /Mac|iPhone|iPad/.test(navigator.userAgent);

/** Puts the editor on the page for one language. Returns the function that removes it again. */
export function mountEditor({
  locale,
  sourceLocale,
}: {
  locale: string;
  sourceLocale: string;
}): () => void {
  injectStyles();
  const root = node('div', { class: 'bte', 'data-blank-translation-editor': '' });
  const notes = node('div', { class: 'bte-notes', 'aria-hidden': 'true' });
  const hover = node('div', { class: 'bte-hover', hidden: '' });
  const live = node('div', { class: 'bte-hidden', role: 'status', 'aria-live': 'polite' });
  root.append(notes, hover, live);
  document.body.append(root);

  let data: State | null = null;
  let items: Item[] = [];
  let editing = false;
  let showNotes = true;
  let collapsed = false;
  let open: { item: Item; panel: HTMLElement; close: () => void } | null = null;
  let frame = 0;
  let stopped = false;
  const isSource = locale === sourceLocale;

  // ---- toolbar ----
  const bar = node('div', {
    class: 'bte-bar',
    role: 'toolbar',
    'aria-label': 'Translation editor',
  });
  const editButton = iconButton(ICONS.edit, 'Edit texts on this page', () => setEditing(!editing));
  const notesButton = iconButton(ICONS.notes, 'Show notes', () => {
    showNotes = !showNotes;
    notesButton.setAttribute('aria-pressed', String(showNotes));
    draw();
  });
  notesButton.setAttribute('aria-pressed', 'true');
  const previous = iconButton(ICONS.previous, 'Previous text to check', () => step(-1));
  const next = iconButton(ICONS.next, 'Next text to check', () => step(1));
  const count = node('span', { class: 'bte-count' });
  const language = node('button', { class: 'bte-language', type: 'button' });
  language.textContent = languageName(locale);
  language.addEventListener('click', () => setCollapsed(!collapsed));
  const hide = iconButton(ICONS.hide, 'Hide the editor', () => setCollapsed(true));
  bar.append(
    editButton,
    notesButton,
    node('span', { class: 'bte-gap' }),
    previous,
    count,
    next,
    node('span', { class: 'bte-gap' }),
    language,
    hide,
  );
  root.append(bar);

  if (isSource) {
    for (const button of [editButton, notesButton, previous, next]) button.disabled = true;
    language.title = `${languageName(locale)} is the source language. Switch the app to a translation to edit it.`;
    count.textContent = '';
  }

  function setCollapsed(value: boolean) {
    collapsed = value;
    bar.classList.toggle('bte-collapsed', collapsed);
    language.setAttribute(
      'aria-label',
      collapsed ? 'Show the translation editor' : `${languageName(locale)}. Hide the editor`,
    );
    if (collapsed) {
      setEditing(false);
      open?.close();
    }
    draw();
  }

  function setEditing(value: boolean) {
    editing = value && !isSource;
    editButton.setAttribute('aria-pressed', String(editing));
    document.documentElement.classList.toggle('bte-editing', editing);
    if (!editing) hover.hidden = true;
  }
  setEditing(false);

  // ---- data ----
  async function load(): Promise<void> {
    if (isSource) return;
    const answer = await request<State>(`state?locale=${encodeURIComponent(locale)}`);
    if (stopped) return;
    if (!answer.ok) {
      language.title = answer.data.message ?? 'The editor is not running. Restart the dev server.';
      return;
    }
    data = answer.data;
    scan();
  }

  let refreshed = 0;
  function scan() {
    if (!data) return;
    // By key first: one source can be two texts with different contexts.
    const byId = new Map(data.texts.map((text) => [text.id, text]));
    const bySource = new Map(data.texts.map((text) => [text.source, text]));
    items = [];
    let unknown = false;
    for (const element of document.querySelectorAll('bt-t[data-bt-source]')) {
      if (root.contains(element)) continue;
      const id = element.getAttribute('data-bt-id');
      const text = id ? byId.get(id) : bySource.get(element.getAttribute('data-bt-source') ?? '');
      if (text) items.push({ element, text });
      else unknown = true;
    }
    // A text added while the page runs, through a hot reload, is not in the state yet. Ask again,
    // at most once a second, so a page that keeps changing does not flood the editor.
    if (unknown && Date.now() - refreshed > 1000) {
      refreshed = Date.now();
      setTimeout(load, 300);
    }
    draw();
  }

  /** The box of a text on screen, or null when it is hidden. */
  const visible = ({ element }: Item): DOMRect | null => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const rect = range.getBoundingClientRect();
    return rect.width || rect.height ? rect : null;
  };
  const needing = () => items.filter((item) => stateOf(item.text) !== 'accepted' && visible(item));

  // ---- drawing ----
  function draw() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const list = needing();
      count.textContent = isSource || list.length === 0 ? '' : String(list.length);
      count.setAttribute(
        'aria-label',
        `${list.length} ${list.length === 1 ? 'text' : 'texts'} to check on this page`,
      );
      previous.disabled = next.disabled = isSource || list.length === 0;
      notes.replaceChildren();
      if (showNotes && !collapsed) {
        for (const item of list) {
          const rect = visible(item);
          if (!rect) continue;
          const state = stateOf(item.text);
          const note = node('span', {
            class: `ann ${sideFor(rect)} ${state === 'broken' ? 'ann-red' : state === 'missing' ? 'ann-purple' : 'ann-amber'}`,
            'data-note': noteFor(item.text),
          });
          place(note, rect);
          notes.append(note);
        }
      }
      if (open) positionPanel(open.panel, open.item);
    });
  }

  /**
   * Where a note fits without covering other words: to the right when that space is empty, else
   * below, else above. The notes take no space in the page, so an empty spot is the only safe one.
   */
  function sideFor(rect: DOMRect): string {
    const free = (x: number, y: number) => {
      if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false;
      const target = document.elementFromPoint(x, y);
      if (!target || root.contains(target)) return true;
      if (target.matches('button, input, textarea, select, img, svg, video, canvas, a'))
        return false;
      return ![...target.childNodes].some(
        (child) => child.nodeType === 3 && child.textContent?.trim(),
      );
    };
    const middle = rect.top + rect.height / 2;
    if ([40, 110, 180].every((dx) => free(rect.right + dx, middle))) return 'ann-w';
    const xs = [
      rect.left + rect.width / 2 - 60,
      rect.left + rect.width / 2,
      rect.left + rect.width / 2 + 60,
    ];
    if (xs.every((x) => free(x, rect.bottom + 48))) return 'ann-n';
    if (xs.every((x) => free(x, rect.top - 48))) return 'ann-s';
    return rect.bottom + 70 < window.innerHeight ? 'ann-n' : 'ann-s';
  }

  function noteFor(text: Text): string {
    const state = stateOf(text);
    if (state === 'missing') return 'not translated';
    const first = text.issues.find((i) => i.severity === 'reject') ?? text.issues[0];
    if (state === 'broken' && first) return ISSUES[first.code] ?? first.code;
    return first ? `check: ${ISSUES[first.code] ?? first.code}` : 'to review';
  }

  // ---- edit mode: point at a text ----
  function itemAt(x: number, y: number): Item | null {
    const target = document.elementFromPoint(x, y);
    if (!target || root.contains(target)) return null;
    let best: { item: Item; area: number } | null = null;
    for (const item of items) {
      if (
        !(target === item.element || target.contains(item.element) || item.element.contains(target))
      )
        continue;
      const range = document.createRange();
      range.selectNodeContents(item.element);
      for (const rect of range.getClientRects()) {
        if (x < rect.left - 2 || x > rect.right + 2 || y < rect.top - 2 || y > rect.bottom + 2)
          continue;
        const area = rect.width * rect.height;
        if (!best || area < best.area) best = { item, area };
      }
    }
    return best?.item ?? null;
  }

  const onMove = (event: PointerEvent) => {
    if (!editing || open) return;
    const item = itemAt(event.clientX, event.clientY);
    const rect = item && visible(item);
    hover.hidden = !rect;
    if (rect) place(hover, rect, 3);
  };
  const onClick = (event: MouseEvent) => {
    if (!editing || root.contains(event.target as Node)) return;
    const item = itemAt(event.clientX, event.clientY);
    if (!item) return;
    // A text inside a link or a button: edit it instead of following it.
    event.preventDefault();
    event.stopPropagation();
    edit(item);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    if (open) open.close();
    else if (editing) setEditing(false);
  };

  function step(direction: 1 | -1) {
    const list = needing().sort((a, b) => (visible(a)?.top ?? 0) - (visible(b)?.top ?? 0));
    if (!list.length) return;
    // The element, not the key: one text can be on the page twice, and the arrows must pass both.
    const at = open ? list.findIndex((item) => item.element === open?.item.element) : -1;
    const item = list[(at + direction + list.length) % list.length] ?? list[0];
    if (!item) return;
    (item.element.firstElementChild ?? item.element.parentElement)?.scrollIntoView({
      block: 'center',
    });
    edit(item);
  }

  // ---- the popover ----
  function edit(item: Item) {
    open?.close();
    if (!data) return;
    const { text } = item;
    const state = data;
    const panel = node('div', {
      class: 'bte-panel',
      role: 'dialog',
      'aria-label': 'Edit translation',
    });
    const returnFocus = document.activeElement as HTMLElement | null;
    const choice = text.fields.kind === 'choice';
    const cases: Case[] =
      text.fields.kind === 'choice'
        ? text.fields.cases
        : [{ key: '', label: languageName(locale), source: text.source, value: text.fields.value }];

    const source = node('p', { class: 'bte-source', lang: state.sourceLocale });
    source.innerHTML = chips(
      choice ? ((cases.find((c) => c.key === 'other') ?? cases[0])?.source ?? '') : text.source,
    );
    const context = text.context ? node('p', { class: 'bte-context' }) : null;
    if (context) context.textContent = text.context ?? '';

    const editors: { key: string; area: HTMLTextAreaElement }[] = [];
    const fields = node('div', { class: 'bte-fields' });
    for (const [index, field] of cases.entries()) {
      const id = `bte-field-${index}`;
      const backdrop = node('div', {
        class: 'bte-backdrop',
        'aria-hidden': 'true',
        dir: state.direction,
      });
      const area = node('textarea', {
        id,
        rows: '1',
        lang: locale,
        dir: state.direction,
        spellcheck: 'true',
        'aria-describedby': 'bte-issues',
      });
      area.value = field.value;
      const sync = () => {
        backdrop.innerHTML = chips(area.value);
        area.style.height = 'auto';
        area.style.height = `${area.scrollHeight}px`;
      };
      area.addEventListener('input', () => {
        sync();
        check();
      });
      area.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
          event.preventDefault();
          save(true);
        }
      });
      editors.push({ key: field.key, area });
      const label = node('label', { for: id });
      label.textContent = choice ? field.label : 'Translation';
      const said = choice
        ? node('p', { class: 'bte-case-source', lang: state.sourceLocale })
        : null;
      if (said) said.innerHTML = chips(field.source);
      const wrap = node('div', { class: 'bte-field' });
      wrap.append(label);
      if (said) wrap.append(said);
      const box = node('div', { class: 'bte-editor' });
      box.append(backdrop, area);
      wrap.append(box);
      fields.append(wrap);
      queueMicrotask(sync);
    }

    let lastArea = editors[0]?.area;
    for (const { area } of editors) area.addEventListener('focus', () => (lastArea = area));
    const tools = text.elements.length
      ? node('div', { class: 'bte-tools', role: 'toolbar', 'aria-label': 'Elements' })
      : null;
    for (const element of text.elements) {
      const empty = new RegExp(`<x${element.id}\\s*/>`).test(text.source);
      const button = node('button', {
        type: 'button',
        class: 'bte-tool',
        'aria-label': empty
          ? `Insert x${element.id}, the ${element.label}`
          : `Wrap the selected words in x${element.id}, the ${element.label}`,
      });
      const chip = node('span', {
        class: 'bte-chip',
        'data-tag': String(element.id % 6),
        'aria-hidden': 'true',
      });
      chip.textContent = `x${element.id}`;
      const name = node('span', { 'aria-hidden': 'true' });
      name.textContent = element.label;
      button.append(chip, name);
      button.addEventListener('mousedown', (event) => event.preventDefault());
      button.addEventListener('click', () => {
        const area = lastArea;
        if (!area) return;
        const { selectionStart: start, selectionEnd: end } = area;
        const inner = area.value.slice(start, end);
        const opening = `<x${element.id}>`;
        area.focus();
        area.setRangeText(
          empty ? `<x${element.id}/>` : `${opening}${inner}</x${element.id}>`,
          start,
          end,
          'end',
        );
        if (!empty && !inner)
          area.setSelectionRange(start + opening.length, start + opening.length);
        area.dispatchEvent(new Event('input'));
      });
      tools?.append(button);
    }

    const issues = node('div', { class: 'bte-issues', id: 'bte-issues' });
    const status = node('span', { class: 'bte-status' });
    const later = node('button', { type: 'button', class: 'bte-secondary' });
    later.textContent = 'Later';
    later.title = 'Save it, but keep it in the review queue';
    const approve = node('button', { type: 'button', class: 'bte-primary' });
    approve.append('Approve');
    const keys = node('kbd', { 'aria-hidden': 'true' });
    keys.textContent = MAC ? '⌘↵' : 'Ctrl ↵';
    approve.append(keys);
    later.addEventListener('click', () => save(false));
    approve.addEventListener('click', () => save(true));
    const actions = node('div', { class: 'bte-actions' });
    actions.append(status, later, approve);

    const parts: (HTMLElement | null)[] = [source, context, tools, fields, issues, actions];
    panel.append(...parts.filter((part): part is HTMLElement => part !== null));
    root.append(panel);
    showIssues(text.issues);
    hover.hidden = true;
    const close = () => {
      panel.remove();
      if (open?.panel === panel) open = null;
      returnFocus?.focus?.();
      draw();
    };
    open = { item, panel, close };
    positionPanel(panel, item);
    queueMicrotask(() => editors[0]?.area.focus());

    function edited() {
      if (text.fields.kind === 'text') return { id: text.id, target: editors[0]?.area.value ?? '' };
      return {
        id: text.id,
        cases: Object.fromEntries(editors.map(({ key, area }) => [key, area.value])),
      };
    }

    function showIssues(list: Issue[]) {
      issues.replaceChildren(
        ...list.map((issue) => {
          const row = node('p', { class: 'bte-issue', 'data-severity': issue.severity });
          const what = node('strong', {});
          what.textContent = issue.severity === 'reject' ? 'Fix' : 'Check';
          const detail = node('code', {});
          detail.textContent = issue.detail;
          row.append(what, ` ${ISSUES[issue.code] ?? issue.code}: `, detail);
          return row;
        }),
      );
      positionPanel(panel, item);
    }

    let timer = 0;
    let run = 0;
    function check() {
      clearTimeout(timer);
      status.textContent = '';
      timer = window.setTimeout(async () => {
        const mine = ++run;
        const answer = await request<{ issues: Issue[] }>(
          `check?locale=${encodeURIComponent(locale)}`,
          edited(),
        );
        if (mine === run && answer.ok) showIssues(answer.data.issues);
      }, 250);
    }

    async function save(approved: boolean) {
      clearTimeout(timer);
      run++;
      // What is sent is what gets saved: no typing in between that the close below would lose.
      const controls = [...panel.querySelectorAll('textarea, button')] as (
        | HTMLTextAreaElement
        | HTMLButtonElement
      )[];
      for (const control of controls) control.disabled = true;
      const answer = await request<{ issues: Issue[]; state: Text['state']; message?: string }>(
        `save?locale=${encodeURIComponent(locale)}`,
        { ...edited(), approve: approved },
      );
      for (const control of controls) control.disabled = false;
      if (answer.status === 422) {
        showIssues(answer.data.issues);
        status.textContent = 'Fix the marked problems first.';
        return;
      }
      if (!answer.ok) {
        status.textContent = answer.data.message ?? 'Not saved.';
        return;
      }
      live.textContent = approved ? 'Approved.' : 'Saved for later.';
      // Only this save's own popover. The person may have opened another text while it ran.
      const stillMine = open?.panel === panel;
      if (stillMine) close();
      // The dev server reloads the locale file, and the page shows the new words. The fresh state
      // decides what comes next, because the open text may be older than the page.
      await load();
      if (
        approved &&
        stillMine &&
        open === null &&
        needing().some((o) => o.element !== item.element)
      ) {
        step(1);
      }
    }
  }

  function positionPanel(panel: HTMLElement, item: Item) {
    const rect = visible(item);
    if (!rect) return;
    const width = Math.min(400, window.innerWidth - 24);
    panel.style.width = `${width}px`;
    const height = panel.offsetHeight;
    const below = rect.bottom + 10 + height < window.innerHeight - 70;
    const top = below ? rect.bottom + 10 : Math.max(12, rect.top - 10 - height);
    const left = Math.min(Math.max(12, rect.left), window.innerWidth - width - 12);
    panel.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }

  // ---- lifecycle ----
  const observer = new MutationObserver((records) => {
    if (records.every((record) => root.contains(record.target))) return;
    scan();
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['data-bt-source'],
  });
  const redraw = () => draw();
  window.addEventListener('scroll', redraw, { capture: true, passive: true });
  window.addEventListener('resize', redraw);
  document.addEventListener('pointermove', onMove, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKey);
  load();

  return () => {
    stopped = true;
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', redraw, { capture: true });
    window.removeEventListener('resize', redraw);
    document.removeEventListener('pointermove', onMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKey);
    document.documentElement.classList.remove('bte-editing');
    root.remove();
  };
}

function stateOf(text: Text): Text['state'] | 'broken' {
  return text.issues.some((issue) => issue.severity === 'reject') ? 'broken' : text.state;
}

// In Next.js the plugin puts the editor's address here, and the page calls 127.0.0.1 directly. In
// Vite the dev server answers on the app's own address, at EDITOR_PATH.
declare const process: { readonly env: Readonly<Record<string, string | undefined>> };
function editorBase(): string {
  try {
    return process.env.BLANK_TRANSLATION_EDITOR_URL || EDITOR_PATH;
  } catch {
    return EDITOR_PATH;
  }
}

async function request<T>(path: string, body?: unknown) {
  try {
    const response = await fetch(`${editorBase()}/api/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'content-type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : null,
    });
    const data = (await response.json().catch(() => ({}))) as T & { message?: string };
    return { ok: response.ok, status: response.status, data };
  } catch {
    return {
      ok: false,
      status: 0,
      data: { message: 'The editor is not running.' } as T & { message?: string },
    };
  }
}

/** The message with tags and variables as chips. Escaped, so a translation cannot add markup. */
function chips(text: string): string {
  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let html = '';
  let last = 0;
  for (const match of text.matchAll(/<\/?x(\d+)\s*\/?>|\{[\p{L}_][\p{L}\p{N}_.-]*\}|#/gu)) {
    html += escapeHtml(text.slice(last, match.index));
    const part = escapeHtml(match[0]);
    html +=
      match[1] !== undefined
        ? `<mark class="bte-chip" data-tag="${Number(match[1]) % 6}">${part}</mark>`
        : `<mark class="bte-chip bte-variable">${part}</mark>`;
    last = match.index + match[0].length;
  }
  // A last empty line needs a character, or it has no height.
  return `${html}${escapeHtml(text.slice(last))} `;
}

function place(element: HTMLElement, rect: DOMRect, pad = 0) {
  element.style.transform = `translate(${rect.left - pad}px, ${rect.top - pad}px)`;
  element.style.width = `${rect.width + pad * 2}px`;
  element.style.height = `${rect.height + pad * 2}px`;
}

function languageName(locale: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(locale) ?? locale;
  } catch {
    return locale;
  }
}

function node<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string>,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function iconButton(path: string, label: string, onClick: () => void): HTMLButtonElement {
  const button = node('button', {
    type: 'button',
    class: 'bte-icon',
    'aria-label': label,
    title: label,
  });
  button.innerHTML = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  button.addEventListener('click', onClick);
  return button;
}

function injectStyles() {
  if (document.getElementById('bte-styles')) return;
  const style = node('style', { id: 'bte-styles' });
  style.textContent = `${NEAT_ANNOTATIONS}\n${STYLES}`;
  document.head.append(style);
  // The handwriting of the notes. Without it they fall back to the system's cursive font.
  const font = node('link', {
    rel: 'stylesheet',
    href: 'https://fonts.googleapis.com/css2?family=Shantell+Sans:wght@400;500&display=swap',
  });
  document.head.append(font);
}
