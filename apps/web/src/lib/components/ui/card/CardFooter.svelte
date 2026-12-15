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
  data-slot="card-footer"
  class={cn(
    'flex items-center rounded-b-xl border-t bg-muted/50 p-4 group-data-[size=sm]/card:p-3',
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
