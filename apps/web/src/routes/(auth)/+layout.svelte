<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';

let { children } = $props();
</script>

<svelte:head>
  <title>Login | {SITE_NAME}</title>
  <meta
    name="description"
    content={`Login to the website of class ${SITE_NAME} of SMK N 1 Kandeman`}
  />
</svelte:head>

<div class="flex min-h-dvh items-center justify-center">
  {@render children()}
</div>
