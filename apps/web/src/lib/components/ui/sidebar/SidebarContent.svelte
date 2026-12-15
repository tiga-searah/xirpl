<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

let {
  ref = $bindable(null),
  class: className,
  children,
  ...restProps
}: Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  ref?: HTMLDivElement | null;
  children?: Snippet;
} = $props();
</script>

<div
  bind:this={ref}
  data-slot="sidebar-content"
  data-sidebar="content"
  class={cn(
    'no-scrollbar flex min-h-0 flex-1 flex-col gap-0 overflow-auto group-data-[collapsible=icon]:overflow-hidden',
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
