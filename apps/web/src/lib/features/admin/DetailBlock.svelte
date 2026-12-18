<script lang="ts">
import type { Component, Snippet } from 'svelte';
import InfoHint from '#lib/components/shared/InfoHint.svelte';
import { cn } from '#lib/utils.ts';

let {
  icon: Icon,
  title,
  tone = 'text-muted-foreground',
  info = undefined,
  children,
}: {
  icon: Component<{ class?: string }>;
  title: string;
  tone?: string;
  info?: string;
  children: Snippet;
} = $props();
</script>

<div class="rounded-xl bg-secondary p-4 dark:bg-secondary/40">
  <h3 class="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground dark:text-foreground">
    <Icon class={cn('size-4', tone)} />
    {title}
    {#if info}
      <InfoHint label={title} text={info} />
    {/if}
  </h3>
  {@render children()}
</div>
