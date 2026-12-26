import { T } from 'blank-translation/react';
import { Notifications } from './notifications';

export default function Page() {
  return (
    <main>
      <h1>
        <T>Settings</T>
      </h1>
      <Notifications />
    </main>
  );
}
