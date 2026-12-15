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
  data-slot="avatar-group"
  class={cn(
    'group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background',
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
