<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

let {
  class: className,
  children,
  child,
  ...restProps
}: Omit<HTMLButtonAttributes, 'children'> & {
  children?: Snippet;
  child?: Snippet<[{ props: Record<string, unknown> }]>;
} = $props();

const actionProps = $derived({
  'data-slot': 'sidebar-group-action',
  'data-sidebar': 'group-action',
  class: cn(
    'absolute top-3.5 right-3 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0',
    className,
  ),
  ...restProps,
});
</script>

{#if child}
  {@render child({ props: actionProps })}
{:else}
  <button type="button" {...actionProps}>
    {@render children?.()}
  </button>
{/if}
