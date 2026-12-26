'use client';
import { T } from 'blank-translation/react';
import { useState } from 'react';

export function Notifications() {
  const [on, setOn] = useState(false);
  return (
    <button type="button" aria-pressed={on} onClick={() => setOn(!on)}>
      {on ? <T>Turn off email notifications</T> : <T>Turn on email notifications</T>}
    </button>
  );
}
