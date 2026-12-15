<script lang="ts">
import type { Snippet } from 'svelte';
import { cn } from '#lib/utils.ts';

let {
  ok,
  children,
}: {
  ok: boolean;
  children: Snippet;
} = $props();
</script>

<span
  class={cn(
    'rounded-full px-2 py-0.5 text-xs font-semibold',
    ok
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
      : 'bg-secondary text-muted-foreground dark:bg-secondary',
  )}
>
  {@render children()}
</span>
