<script lang="ts">
import { Combobox as ComboboxPrimitive } from 'bits-ui';
import type { Snippet } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import { setComboboxContext } from './context.svelte.ts';

type Props = Omit<
  ComboboxPrimitive.RootProps,
  'type' | 'value' | 'onValueChange' | 'children'
> & {
  type?: 'single';
  value?: string;
  inputValue?: string;
  onValueChange?: (value: string) => void;
  onInputValueChange?: (value: string) => void;
  children?: Snippet;
};

let {
  open = $bindable(false),
  value = $bindable(''),
  inputValue = $bindable<string | undefined>(undefined),
  onValueChange,
  onInputValueChange,
  children,
  ...restProps
}: Props = $props();

const itemIds = new SvelteSet<symbol>();
let selectionVersion = $state(0);

setComboboxContext({
  get hasItems() {
    return itemIds.size > 0;
  },
  get inputText() {
    return inputValue;
  },
  get selectionVersion() {
    return selectionVersion;
  },
  notifyInput(text: string) {
    if (inputValue !== undefined) {
      inputValue = text;
    }
    onInputValueChange?.(text);
  },
  registerItem() {
    const id = Symbol();
    itemIds.add(id);
    return () => {
      itemIds.delete(id);
    };
  },
  clearValue(alsoClearInputText = false) {
    value = '';
    onValueChange?.('');
    if (alsoClearInputText) {
      if (inputValue !== undefined) {
        inputValue = '';
      }
      onInputValueChange?.('');
    }
    selectionVersion += 1;
  },
});
</script>

<ComboboxPrimitive.Root
  type="single"
  bind:open
  bind:value
  {inputValue}
  onValueChange={(next) => {
    selectionVersion += 1;
    onValueChange?.(next);
  }}
  {...restProps}
>
  {@render children?.()}
</ComboboxPrimitive.Root>
