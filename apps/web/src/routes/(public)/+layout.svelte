<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import AppSidebar from '#lib/components/layout/AppSidebar.svelte';
import NavBar from '#lib/components/layout/NavBar.svelte';
import { SidebarProvider } from '#lib/components/ui/sidebar/index.ts';

let { data, children } = $props();
</script>

<svelte:head>
  <title>Home | {SITE_NAME}</title>
  <meta
    name="description"
    content={`Website for class ${SITE_NAME} of SMK N 1 Kandeman`}
  />
</svelte:head>

<SidebarProvider defaultOpen={data.defaultOpen}>
  <AppSidebar user={data.user} />
  <main class="min-h-svh min-w-0 flex-1">
    <NavBar user={data.user} />
    {@render children()}
  </main>
</SidebarProvider>
