import { getContext, setContext } from 'svelte';

export type ComboboxContextValue = {
  readonly hasItems: boolean;
  readonly inputText: string | undefined;
  readonly selectionVersion: number;
  notifyInput: (text: string) => void;
  registerItem: () => () => void;
  clearValue: (alsoClearInputText?: boolean) => void;
};

const COMBOBOX_CONTEXT_KEY = Symbol('xirpl:combobox');

export function setComboboxContext(
  value: ComboboxContextValue,
): ComboboxContextValue {
  return setContext(COMBOBOX_CONTEXT_KEY, value);
}

export function getComboboxContext(): ComboboxContextValue | undefined {
  return getContext<ComboboxContextValue | undefined>(COMBOBOX_CONTEXT_KEY);
}
