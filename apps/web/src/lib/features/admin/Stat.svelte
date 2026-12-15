<script lang="ts" module>
export const TONES = {
  emerald: 'bg-emerald-500',
  orange: 'bg-orange-500',
  sky: 'bg-sky-500',
  rose: 'bg-rose-500',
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
  <CardContent class="flex items-start gap-3">
    <span
      class={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-xl text-white',
        TONES[tone],
      )}
    >
      <Icon class="size-4.5" />
    </span>
    <div class="min-w-0">
      <p class="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {label}
        <InfoHint {label} text={info} />
      </p>
      <p class="text-2xl leading-tight font-bold tabular-nums text-foreground dark:text-foreground">
        {value}
      </p>
      <p class="truncate text-xs text-muted-foreground">{hint}</p>
    </div>
  </CardContent>
</Card>
