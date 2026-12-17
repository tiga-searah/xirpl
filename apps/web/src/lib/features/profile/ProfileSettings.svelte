<script lang="ts">
import LogOutIcon from '@lucide/svelte/icons/log-out';
import api from '#lib/client/api.ts';
import HabitNotifications from '#lib/components/shared/HabitNotifications.svelte';
import InfoHint from '#lib/components/shared/InfoHint.svelte';
import { Button } from '#lib/components/ui/button/index.ts';
import {
  type DayThemeMode,
  getDayTheme,
  getDayThemeMode,
  setDayThemeMode,
} from '#lib/day-theme.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { cn } from '#lib/utils.ts';

let { user = null }: { user?: SessionUser | null } = $props();

let dayThemeMode = $state<DayThemeMode>('dynamic');
let mounted = $state(false);
let loggingOut = $state(false);

$effect(() => {
  mounted = true;
  dayThemeMode = getDayThemeMode();
});

const activeDynamicLabel = $derived.by(() => {
  const todayTheme = getDayTheme(new Date(), 'dynamic');
  if (todayTheme === 'green') return 'Hijau (Selasa)';
  if (todayTheme === 'yellow') {
    const now = new Date();
    return now.getMonth() === 10 && now.getDate() === 25
      ? 'Kuning (25 Nov)'
      : 'Kuning (Jumat)';
  }
  return 'Biru (Default)';
});

function handleDayThemeChange(next: DayThemeMode) {
  dayThemeMode = next;
  setDayThemeMode(next);
}

async function handleLogout() {
  loggingOut = true;
  try {
    await api.auth.logout.post();
  } finally {
    location.reload();
  }
}
</script>

<section class="space-y-2.5">
  <h2 class="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
    Pengaturan
  </h2>

  <div class="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
    <div class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex min-w-0 items-center gap-1.5">
        <p class="text-sm font-bold text-foreground">Tema Harian</p>
        <InfoHint
          label="Tema Harian"
          text="Mode Dinamis berubah otomatis menjadi hijau setiap Selasa, kuning setiap Jumat &amp; 25 November, dan biru di hari lainnya. Mode Normal selalu memakai tema biru standar."
        />
        {#if mounted}
          <span class="ml-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
            {dayThemeMode === 'dynamic' ? activeDynamicLabel : 'Normal'}
          </span>
        {/if}
      </div>

      <div class="inline-flex shrink-0 rounded-xl border border-border bg-muted p-1">
        {#each [
          { value: 'dynamic', label: 'Dinamis' },
          { value: 'normal', label: 'Normal' },
        ] as opt (opt.value)}
          {@const active = dayThemeMode === opt.value}
          <button
            type="button"
            onclick={() => handleDayThemeChange(opt.value as DayThemeMode)}
            aria-pressed={active}
            class={cn(
              'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
              active
                ? 'bg-background text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {opt.label}
          </button>
        {/each}
      </div>
    </div>

    <HabitNotifications {user} embedded />

    <div class="flex items-center justify-between gap-3 p-4">
      <div class="flex items-center gap-1.5">
        <p class="text-sm font-bold text-foreground">Keluar Akun</p>
        <InfoHint
          label="Keluar Akun"
          text="Akhiri sesi login pada perangkat ini."
        />
      </div>
      <Button
        variant="destructive"
        size="sm"
        class="rounded-xl font-bold"
        disabled={loggingOut}
        onclick={handleLogout}
      >
        <LogOutIcon class="size-4" aria-hidden="true" />
        {loggingOut ? 'Keluar...' : 'Log Out'}
      </Button>
    </div>
  </div>
</section>
