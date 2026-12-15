<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import AdminHeader from '#lib/components/layout/AdminHeader.svelte';
import AdminSidebar from '#lib/components/layout/AdminSidebar.svelte';
import Guard from '#lib/components/layout/Guard.svelte';
import { Button } from '#lib/components/ui/button/index.ts';
import { SidebarProvider } from '#lib/components/ui/sidebar/index.ts';

let { data, children } = $props();

$effect(() => {
  document.documentElement.dataset.appTheme = 'admin';
  return () => {
    delete document.documentElement.dataset.appTheme;
  };
});
</script>

<svelte:head>
  <title>Admin | {SITE_NAME}</title>
  <meta name="description" content={`Dasbor Admin ${SITE_NAME}`} />
</svelte:head>

{#if data.forbidden}
  <Guard
    title="Halaman khusus pengajar"
    body="Akun kamu tidak punya akses ke dasbor ini. Hanya developer, guru, dan wali kelas yang bisa membukanya."
  >
    {#snippet action()}
      <Button variant="special" pointer href="/habit">
        Ke jurnal saya
      </Button>
    {/snippet}
  </Guard>
{:else}
  <SidebarProvider defaultOpen={data.defaultOpen}>
    <AdminSidebar />
    <main class="min-h-svh min-w-0 flex-1">
      <AdminHeader user={data.user} />
      {@render children()}
    </main>
  </SidebarProvider>
{/if}
