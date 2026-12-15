<script lang="ts">
import { Combobox as ComboboxPrimitive } from 'bits-ui';
import type { Snippet } from 'svelte';

type Props = Omit<
  ComboboxPrimitive.RootProps,
  'type' | 'value' | 'onValueChange' | 'children'
> & {
  type?: 'single';
  value?: string;
  onValueChange?: (value: string) => void;
  children?: Snippet;
};

let {
  open = $bindable(false),
  value = $bindable(''),
  inputValue = '',
  onValueChange,
  children,
  ...restProps
}: Props = $props();
</script>

<ComboboxPrimitive.Root
  type="single"
  bind:open
  bind:value
  {inputValue}
  {onValueChange}
  {...restProps}
>
  {@render children?.()}
</ComboboxPrimitive.Root>
