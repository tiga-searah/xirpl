<script lang="ts">
import FlameIcon from '@lucide/svelte/icons/flame';
import { cn } from '#lib/utils.ts';

let {
  value,
  class: className = '',
}: {
  value: number;
  class?: string;
} = $props();
</script>

<span
  class={cn(
    'flex shrink-0 items-center gap-0.5 text-xs font-medium tabular-nums text-muted-foreground',
    className,
  )}
>
  <FlameIcon class="size-3.5 text-amber-500" aria-hidden="true" />
  {value}
  <span class="sr-only">hari streak</span>
</span>
