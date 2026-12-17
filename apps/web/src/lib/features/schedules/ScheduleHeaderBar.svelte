<script lang="ts">
import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days';
import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
import EyeIcon from '@lucide/svelte/icons/eye';
import SlidersHorizontalIcon from '@lucide/svelte/icons/sliders-horizontal';
import { canManageSchedules } from '#lib/constants/habit-admin.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { cn } from '#lib/utils.ts';
import { goto } from '$app/navigation';
import { page } from '$app/state';

let {
  user = null,
  active,
  isManage = false,
}: {
  user?: SessionUser | null;
  active: 'subject' | 'picket';
  isManage?: boolean;
} = $props();

const canManage = $derived(canManageSchedules(user?.role));

function setMode(manage: boolean) {
  const url = new URL(page.url);
  if (manage) {
    url.searchParams.set('mode', 'manage');
  } else {
    url.searchParams.delete('mode');
  }
  void goto(`${url.pathname}${url.search}`, {
    replaceState: true,
    noScroll: true,
  });
}
</script>

<div class="border-border bg-background/80 sticky top-16 z-30 border-b backdrop-blur-md">
  <div class="mx-auto flex max-w-350 flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
    <div class="flex items-center gap-1">
      <a
        href="/schedules/subject"
        class={cn(
          'relative flex items-center gap-2 px-4 py-3 text-sm font-extrabold transition-colors',
          active === 'subject'
            ? 'text-brand-blue'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        <CalendarDaysIcon class="size-4" />
        <span>Jadwal Pelajaran</span>
        {#if active === 'subject'}
          <span class="bg-brand-blue absolute right-2 bottom-0 left-2 h-0.5 rounded-full"></span>
        {/if}
      </a>

      <a
        href="/schedules/picket"
        class={cn(
          'relative flex items-center gap-2 px-4 py-3 text-sm font-extrabold transition-colors',
          active === 'picket'
            ? 'text-brand-blue'
            : 'text-muted-foreground hover:text-foreground',
        )}
      >
        <ClipboardListIcon class="size-4" />
        <span>Jadwal Piket</span>
        {#if active === 'picket'}
          <span class="bg-brand-blue absolute right-2 bottom-0 left-2 h-0.5 rounded-full"></span>
        {/if}
      </a>
    </div>

    {#if canManage}
      <div class="bg-secondary/80 my-1.5 flex items-center gap-1 rounded-xl p-1">
        <button
          type="button"
          onclick={() => setMode(false)}
          class={cn(
            'flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold transition-colors sm:min-h-9 sm:px-3 sm:py-1.5',
            !isManage
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <EyeIcon class="size-3.5" />
          <span>Lihat</span>
        </button>
        <button
          type="button"
          onclick={() => setMode(true)}
          class={cn(
            'flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold transition-colors sm:min-h-9 sm:px-3 sm:py-1.5',
            isManage
              ? 'bg-background text-brand-blue shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <SlidersHorizontalIcon class="size-3.5" />
          <span>Kelola</span>
        </button>
      </div>
    {/if}
  </div>
</div>
