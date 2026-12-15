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
  data-slot="combobox-empty"
  class={cn(
    'flex w-full justify-center px-2 py-2.5 text-center text-sm text-muted-foreground',
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
