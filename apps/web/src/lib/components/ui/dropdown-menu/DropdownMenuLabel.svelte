<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

let {
  class: className,
  inset = false,
  children,
  ...restProps
}: Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  inset?: boolean;
  children?: Snippet;
} = $props();
</script>

<div
  data-slot="dropdown-menu-label"
  data-inset={inset ? '' : undefined}
  class={cn(
    'px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:pl-7',
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
