<script lang="ts">
import IconArrowsSplit2 from '@tabler/icons-svelte-runes/icons/arrows-split-2';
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
    <IconArrowsSplit2 class="size-3.5" />
  {/if}
  {flavorLabel(entry)}
</span>
