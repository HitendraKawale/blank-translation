import type { ReactElement, ReactNode } from 'react';

export type TProps = {
  readonly children: ReactNode;
  /** Explains a short or unclear text to the model, such as "button that opens a file". */
  readonly context?: string;
};

type Text = string | ReactElement;

/** `#` stands for the number. Your source language needs only its own forms. English has `one` and `other`. */
export type PluralProps = {
  readonly value: number;
  readonly zero?: Text;
  readonly one?: Text;
  readonly two?: Text;
  readonly few?: Text;
  readonly many?: Text;
  readonly other: Text;
};

/** One text per possible value, and `other` for the rest. */
export type SelectProps = {
  readonly value: string | boolean | null | undefined;
  readonly other: Text;
  readonly [option: string]: Text | boolean | null | undefined;
};
