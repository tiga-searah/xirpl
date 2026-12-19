<script lang="ts">
import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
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
  <StreakIcon state={value > 0 ? 'active' : 'dead'} class="size-5" />
  {value}
  <span class="sr-only">hari streak</span>
</span>
