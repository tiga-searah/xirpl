<script lang="ts">
import HomeIcon from '@lucide/svelte/icons/home';
import { SITE_NAME } from '@xirpl/shared';
import { page } from '$app/state';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import { Button } from '#lib/components/ui/button/index.ts';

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
    class="h-auto w-full max-w-[220px]"
  />
  <h1
    class="font-[family-name:var(--font-lexend)] text-brand-blue text-7xl font-bold"
  >
    {page.status}
  </h1>
  <p class="font-[family-name:var(--font-funnel)] text-lg">
    {isNotFound
      ? "The page you're looking for dosen't exist!"
      : (page.error?.message ?? 'Something went wrong.')}
  </p>
  <Button variant="special" class="mt-2" href="/">
    <HomeIcon /> Back to Homepage
  </Button>
</div>
