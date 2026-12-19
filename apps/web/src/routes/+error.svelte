<script lang="ts">
import IconHome from '@tabler/icons-svelte-runes/icons/home';
import { SITE_NAME } from '@xirpl/shared';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import { Button } from '#lib/components/ui/button/index.ts';
import { page } from '$app/state';

const isNotFound = $derived(page.status === 404);
</script>

<svelte:head>
  <title>{isNotFound ? 'Not Found' : `Error ${page.status}`} | {SITE_NAME}</title>
  <meta
    name="description"
    content={isNotFound
      ? "The page you're looking for doesn't exist."
      : page.error?.message || 'Something went wrong.'}
  />
</svelte:head>

<div class="flex min-h-dvh flex-col items-center justify-center gap-2 antialiased">
  <XiRplMascot
    pose="search"
    size={200}
    class="h-auto w-full max-w-55"
  />
  <h1
    class="font-lexend text-brand-blue text-7xl font-semibold"
  >
    {page.status}
  </h1>
  <p class="font-funnel text-lg">
    {isNotFound
      ? "The page you're looking for doesn't exist."
      : (page.error?.message ?? 'Something went wrong.')}
  </p>
  <Button variant="special" class="mt-2" href="/">
    <IconHome /> Back to Homepage
  </Button>
</div>
