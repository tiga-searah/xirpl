<script lang="ts">
import type { HTMLInputAttributes } from 'svelte/elements';
import { cn } from '#lib/utils.ts';

type Props = Omit<HTMLInputAttributes, 'value'> & {
  ref?: HTMLInputElement | null;
  value?: string | number | null;
  files?: FileList | null;
};

let {
  ref = $bindable(null),
  value = $bindable(),
  files = $bindable(null),
  class: className,
  type = undefined,
  ...restProps
}: Props = $props();

const baseClass = $derived(
  cn(
    'h-9 w-full min-w-0 rounded-xl border-2 border-input bg-transparent px-3 py-1 text-base font-medium transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
    className,
  ),
);
</script>

{#if type === 'file'}
  <input
    bind:this={ref}
    data-slot="input"
    type="file"
    bind:files
    class={baseClass}
    {...restProps}
  />
{:else}
  <input
    bind:this={ref}
    data-slot="input"
    {type}
    bind:value
    class={baseClass}
    {...restProps}
  />
{/if}
