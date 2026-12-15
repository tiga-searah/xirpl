<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

let {
  class: className,
  children,
  ...restProps
}: Omit<HTMLAttributes<HTMLUListElement>, 'children'> & {
  children?: Snippet;
} = $props();
</script>

<ul
  data-slot="sidebar-menu"
  data-sidebar="menu"
  class={cn('flex w-full min-w-0 flex-col gap-0', className)}
  {...restProps}
>
  {@render children?.()}
</ul>
