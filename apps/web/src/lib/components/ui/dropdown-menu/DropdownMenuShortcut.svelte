<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

let {
  class: className,
  children,
  ...restProps
}: Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  children?: Snippet;
} = $props();
</script>

<span
  data-slot="dropdown-menu-shortcut"
  class={cn(
    'ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground',
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</span>
