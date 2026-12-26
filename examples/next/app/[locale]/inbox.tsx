'use client';
import { Plural, Select, T, useT } from 'blank-translation/react';
import { useState } from 'react';

export function Inbox() {
  const t = useT();
  const [count, setCount] = useState(1);
  const [role, setRole] = useState('member');
  return (
    <section>
      <p id="client">
        <T>
          You have{' '}
          <a href="#unread">
            <Plural value={count} one="# unread message" other="# unread messages" />
          </a>
          .
        </T>
      </p>
      <p id="role">
        <T>
          <Select
            value={role}
            admin="You can delete messages."
            other="Ask an admin to delete messages."
          />
        </T>
      </p>
      <input type="search" aria-label={t('Search messages')} placeholder={t('Search messages')} />
      <button type="button" onClick={() => setCount(count + 1)}>
        <T context="button that adds a test message">Receive</T>
      </button>
      <button type="button" onClick={() => setRole(role === 'admin' ? 'member' : 'admin')}>
        <T>Switch role</T>
      </button>
    </section>
  );
}
