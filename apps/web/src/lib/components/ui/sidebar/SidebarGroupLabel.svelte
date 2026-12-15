<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

let {
  class: className,
  children,
  child,
  ...restProps
}: Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  children?: Snippet;
  child?: Snippet<[{ props: Record<string, unknown> }]>;
} = $props();

const labelProps = $derived({
  'data-slot': 'sidebar-group-label',
  'data-sidebar': 'group-label',
  class: cn(
    'flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70 ring-sidebar-ring outline-hidden transition-[margin,opacity] duration-200 ease-linear group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 focus-visible:ring-2 [&>svg]:size-4 [&>svg]:shrink-0',
    className,
  ),
  ...restProps,
});
</script>

{#if child}
  {@render child({ props: labelProps })}
{:else}
  <div {...labelProps}>
    {@render children?.()}
  </div>
{/if}
