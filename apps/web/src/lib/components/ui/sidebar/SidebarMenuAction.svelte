<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLButtonAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

let {
  class: className,
  showOnHover = false,
  children,
  child,
  ...restProps
}: Omit<HTMLButtonAttributes, 'children'> & {
  showOnHover?: boolean;
  children?: Snippet;
  child?: Snippet<[{ props: Record<string, unknown> }]>;
} = $props();

const actionProps = $derived({
  'data-slot': 'sidebar-menu-action',
  'data-sidebar': 'menu-action',
  class: cn(
    'absolute top-1.5 right-1 flex aspect-square w-5 items-center justify-center rounded-md p-0 text-sidebar-foreground ring-sidebar-ring outline-hidden transition-transform group-data-[collapsible=icon]:hidden peer-hover/menu-button:text-sidebar-accent-foreground peer-data-[size=default]/menu-button:top-1.5 peer-data-[size=lg]/menu-button:top-2.5 peer-data-[size=sm]/menu-button:top-1 after:absolute after:-inset-2 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 md:after:hidden [&>svg]:size-4 [&>svg]:shrink-0',
    showOnHover &&
      'group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0',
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
