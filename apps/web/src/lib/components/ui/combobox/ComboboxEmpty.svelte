<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';
import { getComboboxContext } from './context.svelte.ts';

let {
  class: className,
  hidden = undefined,
  children,
  ...restProps
}: Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  hidden?: boolean;
  children?: Snippet;
} = $props();

const ctx = getComboboxContext();
const isHidden = $derived(hidden ?? (ctx ? ctx.hasItems : false));
</script>

{#if !isHidden}
  <div
    data-slot="combobox-empty"
    class={cn(
      'flex w-full justify-center px-2 py-2.5 text-center text-sm text-muted-foreground',
      className,
    )}
    {...restProps}
  >
    {@render children?.()}
  </div>
{/if}
