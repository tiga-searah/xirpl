<script lang="ts">
import BookOpenCheckIcon from '@lucide/svelte/icons/book-open-check';
import ScrollTextIcon from '@lucide/svelte/icons/scroll-text';
import { SITE_NAME } from '@xirpl/shared';
import { canViewHabitRecap } from '#lib/constants/habit-admin.ts';
import AdminDashboard from '#lib/features/admin/AdminDashboard.svelte';
import HabitJournal from '#lib/features/habit/HabitJournal.svelte';
import { cn } from '#lib/utils.ts';
import { goto } from '$app/navigation';
import { page } from '$app/state';

let { data } = $props();

const canRecap = $derived(canViewHabitRecap(data.user?.role));
const activeTab = $derived<'jurnal' | 'rekap'>(
  canRecap &&
    (page.url.searchParams.get('tab') === 'rekap' ||
      page.url.searchParams.has('member'))
    ? 'rekap'
    : 'jurnal',
);

function setTab(tab: 'jurnal' | 'rekap') {
  const url = new URL(page.url);
  if (tab === 'rekap') {
    url.searchParams.set('tab', 'rekap');
  } else {
    url.searchParams.delete('tab');
    url.searchParams.delete('member');
  }
  void goto(`${url.pathname}${url.search}`, {
    replaceState: true,
    noScroll: true,
  });
}
</script>

<svelte:head>
  <title>
    {activeTab === 'rekap' ? 'Rekap Kebiasaan Kelas' : 'Jurnal Kebiasaan'} | {SITE_NAME}
  </title>
  <meta name="description" content={`Journal Habit ${SITE_NAME} of Skansaka`} />
</svelte:head>

{#if canRecap}
  <div class="border-border bg-background/80 sticky top-16 z-30 border-b backdrop-blur-md">
    <div
      role="tablist"
      aria-label="Navigasi Jurnal Kebiasaan"
      class="mx-auto flex max-w-350 items-center gap-1 px-4 sm:px-6 lg:px-8"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'jurnal'}
        onclick={() => setTab('jurnal')}
        class={cn(
          'relative flex min-h-11 cursor-pointer items-center gap-2 px-4 py-3 text-sm font-extrabold transition-colors',
          activeTab === 'jurnal'
            ? 'text-brand-blue'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        <BookOpenCheckIcon class="size-4" />
        <span>Jurnal Saya</span>
        {#if activeTab === 'jurnal'}
          <span class="bg-brand-blue absolute right-2 bottom-0 left-2 h-0.5 rounded-full"></span>
        {/if}
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'rekap'}
        onclick={() => setTab('rekap')}
        class={cn(
          'relative flex min-h-11 cursor-pointer items-center gap-2 px-4 py-3 text-sm font-extrabold transition-colors',
          activeTab === 'rekap'
            ? 'text-brand-blue'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        <ScrollTextIcon class="size-4" />
        <span>Rekap Kelas</span>
        {#if activeTab === 'rekap'}
          <span class="bg-brand-blue absolute right-2 bottom-0 left-2 h-0.5 rounded-full"></span>
        {/if}
      </button>
    </div>
  </div>
{/if}

{#if activeTab === 'rekap'}
  <AdminDashboard user={data.user} />
{:else}
  <HabitJournal user={data.user} />
{/if}
