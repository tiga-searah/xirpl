<script lang="ts" module>
export const TONES = {
  emerald:
    'bg-emerald-500/12 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
  orange:
    'bg-orange-500/12 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400',
  sky: 'bg-sky-500/12 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
  rose: 'bg-rose-500/12 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
} as const;

export type StatTone = keyof typeof TONES;
</script>

<script lang="ts">
import type { Component } from 'svelte';
import InfoHint from '#lib/components/shared/InfoHint.svelte';
import { Card, CardContent } from '#lib/components/ui/card/index.ts';
import { cn } from '#lib/utils.ts';

let {
  icon: Icon,
  label,
  value,
  hint,
  tone,
  info,
}: {
  icon: Component<{ class?: string }>;
  label: string;
  value: string;
  hint: string;
  tone: StatTone;
  info: string;
} = $props();
</script>

<Card>
  <CardContent class="flex items-start justify-between gap-3 px-4 py-1 sm:px-5">
    <div class="min-w-0 space-y-1">
      <p class="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        {label}
        <InfoHint {label} text={info} />
      </p>
      <p class="font-display text-2xl leading-tight font-extrabold tabular-nums text-foreground sm:text-3xl dark:text-white">
        {value}
      </p>
      <p class="truncate text-xs text-muted-foreground">{hint}</p>
    </div>
    <span
      class={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-xl',
        TONES[tone],
      )}
    >
      <Icon class="size-5" />
    </span>
  </CardContent>
</Card>
