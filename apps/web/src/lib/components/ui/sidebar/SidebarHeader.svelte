<script lang="ts">
import type { Snippet } from 'svelte';
import type { HTMLAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

let {
  class: className,
  children,
  ...restProps
}: Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  children?: Snippet;
} = $props();
</script>

<div
  data-slot="sidebar-header"
  data-sidebar="header"
  class={cn('flex flex-col gap-2 p-2', className)}
  {...restProps}
>
  {@render children?.()}
</div>
