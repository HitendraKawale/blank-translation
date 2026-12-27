import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Effect } from 'effect';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { direction, type Editor, fieldsFor, startEditor } from '../src/cli/edit.ts';
import { diskLayer } from '../src/cli/services.ts';
import { forward, isLoopback, startEditorForNext, URL_ENV } from '../src/dev.ts';
import { blankTranslation } from '../src/index.ts';
import { renderMessage } from '../src/react/render.ts';

describe('the fields of a text', () => {
  test('an exact case that only the translation has stays a field', () => {
    const fields = fieldsFor(
      '{n, plural, one {# file} other {# files}}',
      '{n, plural, =2 {# besondere Dateien} one {# Datei} other {# Dateien}}',
      'de',
    );
    expect(fields.kind === 'choice' && fields.cases.map((c) => [c.key, c.value])).toEqual([
      ['=2', '# besondere Dateien'],
      ['one', '# Datei'],
      ['other', '# Dateien'],
    ]);
  });
});

describe('direction', () => {
  test.each([
    ['ar', 'rtl'],
    ['he', 'rtl'],
    ['az-Arab', 'rtl'],
    ['ks', 'rtl'],
    ['syr', 'rtl'],
    ['az', 'ltr'],
    ['en', 'ltr'],
    ['ja', 'ltr'],
    ['not a locale', 'ltr'],
  ])('%s is %s', (locale, expected) => {
    expect(direction(locale)).toBe(expected);
  });
});

describe('only this computer', () => {
  test.each([
    ['127.0.0.1', true],
    ['127.4.5.6', true],
    ['::1', true],
    ['::ffff:127.0.0.1', true],
    ['192.168.1.20', false],
    ['::ffff:192.168.1.20', false],
    ['10.0.0.1', false],
    ['', false],
  ])('%s is local: %s', (address, local) => {
    expect(isLoopback(address)).toBe(local);
  });
});

describe('the editor for Next.js', () => {
  test('one editor per process: a second load of next.config gets the same address', () => {
    vi.stubEnv(URL_ENV, 'http://127.0.0.1:9/token');
    try {
      expect(startEditorForNext('/nowhere', () => {})).toBe('http://127.0.0.1:9/token');
    } finally {
      vi.unstubAllEnvs();
    }
  });

  test('an app without a setup file gets no editor', () => {
    vi.stubEnv(URL_ENV, '');
    try {
      expect(startEditorForNext(root, () => {})).toBeNull();
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

describe('the marker in development', () => {
  const translations = {
    locale: 'de',
    sourceLocale: 'en',
    messages: { k1: 'Öffnen', k3: '<x0>Öffnen</x0>' },
  };
  const render = (props: object) => {
    process.env.BLANK_TRANSLATION_EDITOR = '1';
    try {
      return renderToStaticMarkup(renderMessage(props, translations) as never);
    } finally {
      delete process.env.BLANK_TRANSLATION_EDITOR;
    }
  };

  test('carries the key, so two contexts of one source stay apart', () => {
    expect(render({ id: 'k1', source: 'Open' })).toBe(
      '<bt-t data-bt-source="Open" data-bt-id="k1" style="display:contents">Öffnen</bt-t>',
    );
  });

  test('carries the key the Next.js plugin keeps under "#" with the translations', () => {
    expect(render({ id: { de: 'Öffnen', '#': 'k2' }, source: 'Open' })).toContain(
      'data-bt-id="k2"',
    );
  });

  test('is left out around table cells, which the HTML parser would move', () => {
    const cell = createElement('td');
    expect(render({ id: 'k3', source: '<x0>Open</x0>', elements: [cell] })).toBe('<td>Öffnen</td>');
  });

  test('is never there in production', () => {
    expect(
      renderToStaticMarkup(renderMessage({ id: 'k1', source: 'Open' }, translations) as never),
    ).toBe('Öffnen');
  });
});

let root = '';
beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'bt-editor-'));
  await mkdir(join(root, 'src'));
  await writeFile(
    join(root, 'src/page.tsx'),
    "import { T } from 'blank-translation/react';\nexport const P = () => <T>Save</T>;",
  );
});
afterEach(() => rm(root, { recursive: true, force: true }));

const withEditor = (use: (editor: Editor) => Promise<void>) =>
  Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const config = blankTranslation({
          sourceLocale: 'en',
          locales: ['en', 'de'],
          model: async () => ({}),
        });
        const editor = yield* startEditor({ root, config });
        yield* Effect.promise(() => use(editor));
      }),
    ).pipe(Effect.provide(diskLayer(() => {}))),
  );

function call(editor: Editor, path: string, headers: Record<string, string> = {}, body?: unknown) {
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const req = httpRequest(
      new URL(path, editor.url),
      {
        method: body ? 'POST' : 'GET',
        headers: {
          'x-editor-token': editor.token,
          ...(body ? { 'content-type': 'application/json' } : {}),
          ...headers,
        },
      },
      (res) => {
        let text = '';
        res.setEncoding('utf8').on('data', (chunk) => (text += chunk));
        res.on('end', () => resolve({ status: res.statusCode ?? 0, body: text }));
      },
    );
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

describe('the editor server', () => {
  test('refuses a request that a dev server passed on from another machine', async () => {
    await withEditor(async (editor) => {
      expect(
        (await call(editor, '/api/state?locale=de', { 'x-forwarded-for': '192.168.1.20' })).status,
      ).toBe(403);
      expect(
        (await call(editor, '/api/state?locale=de', { 'x-forwarded-for': '127.0.0.1' })).status,
      ).toBe(200);
    });
  });

  test('keeps the fields a team added to an entry when it saves', async () => {
    await withEditor(async (editor) => {
      const state = JSON.parse((await call(editor, '/api/state?locale=de')).body);
      const id = state.texts[0].id as string;
      await mkdir(join(root, 'locales'), { recursive: true });
      const path = join(root, 'locales/de.json');
      await writeFile(
        path,
        JSON.stringify({
          [id]: { source: 'Save', target: 'Sichern', state: 'review', note: 'Keep this term' },
        }),
      );
      const saved = await call(
        editor,
        '/api/save?locale=de',
        {},
        { id, target: 'Speichern', approve: true },
      );
      expect(saved.status).toBe(200);
      expect(JSON.parse(await readFile(path, 'utf8'))[id]).toEqual({
        source: 'Save',
        target: 'Speichern',
        state: 'accepted',
        note: 'Keep this term',
      });
    });
  });

  test('the Vite pass-through names the caller, so the editor can refuse another machine', async () => {
    await withEditor(async (editor) => {
      const target = editor.url.replace('/#token=', '/');
      const { createServer } = await import('node:http');
      const front = createServer((request, response) => forward(target, request, response));
      await new Promise<void>((resolve) => front.listen(0, '127.0.0.1', resolve));
      try {
        const port = (front.address() as { port: number }).port;
        const status = await new Promise<number>((resolve) => {
          httpRequest(
            `http://127.0.0.1:${port}/__blank-translation/api/state?locale=de`,
            { headers: { 'x-forwarded-for': '203.0.113.9' } },
            (res) => resolve(res.statusCode ?? 0),
          ).end();
        });
        expect(status).toBe(403);
      } finally {
        front.close();
      }
    });
  });
});

describe('a local page calling the editor directly', () => {
  const raw = (editor: Editor, method: string, headers: Record<string, string>) =>
    new Promise<{ status: number; headers: Record<string, unknown> }>((resolve, reject) => {
      const req = httpRequest(
        new URL(`/${editor.token}/api/state?locale=de`, editor.url),
        { method, headers },
        (res) => {
          res.resume();
          res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers }));
        },
      );
      req.on('error', reject);
      req.end();
    });

  test('a preflight from a local origin is allowed, and only for that origin', async () => {
    await withEditor(async (editor) => {
      const ok = await raw(editor, 'OPTIONS', {
        origin: 'http://localhost:3000',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      });
      expect(ok.status).toBe(204);
      expect(ok.headers['access-control-allow-origin']).toBe('http://localhost:3000');
      const evil = await raw(editor, 'OPTIONS', { origin: 'https://evil.example' });
      expect(evil.status).toBe(403);
      expect(evil.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  test('a cross-site request from a local page passes, and from another site does not', async () => {
    await withEditor(async (editor) => {
      const local = await raw(editor, 'GET', {
        origin: 'https://app.localhost',
        'sec-fetch-site': 'cross-site',
      });
      expect(local.status).toBe(200);
      expect(local.headers['access-control-allow-origin']).toBe('https://app.localhost');
      const noOrigin = await raw(editor, 'GET', { 'sec-fetch-site': 'cross-site' });
      expect(noOrigin.status).toBe(403);
    });
  });
});
