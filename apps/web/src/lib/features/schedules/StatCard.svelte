<script lang="ts">
import type { Component } from 'svelte';
import { cn } from '#lib/utils.ts';

let {
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: Component<{ class?: string }>;
  label: string;
  value: string;
  color: string;
} = $props();

const colorClasses = {
  blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  indigo:
    'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400',
  purple:
    'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
};

const colorClass = $derived(
  colorClasses[color as keyof typeof colorClasses] || colorClasses.blue,
);

const boxColorClass = $derived(
  colorClass
    .split('')
    .filter((c) => c.startsWith('bg-') || c.includes('/30'))
    .join(''),
);

const iconColorClass = $derived(
  colorClass
    .split('')
    .filter((c) => c.startsWith('text-') || c.startsWith('dark:text-'))
    .join(''),
);
</script>

<div
  class="group border-border bg-card duo-card flex items-center gap-4 rounded-2xl p-4 transition-transform duration-150 hover:-translate-y-[5px] hover:scale-[1.02]"
>
  <div
    class={cn(
      'border-border flex h-11 w-11 items-center justify-center rounded-xl border-2 transition-transform group-hover:scale-110',
      boxColorClass,
    )}
  >
    <Icon class={cn('h-5 w-5', iconColorClass)} />
  </div>
  <div>
    <p
      class="text-muted-foreground text-xs font-extrabold tracking-wide uppercase"
    >
      {label}
    </p>
    <p class="text-foreground font-extrabold">{value}</p>
  </div>
</div>
