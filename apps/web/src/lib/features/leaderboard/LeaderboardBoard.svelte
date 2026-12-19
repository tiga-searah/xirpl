<script lang="ts">
import type { UserModel } from '@be/modules/user/model';
import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
import IconRotate2 from '@tabler/icons-svelte-runes/icons/rotate-2';
import IconTrophy from '@tabler/icons-svelte-runes/icons/trophy';
import { isBonusMonth } from '@xirpl/shared';
import { animatedImage } from '#lib/assets/images.ts';
import api from '#lib/client/api.ts';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import { Button } from '#lib/components/ui/button/index.ts';
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
import { fmtMonth, MONTHS } from '#lib/constants/habit-data.ts';
import type { LeaderboardEntry } from '#lib/types/habit.ts';
import { getDayTheme } from '#lib/day-theme.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { cn } from '#lib/utils.ts';
import BoardAvatar from './BoardAvatar.svelte';
import BoardSkeleton from './BoardSkeleton.svelte';
import PodiumCard from './PodiumCard.svelte';
import StreakPill from './StreakPill.svelte';

type Student = UserModel['Student'];

let { user }: { user: SessionUser } = $props();

let students = $state<Student[]>([]);
let isYellow = $state(false);
const now = new Date();
let month = $state(new Date());
let entries = $state<LeaderboardEntry[] | null>(null);
let failed = $state(false);
let attempt = $state(0);

$effect(() => {
  isYellow = getDayTheme() === 'yellow';
});

$effect(() => {
  let alive = true;
  api.users.students
    .get()
    .then(({ data }) => {
      if (alive && data) students = data.data;
    })
    .catch(() => {});
  return () => {
    alive = false;
  };
});

$effect(() => {
  const targetMonth = month;
  void attempt;
  entries = null;
  failed = false;
  let alive = true;
  api.leaderboard
    .get({ query: { month: fmtMonth(targetMonth) } })
    .then(({ data }) => {
      if (alive) entries = data?.data.entries ?? [];
    })
    .catch(() => {
      if (alive) failed = true;
    });
  return () => {
    alive = false;
  };
});

const avatars = $derived(
  new Map(students.map((s) => [s.id, s.avatar_url ?? null])),
);

function step(delta: number) {
  month = new Date(month.getFullYear(), month.getMonth() + delta, 1);
}

const atCurrent = $derived(
  month.getFullYear() === now.getFullYear() &&
    month.getMonth() === now.getMonth(),
);

const top = $derived(entries?.slice(0, 3) ?? []);
const self = $derived(entries?.find((e) => e.user_id === user.id));
const list = $derived(entries ?? []);
const remaining = $derived(list.filter((entry) => entry.rank > 3));
</script>

{#if entries === null && !failed}
  <div class="mx-auto max-w-360 px-4 py-8 pb-16 sm:px-6">
    <Skeleton class="h-44 rounded-2xl" />
    <div class="mx-auto mt-8 max-w-3xl">
      <BoardSkeleton />
    </div>
  </div>
{:else}
  <div class="mx-auto max-w-360 px-4 py-8 pb-16 sm:px-6">
    <!-- Colored greeting with a yellow pill, like the main banner -->
    <header class="board-header-enter relative mb-8 overflow-hidden rounded-2xl border-2 border-brand-blue/25 bg-pastel-blue/50 p-6 sm:p-8 dark:bg-pastel-blue/40">
      <svg
        class="pointer-events-none absolute -top-24 -right-24 size-72 text-white/60 dark:text-white/10"
        viewBox="0 0 600 600"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="300"
          cy="300"
          r="270"
          stroke="currentColor"
          stroke-width="36"
        />
        <circle
          cx="300"
          cy="300"
          r="170"
          stroke="currentColor"
          stroke-width="36"
        />
      </svg>

      <div class="relative flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        {#if isYellow}
          <img
            src={animatedImage('/images/nailong-7.webp')}
            alt="Nailong"
            width="104"
            height="104"
            loading="eager"
            class="pointer-events-none absolute -top-2 right-0 hidden h-auto w-24 sm:block"
          />
        {/if}
        <div>
          <span
            class="border-brand-navy bg-brand-yellow text-brand-navy inline-flex items-center gap-2 rounded-full border-2 px-3.5 py-1 text-xs font-medium shadow-[0_3px_0_0_#0a2540]"
          >
            <span class="font-mono" aria-hidden="true">&gt;_</span>
            Leaderboard
          </span>
          <h1 class="font-display mt-3 text-4xl font-semibold tracking-tight text-brand-navy sm:text-5xl dark:text-white">
            Papan Peringkat
          </h1>
          <p class="text-muted-foreground mt-2 max-w-xl text-sm leading-relaxed font-medium sm:text-base">
            Peringkat teman sekelas dari poin bulan terpilih: tiap modul yang
            selesai bernilai 25 poin per hari, jadi hari sempurna bernilai 100
            poin{isBonusMonth(fmtMonth(month))
              ? ' November spesial: semua tanggal terbuka dan total poin dikali 1,5.'
              : ''}
          </p>
        </div>

        <div class="flex items-center gap-2">
          <Button
            size="icon"
            variant="outline"
            aria-label="Bulan sebelumnya"
            class="size-11 rounded-2xl"
            pointer
            onclick={() => step(-1)}
          >
            <IconChevronLeft />
          </Button>
          {#key fmtMonth(month)}
            <span
              aria-live="polite"
              class="month-pill-enter rounded-full border-2 border-border bg-card px-4 py-2 text-sm font-semibold tabular-nums whitespace-nowrap text-foreground"
            >
              {MONTHS[month.getMonth()]} {month.getFullYear()}
            </span>
          {/key}
          <Button
            size="icon"
            variant="outline"
            aria-label="Bulan berikutnya"
            disabled={atCurrent}
            class="size-11 rounded-2xl"
            pointer
            onclick={() => step(1)}
          >
            <IconChevronRight />
          </Button>
        </div>
      </div>
    </header>

    <div class="mx-auto max-w-3xl">
      {#if failed}
        <div class="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-border px-6 py-14 text-center">
          <IconTrophy
            class="size-9 text-muted-foreground/50"
            aria-hidden="true"
          />
          <p class="text-lg font-semibold text-foreground">
            Gagal memuat papan peringkat
          </p>
          <p class="max-w-sm text-sm text-muted-foreground">
            Periksa koneksi kamu lalu coba lagi
          </p>
          <Button
            variant="special"
            class="mt-1"
            pointer
            onclick={() => (attempt += 1)}
          >
            <IconRotate2 /> Coba Lagi
          </Button>
        </div>
      {:else if list.length === 0}
        <div class="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-border px-6 py-12 text-center">
          <XiRplMascot
            size={220}
            class="h-auto w-full max-w-50 opacity-95"
          />
          <p class="mt-2 text-lg font-semibold text-foreground">
            Belum ada peringkat bulan ini
          </p>
          <p class="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Isi jurnal dan absen hari ini untuk mengumpulkan poin pertamamu
          </p>
          <Button href="/habit" variant="special" class="mt-1" pointer>
            Buka Jurnal Kebiasaan
          </Button>
        </div>
      {:else}
        <div class="grid gap-4 sm:grid-cols-3 sm:items-end">
          {#each top as entry, i (entry.user_id)}
            <PodiumCard
              {entry}
              place={i}
              selfId={user.id}
              avatarUrl={avatars.get(entry.user_id) ?? entry.avatar_url}
            />
          {/each}
        </div>

        {#if self && self.rank > 3}
          <a
            href="#peringkatmu"
            aria-label={`Lihat peringkatmu, peringkat ${self.rank}`}
            class="mt-6 block rounded-2xl focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <div class="self-banner-enter duo-card flex items-center gap-3 rounded-2xl border-2 border-brand-blue/40 bg-pastel-blue/70 px-4 py-3 [--duo-shade:color-mix(in_srgb,var(--brand-primary)_35%,transparent)]">
              <span class="rounded-full bg-brand-blue px-2 py-0.5 text-xs font-medium text-(--brand-primary-fg)">
                Kamu
              </span>
              <span class="text-sm font-semibold tabular-nums text-foreground">
                #{self.rank}
              </span>
              <StreakPill value={self.streak} class="ml-auto" />
              <span class="text-sm font-semibold tabular-nums text-foreground">
                {self.points}{' '}
                <span class="text-xs font-medium text-muted-foreground">
                  poin
                </span>
              </span>
            </div>
          </a>
        {/if}

        {#if remaining.length > 0}
          <section class="mt-8">
            <div class="duo-card overflow-hidden rounded-3xl border-2 border-border/70 bg-card">
              <ul class="divide-y divide-border/70 dark:divide-border">
                {#each remaining as entry (entry.user_id)}
                  {@const me = entry.user_id === user.id}
                  <li
                    id={me ? 'peringkatmu' : undefined}
                    class={me ? 'scroll-mt-20' : undefined}
                  >
                    <div
                      class={cn(
                        'flex items-center gap-3 px-4 py-3 transition-colors sm:px-5',
                        me
                          ? 'bg-pastel-blue/70 dark:bg-blue-500/15'
                          : 'hover:bg-secondary/50 dark:hover:bg-secondary/50',
                      )}
                    >
                      <span class="w-8 shrink-0 text-center text-sm font-semibold tabular-nums text-muted-foreground">
                        {entry.rank}
                      </span>

                      <a
                        href={`/users/${entry.user_id}`}
                        aria-label={`Lihat profil ${entry.name}`}
                        class="flex min-h-11 min-w-0 items-center gap-3 rounded-xl text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                      >
                        <BoardAvatar
                          name={entry.name}
                          avatarUrl={avatars.get(entry.user_id) ?? entry.avatar_url}
                          class="size-10 text-xs"
                        />
                        <span
                          class="min-w-0 truncate text-sm font-semibold"
                          title={entry.name}
                        >
                          {entry.name}
                        </span>
                      </a>
                      {#if me}
                        <span class="shrink-0 rounded-full bg-brand-blue px-2 py-0.5 text-xs font-medium text-(--brand-primary-fg)">
                          Kamu
                        </span>
                      {/if}

                      <span class="ml-auto flex shrink-0 items-center gap-3">
                        <span class="hidden sm:block">
                          <StreakPill value={entry.streak} />
                        </span>
                        <span class="min-w-14 text-right text-sm font-semibold tabular-nums text-foreground">
                          {entry.points}
                          <span class="sr-only"> poin</span>
                        </span>
                      </span>
                    </div>
                  </li>
                {/each}
              </ul>
            </div>
          </section>
        {/if}
      {/if}
    </div>
  </div>
{/if}

<style>
@keyframes board-header-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes month-pill-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes self-banner-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.board-header-enter {
  animation: board-header-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.month-pill-enter {
  animation: month-pill-in 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.self-banner-enter {
  animation: self-banner-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
}
</style>
