<script lang="ts">
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import { Combobox as ComboboxPrimitive } from 'bits-ui';
import type { Snippet } from 'svelte';
import { cn } from '#lib/utils.ts';
import { getComboboxContext } from './context.svelte.ts';

let {
  ref = $bindable(null),
  class: className,
  children: itemChildren,
  ...restProps
}: Omit<ComboboxPrimitive.ItemProps, 'children'> & {
  children?: Snippet;
} = $props();

const ctx = getComboboxContext();

$effect(() => {
  if (!ctx) return;
  return ctx.registerItem();
});
</script>

<ComboboxPrimitive.Item
  bind:ref
  data-slot="combobox-item"
  class={cn(
    "relative flex w-full cursor-default items-center gap-2 rounded-md py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
    className,
  )}
  {...restProps}
>
  {#snippet children({ selected })}
    {@render itemChildren?.()}
    {#if selected}
      <span
        class="pointer-events-none absolute right-2 flex size-4 items-center justify-center"
      >
        <IconCheck class="pointer-events-none size-5" />
      </span>
    {/if}
  {/snippet}
</ComboboxPrimitive.Item>
