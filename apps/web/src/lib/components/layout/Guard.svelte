<script lang="ts">
import IconShieldExclamation from '@tabler/icons-svelte-runes/icons/shield-exclamation';
import type { Snippet } from 'svelte';
import { Card, CardContent } from '#lib/components/ui/card/index.ts';

let {
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: Snippet;
} = $props();
</script>

<div class="bg-background flex min-h-screen items-center justify-center px-4">
  <Card class="max-w-md text-center">
    <CardContent class="flex flex-col items-center gap-3 py-6">
      <span class="flex size-12 items-center justify-center rounded-2xl bg-rose-500 text-white">
        <IconShieldExclamation class="size-7" />
      </span>
      <h1 class="text-xl font-bold text-foreground dark:text-white">
        {title}
      </h1>
      <p class="text-sm text-muted-foreground">{body}</p>
      {#if action}
        <div class="mt-2">{@render action()}</div>
      {/if}
    </CardContent>
  </Card>
</div>
