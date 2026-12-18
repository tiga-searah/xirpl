<script lang="ts">
import SplitIcon from '@lucide/svelte/icons/split';
import { cn } from '#lib/utils.ts';
import { FLAVOR_LABEL, FLAVOR_STYLE, flavorLabel } from './orders.ts';

let { entry }: { entry: string } = $props();

const isMix = $derived(entry.includes('+'));
const chipClass = $derived(
  isMix
    ? 'border-border bg-secondary text-foreground'
    : (FLAVOR_STYLE[FLAVOR_LABEL[entry] ?? 'Original'] ??
        'border-border bg-muted text-muted-foreground'),
);
</script>

<span
  class={cn(
    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium',
    chipClass,
  )}
>
  {#if isMix}
    <SplitIcon class="size-3" />
  {/if}
  {flavorLabel(entry)}
</span>
