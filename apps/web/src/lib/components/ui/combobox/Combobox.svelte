<script lang="ts">
import { Combobox as ComboboxPrimitive } from 'bits-ui';
import { type Snippet, untrack } from 'svelte';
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
  inputValue = $bindable(''),
  onValueChange,
  onInputValueChange,
  children,
  ...restProps
}: Props = $props();

const itemIds = new SvelteSet<symbol>();
let localInputText = $state(untrack(() => inputValue || value || ''));
let lastPropValue = untrack(() => value);
let lastPropInputValue = untrack(() => inputValue);

$effect(() => {
  if (inputValue !== lastPropInputValue) {
    lastPropInputValue = inputValue;
    localInputText = inputValue;
  }
});

$effect(() => {
  if (value !== lastPropValue) {
    lastPropValue = value;
    localInputText = value ?? '';
  }
});

setComboboxContext({
  get hasItems() {
    return itemIds.size > 0;
  },
  get inputText() {
    return localInputText;
  },
  setInputText(text: string) {
    localInputText = text;
    lastPropInputValue = text;
    inputValue = text;
    onInputValueChange?.(text);
  },
  registerItem() {
    const id = Symbol();
    itemIds.add(id);
    return () => {
      itemIds.delete(id);
    };
  },
  clear() {
    localInputText = '';
    lastPropInputValue = '';
    lastPropValue = '';
    inputValue = '';
    value = '';
    onInputValueChange?.('');
    onValueChange?.('');
  },
});
</script>

<ComboboxPrimitive.Root
  type="single"
  bind:open
  bind:value
  inputValue={localInputText}
  onValueChange={(next) => {
    localInputText = next;
    lastPropValue = next;
    lastPropInputValue = next;
    inputValue = next;
    onValueChange?.(next);
  }}
  {...restProps}
>
  {@render children?.()}
</ComboboxPrimitive.Root>
