<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLAnchorAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

let {
  size = 'md',
  isActive = false,
  class: className,
  children,
  child,
  ...restProps
}: Omit<HTMLAnchorAttributes, 'children'> & {
  size?: 'sm' | 'md';
  isActive?: boolean;
  children?: Snippet;
  child?: Snippet<[{ props: Record<string, unknown> }]>;
} = $props();

const subButtonProps = $derived({
  'data-slot': 'sidebar-menu-sub-button',
  'data-sidebar': 'menu-sub-button',
  'data-size': size,
  'data-active': isActive ? '' : undefined,
  class: cn(
    'flex h-7 min-w-0 -translate-x-px items-center gap-2 overflow-hidden rounded-md px-2 text-sidebar-foreground ring-sidebar-ring outline-hidden group-data-[collapsible=icon]:hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 active:bg-sidebar-accent active:text-sidebar-accent-foreground disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 data-[size=md]:text-sm data-[size=sm]:text-xs data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-sidebar-accent-foreground',
    className,
  ),
  ...restProps,
});
</script>

{#if child}
  {@render child({ props: subButtonProps })}
{:else}
  <a {...subButtonProps}>
    {@render children?.()}
  </a>
{/if}
