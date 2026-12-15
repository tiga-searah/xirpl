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
  data-slot="card-title"
  class={cn(
    'text-base leading-snug font-bold group-data-[size=sm]/card:text-sm',
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
